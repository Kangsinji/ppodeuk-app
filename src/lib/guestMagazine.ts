import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { MagazineComment, MagazinePost } from '@/features/magazine/community';
import { experienceKey } from './exhibitionStorage';
import { prepareReviewPhoto } from './reviewPhoto';

type Comment = MagazineComment & { postId: string };
export type GuestMagazine = {
  posts: MagazinePost[];
  comments: Comment[];
  likes: string[];
  scraps: string[];
};

const keyFor = (scope: string) => 'ppodeuk.magazine.v1.' + scope;
const photoDirectory = (scope: string) => new Directory(Paths.document, 'magazine-experience', scope);
let pending = Promise.resolve();

export function guestMagazineScope(userId: string, exhibition: boolean) {
  return (exhibition ? 'exhibition-' : 'guest-') + userId;
}

export async function readGuestMagazine(scope: string): Promise<GuestMagazine> {
  const stored = await AsyncStorage.getItem(keyFor(scope));
  return stored ? JSON.parse(stored) : { posts: [], comments: [], likes: [], scraps: [] };
}

export function changeGuestMagazine(scope: string, change: (state: GuestMagazine) => void | Promise<void>) {
  const task = pending.then(async () => {
    const state = await readGuestMagazine(scope);
    const oldPhotos = state.posts.flatMap((post) => post.photo_paths);
    try {
      await change(state);
      await AsyncStorage.setItem(keyFor(scope), JSON.stringify(state));
    } catch (error) {
      const added = state.posts.flatMap((post) => post.photo_paths).filter((path) => !oldPhotos.includes(path));
      removeLocalPhotos(added);
      throw error;
    }
    const remaining = new Set(state.posts.flatMap((post) => post.photo_paths));
    removeLocalPhotos(oldPhotos.filter((path) => !remaining.has(path)));
  });
  pending = task.catch(() => undefined);
  return task;
}

function removeLocalPhotos(paths: string[]) {
  for (const path of paths) {
    if (!path.startsWith('file:')) continue;
    try {
      const file = new File(path);
      if (file.exists) file.delete();
    } catch {
      // Any leftover file stays private and is removed with the session directory.
    }
  }
}

export async function saveGuestMagazinePhotos(scope: string, batch: string, photos: readonly string[]) {
  const saved: string[] = [];
  try {
    for (const [index, photo] of photos.entries()) {
      const bytes = prepareReviewPhoto(photo);
      if (Platform.OS === 'web') {
        const chunks: string[] = [];
        for (let start = 0; start < bytes.length; start += 8192) {
          chunks.push(String.fromCharCode(...bytes.subarray(start, start + 8192)));
        }
        saved.push('data:image/jpeg;base64,' + btoa(chunks.join('')));
      } else {
        const directory = photoDirectory(scope);
        directory.create({ idempotent: true, intermediates: true });
        const file = new File(directory, batch + '-' + index + '.jpg');
        file.create();
        saved.push(file.uri);
        await file.write(bytes);
      }
    }
    return saved;
  } catch (error) {
    removeLocalPhotos(saved);
    throw error;
  }
}

export async function clearGuestMagazine(userId: string, exhibition: boolean) {
  const scope = guestMagazineScope(userId, exhibition);
  await pending;
  if (Platform.OS !== 'web') {
    const directory = photoDirectory(scope);
    if (directory.exists) directory.delete();
  }
  await AsyncStorage.multiRemove([
    keyFor(scope), experienceKey('magazine-draft:' + userId, exhibition),
    experienceKey('magazine-draft:guest', exhibition),
  ]);
}
