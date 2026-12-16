import AsyncStorage from '@react-native-async-storage/async-storage';
import { currentAccount } from './account';
import { exhibitionMode, experienceKey } from './exhibitionStorage';
import exhibitionQr from '@/data/exhibition-qr.json';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { visitDateInKorea, type ReviewExperience } from '@/data/reviewExperience';
import { prepareReviewPhoto } from './reviewPhoto';

export const exhibitionQrPayload = exhibitionQr.payload;
const reviewKey = (userId: string) => experienceKey(`reviews.${userId}`, true);
const helpfulKey = (userId: string) => experienceKey(`review-helpful.${userId}`, true);
const draftPhotoKey = (userId: string) => experienceKey(`draft-photos.${userId}`, true);
type Visit = { id: string; place: string; userId: string; purpose: 'review' | 'record'; scannedAt: string; method: 'qr' | 'location' | 'receipt' };
type Review = {
  id: string; place: string; body: string; created_at: string;
  visit_date?: string; experience?: ReviewExperience; photoUrl?: string; method?: Visit['method'];
};
const visits = new Map<string, Visit>();
let sequence = 0;
let pendingWrite = Promise.resolve();

export function isExhibitionVisitId(value: unknown): value is string {
  return typeof value === 'string' && /^exhibition-\d+-\d+$/.test(value);
}

export function recordExhibitionVisit(place: string, userId: string, purpose: Visit['purpose'], method: Visit['method'] = 'qr') {
  if (!exhibitionMode && purpose !== 'review') return null;
  const id = `exhibition-${Date.now()}-${++sequence}`;
  visits.set(id, { id, place, userId, purpose, method, scannedAt: new Date().toISOString() });
  return id;
}

export function getExhibitionVisit(id: string, userId: string, purpose: Visit['purpose'], place?: string) {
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
  const next = pendingWrite.then(write);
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

export async function listExhibitionReviews(place: string | undefined, userId: string, from: number, size: number, photosOnly = false) {
  const stored = await readReviews(userId);
  const reviews = place === undefined ? stored : stored.filter((review) => review.place === place);
  const filtered = photosOnly ? reviews.filter((review) => review.photoUrl) : reviews;
  return { reviews: filtered.slice(from, from + size), count: reviews.length, filtered_count: filtered.length };
}

export async function listGuestHelpfulVotes(userId: string): Promise<string[]> {
  const data = await AsyncStorage.getItem(helpfulKey(userId));
  return data ? JSON.parse(data) as string[] : [];
}

export async function setGuestHelpfulVote(userId: string, id: string, selected: boolean) {
  await changeReviews(async () => {
    const votes = new Set(await listGuestHelpfulVotes(userId));
    if (selected) votes.add(id);
    else votes.delete(id);
    await AsyncStorage.setItem(helpfulKey(userId), JSON.stringify([...votes]));
  });
}

export async function clearGuestExperience(userId: string) {
  await pendingWrite;
  for (const [id, visit] of visits) if (visit.userId === userId) visits.delete(id);
  if (Platform.OS !== 'web') {
    const directory = new Directory(Paths.document, 'ppodeuk-exhibition', userId);
    if (directory.exists) directory.delete();
    const drafts = await readDraftPaths(userId);
    for (const uri of drafts) {
      const file = pickerCacheFile(uri);
      if (file?.exists) file.delete();
    }
  }
  await AsyncStorage.multiRemove([reviewKey(userId), draftPhotoKey(userId), helpfulKey(userId)]);
}

function pickerCacheFile(uri: string) {
  const directory = new Directory(Paths.cache, 'ImagePicker');
  const prefix = directory.uri.replace(/\/$/, '') + '/';
  if (!uri.startsWith(prefix)) return undefined;
  const name = uri.slice(prefix.length);
  return /^[a-z0-9_.-]+$/i.test(name) && name !== '.' && name !== '..' ? new File(directory, name) : undefined;
}

async function readDraftPaths(userId: string): Promise<string[]> {
  const value = await AsyncStorage.getItem(draftPhotoKey(userId));
  return value ? JSON.parse(value) as string[] : [];
}

export async function trackGuestReviewPhoto(uri: string) {
  if (Platform.OS === 'web' || !pickerCacheFile(uri)) return;
  const user = await currentAccount();
  if (!user?.is_anonymous) return;
  const write = pendingWrite.then(async () => {
    const paths = await readDraftPaths(user.id);
    await AsyncStorage.setItem(draftPhotoKey(user.id), JSON.stringify([...new Set([...paths, uri])]));
  });
  pendingWrite = write.catch(() => {});
  await write;
}
