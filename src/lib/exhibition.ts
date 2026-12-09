import AsyncStorage from '@react-native-async-storage/async-storage';
import { currentAccount } from './account';
import { experienceKey } from './exhibitionStorage';
import exhibitionQr from '@/data/exhibition-qr.json';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { visitDateInKorea, type ReviewExperience } from '@/data/reviewExperience';
import { prepareReviewPhoto } from './reviewPhoto';

export const exhibitionQrPayload = exhibitionQr.payload;
const reviewKey = (userId: string) => experienceKey(`reviews.${userId}`, true);
const draftPhotoKey = (userId: string) => experienceKey(`draft-photos.${userId}`, true);
type Visit = { id: string; place: string; userId: string; purpose: 'review' | 'record'; scannedAt: string };
type Review = {
  id: string; place: string; body: string; created_at: string;
  visit_date?: string; experience?: ReviewExperience; photoUrl?: string;
};
const visits = new Map<string, Visit>();
let sequence = 0;
let pendingWrite = Promise.resolve();

export function isExhibitionVisitId(value: unknown): value is string {
  return typeof value === 'string' && /^exhibition-\d+-\d+$/.test(value);
}

export function recordExhibitionVisit(place: string, userId: string, purpose: Visit['purpose']) {
  const id = `exhibition-${Date.now()}-${++sequence}`;
  visits.set(id, { id, place, userId, purpose, scannedAt: new Date().toISOString() });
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

export async function listExhibitionReviews(place: string | undefined, userId: string, from: number, size: number, photosOnly = false) {
  const stored = await readReviews(userId);
  const reviews = place === undefined ? stored : stored.filter((review) => review.place === place);
  const filtered = photosOnly ? reviews.filter((review) => review.photoUrl) : reviews;
  return { reviews: filtered.slice(from, from + size), count: reviews.length, filtered_count: filtered.length };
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
  await AsyncStorage.multiRemove([reviewKey(userId), draftPhotoKey(userId)]);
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
