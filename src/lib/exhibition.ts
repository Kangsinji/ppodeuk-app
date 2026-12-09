import AsyncStorage from '@react-native-async-storage/async-storage';
import { currentAccount, signOut } from './account';
import { clearExhibitionStorage, exhibitionMode, experienceKey } from './exhibitionStorage';
import { waitForLocalRecordWrites } from './records';
import exhibitionQr from '@/data/exhibition-qr.json';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { visitDateInKorea, type ReviewExperience } from '@/data/reviewExperience';
import { prepareReviewPhoto } from './reviewPhoto';

export const exhibitionQrPayload = exhibitionQr.payload;
const reviewKey = (userId: string) => experienceKey(`reviews.${userId}`, true);
type Visit = { id: string; place: string; userId: string; purpose: 'review' | 'record'; scannedAt: string; method: 'qr' | 'location' };
type Review = {
  id: string; place: string; body: string; created_at: string;
  visit_date?: string; experience?: ReviewExperience; photoUrl?: string; method?: Visit['method'];
};
const visits = new Map<string, Visit>();
let sequence = 0;
let pendingWrite = Promise.resolve();
let resetting = false;

export function isExhibitionVisitId(value: unknown): value is string {
  return typeof value === 'string' && /^exhibition-\d+-\d+$/.test(value);
}

export function recordExhibitionVisit(place: string, userId: string, purpose: Visit['purpose'], method: Visit['method'] = 'qr') {
  if (resetting || (!exhibitionMode && purpose !== 'review')) return null;
  const id = `exhibition-${Date.now()}-${++sequence}`;
  visits.set(id, { id, place, userId, purpose, method, scannedAt: new Date().toISOString() });
  return id;
}

export function getExhibitionVisit(id: string, userId: string, purpose: Visit['purpose'], place?: string) {
  if (resetting || (!exhibitionMode && purpose !== 'review')) return null;
  const visit = visits.get(id);
  return visit && visit.userId === userId && visit.purpose === purpose
    && (place === undefined || visit.place === place) ? visit : null;
}

async function readReviews(userId: string): Promise<Review[]> {
  const data = await AsyncStorage.getItem(reviewKey(userId));
  return data ? JSON.parse(data) as Review[] : [];
}

export async function getExhibitionReviewStatus(place: string, id: string, userId: string) {
  if (!getExhibitionVisit(id, userId, 'review', place)) return 'invalid';
  return (await readReviews(userId)).some((review) => review.id === id) ? 'published' : 'ready';
}

function changeReviews(write: () => Promise<void>) {
  const next = pendingWrite.then(() => {
    if (resetting) throw new Error('전시 체험을 초기화하는 중이에요.');
    return write();
  });
  pendingWrite = next.catch(() => {});
  return next;
}

function storeReviewPhoto(userId: string, id: string, base64: string) {
  const bytes = prepareReviewPhoto(base64);
  if (Platform.OS === 'web') {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return 'data:image/jpeg;base64,' + btoa(binary);
  }
  const directory = new Directory(Paths.document, 'ppodeuk-exhibition', userId);
  directory.create({ idempotent: true, intermediates: true });
  const file = new File(directory, id + '.jpg');
  file.write(bytes);
  return file.uri;
}

function removeReviewPhoto(photoUrl?: string) {
  if (Platform.OS === 'web' || !photoUrl?.startsWith('file:')) return;
  try {
    const file = new File(photoUrl);
    if (file.exists) file.delete();
  } catch {
    // A missing or inaccessible file should not prevent changes to the review.
  }
}

export async function getExhibitionReview(place: string, id: string, userId: string) {
  return (await readReviews(userId)).find((review) => review.id === id && review.place === place);
}

export function saveExhibitionReview(
  place: string, id: string, userId: string, body: string, experience: ReviewExperience, photoBase64?: string,
) {
  return changeReviews(async () => {
    const visit = getExhibitionVisit(id, userId, 'review', place);
    if (!visit) throw new Error('방문 인증을 다시 해 주세요.');
    const reviews = await readReviews(userId);
    if (reviews.some((review) => review.id === id)) return;
    const photoUrl = photoBase64 ? storeReviewPhoto(userId, id, photoBase64) : undefined;
    const review = { id, place, body, created_at: new Date().toISOString(), method: visit.method,
      visit_date: visitDateInKorea(new Date(visit.scannedAt)), experience, photoUrl };
    try {
      await AsyncStorage.setItem(reviewKey(userId), JSON.stringify([review, ...reviews]));
    } catch (error) {
      removeReviewPhoto(photoUrl);
      throw error;
    }
  });
}

export function updateExhibitionReview(
  place: string, id: string, userId: string, body: string, experience: ReviewExperience, photo?: string | null,
) {
  return changeReviews(async () => {
    const reviews = await readReviews(userId);
    const index = reviews.findIndex((review) => review.id === id && review.place === place);
    const previous = reviews[index];
    if (!previous) throw new Error('수정할 후기를 찾지 못했어요.');
    const replacement = photo ? storeReviewPhoto(userId, `${id}-${Date.now()}-${++sequence}`, photo) : undefined;
    const photoUrl = replacement ?? (photo === null ? undefined : previous.photoUrl);
    reviews[index] = { ...previous, body, experience, photoUrl };
    try {
      await AsyncStorage.setItem(reviewKey(userId), JSON.stringify(reviews));
    } catch (error) {
      removeReviewPhoto(replacement);
      throw error;
    }
    if (photoUrl !== previous.photoUrl) removeReviewPhoto(previous.photoUrl);
  });
}

export function deleteExhibitionReview(place: string, id: string, userId: string) {
  return changeReviews(async () => {
    const reviews = await readReviews(userId);
    const review = reviews.find((item) => item.id === id && item.place === place);
    if (!review) return;
    await AsyncStorage.setItem(reviewKey(userId), JSON.stringify(reviews.filter((item) => item.id !== id)));
    removeReviewPhoto(review.photoUrl);
  });
}

export async function listExhibitionReviews(place: string, userId: string, from: number, size: number, photosOnly = false) {
  const reviews = (await readReviews(userId)).filter((review) => review.place === place);
  const filtered = photosOnly ? reviews.filter((review) => review.photoUrl) : reviews;
  return { reviews: filtered.slice(from, from + size), count: reviews.length, filtered_count: filtered.length };
}

export async function clearGuestExperience(userId: string) {
  await pendingWrite;
  for (const [id, visit] of visits) if (visit.userId === userId) visits.delete(id);
  await AsyncStorage.removeItem(reviewKey(userId));
  removePhotoDirectory(userId);
}

function removePhotoDirectory(userId?: string) {
  if (Platform.OS === 'web') return;
  const directory = userId ? new Directory(Paths.document, 'ppodeuk-exhibition', userId)
    : new Directory(Paths.document, 'ppodeuk-exhibition');
  if (directory.exists) directory.delete();
}

export async function resetExhibition() {
  if (!exhibitionMode || resetting) return;
  resetting = true;
  try {
    const user = await currentAccount();
    if (user && !user.is_anonymous) throw new Error('일반 회원 세션에서는 전시 체험을 초기화할 수 없어요.');
    await signOut();
    await Promise.all([pendingWrite, waitForLocalRecordWrites()]);
    visits.clear();
    await clearExhibitionStorage();
    removePhotoDirectory();
  } finally {
    resetting = false;
  }
}
