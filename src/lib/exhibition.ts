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
type Visit = { id: string; place: string; userId: string; purpose: 'review' | 'record'; scannedAt: string };
type Review = {
  id: string; place: string; body: string; created_at: string;
  visit_date?: string; experience?: ReviewExperience; photoUrl?: string;
};
const visits = new Map<string, Visit>();
let sequence = 0;
let pendingWrite = Promise.resolve();
let resetting = false;

export function isExhibitionVisitId(value: unknown): value is string {
  return typeof value === 'string' && /^exhibition-\d+-\d+$/.test(value);
}

export function recordExhibitionVisit(place: string, userId: string, purpose: Visit['purpose']) {
  if (resetting || (!exhibitionMode && purpose !== 'review')) return null;
  const id = `exhibition-${Date.now()}-${++sequence}`;
  visits.set(id, { id, place, userId, purpose, scannedAt: new Date().toISOString() });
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

export function saveExhibitionReview(
  place: string, id: string, userId: string, body: string, experience: ReviewExperience, photoBase64?: string,
) {
  const write = pendingWrite.then(async () => {
    const visit = getExhibitionVisit(id, userId, 'review', place);
    if (!visit) throw new Error('전시 QR을 다시 스캔해 주세요.');
    const reviews = await readReviews(userId);
    if (reviews.some((review) => review.id === id)) return;
    let photoUrl: string | undefined;
    if (photoBase64) {
      const bytes = prepareReviewPhoto(photoBase64);
      if (Platform.OS === 'web') {
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        photoUrl = 'data:image/jpeg;base64,' + btoa(binary);
      } else {
        const directory = new Directory(Paths.document, 'ppodeuk-exhibition', userId);
        directory.create({ idempotent: true, intermediates: true });
        const file = new File(directory, id + '.jpg');
        file.write(bytes);
        photoUrl = file.uri;
      }
    }
    const review = { id, place, body, created_at: new Date().toISOString(),
      visit_date: visitDateInKorea(new Date(visit.scannedAt)), experience, photoUrl };
    await AsyncStorage.setItem(reviewKey(userId), JSON.stringify([review, ...reviews]));
  });
  pendingWrite = write.catch(() => {});
  return write;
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
