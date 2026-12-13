import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearPendingGuestEmail, currentAccount, signOut } from './account';
import { clearGuestBasket } from './basket';
import { clearGuestExperience } from './exhibition';
import { clearGuestFavoriteBaths } from './favoriteBaths';
import { clearGuestMagazine } from './guestMagazine';
import { exhibitionMode, selectExhibitionMode, restoreExhibitionMode, setExhibitionMode } from './exhibitionStorage';
import { clearLocationVisits } from './locationVisits';
import { clearGuestPreferences } from './preferences';
import { clearGuestSavedItems } from './savedItems';
import { clearGuestLocalRecords } from './records';
import { supabase } from './supabase';
import { setExperienceWritesBlocked, waitForExperienceWrites } from './experienceWrites';

type Job = { userId: string; exhibition: boolean; cleaned: boolean };
type Snapshot = { phase: 'loading' | 'idle' | 'running' | 'failed' | 'done'; message?: string };
const KEY = 'ppodeuk.pending-guest-reset.v1';
const listeners = new Set<() => void>();
let snapshot: Snapshot = { phase: 'loading' };
let job: Job | undefined;

export function subscribeGuestReset(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const getGuestResetSnapshot = () => snapshot;

function publish(next: Snapshot) {
  snapshot = next;
  setExperienceWritesBlocked(next.phase !== 'idle');
  for (const listener of listeners) listener();
}

export async function restoreGuestReset() {
  try {
    await restoreExhibitionMode();
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) {
      job = JSON.parse(saved) as Job;
      setExhibitionMode(job.exhibition);
      publish({ phase: 'failed', message: '이전 체험의 초기화를 이어서 완료해 주세요.' });
    } else {
      publish({ phase: 'idle' });
    }
  } catch {
    publish({ phase: 'failed', message: '저장된 초기화 상태를 확인하지 못했어요. 다시 시도해 주세요.' });
  }
}

export function beginGuestReset(userId: string) {
  if (snapshot.phase !== 'idle') return;
  job = { userId, exhibition: exhibitionMode, cleaned: false };
  void retryGuestReset();
}

export async function retryGuestReset() {
  if (snapshot.phase === 'running') return;
  const pending = job;
  if (!pending) {
    await restoreGuestReset();
    return;
  }
  publish({ phase: 'running' });
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(pending));
    await waitForExperienceWrites();
    setExhibitionMode(pending.exhibition);
    const client = supabase;
    const session = await currentAccount(client);
    if (session || !pending.cleaned) {
      if (!session?.is_anonymous || session.id !== pending.userId) {
        throw new Error('초기화할 게스트 세션을 확인하지 못했어요.');
      }
      if (!pending.cleaned) {
        const { data, error } = await client.auth.getUser();
        if (error) throw error;
        if (!data.user?.is_anonymous || data.user.id !== pending.userId || data.user.email || data.user.new_email) {
          throw new Error('이메일이 연결된 계정은 게스트 초기화를 할 수 없어요.');
        }
        const photos = await client.rpc('list_guest_experience_staged_photos');
        if (photos.error) throw photos.error;
        const paths = photos.data as string[];
        for (let start = 0; start < paths.length; start += 100) {
          const { error: storageError } = await client.storage.from('review-photos').remove(paths.slice(start, start + 100));
          if (storageError) throw storageError;
        }
        const cleanup = await client.rpc('clear_guest_experience_data');
        if (cleanup.error) throw cleanup.error;

        await Promise.all([
          clearGuestLocalRecords(pending.userId), clearGuestBasket(pending.userId),
          clearGuestPreferences(pending.userId), clearPendingGuestEmail(pending.userId),
          clearGuestExperience(pending.userId), clearLocationVisits(pending.userId),
          clearGuestFavoriteBaths(pending.userId), clearGuestSavedItems(pending.userId),
          clearGuestMagazine(pending.userId, pending.exhibition),
        ]);
        const cleaned = { ...pending, cleaned: true };
        await AsyncStorage.setItem(KEY, JSON.stringify(cleaned));
        job = cleaned;
      }
      await signOut(client);
    }
    await selectExhibitionMode(pending.exhibition);
    await AsyncStorage.removeItem(KEY);
    job = undefined;
    publish({ phase: 'done' });
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    const message = code === 'PGRST202' ? '서버에 게스트 초기화 기능이 아직 적용되지 않았어요. 운영자에게 알려 주세요.'
      : error instanceof Error && /[가-힣]/.test(error.message) ? error.message
      : '초기화를 완료하지 못했어요. 연결을 확인하고 다시 시도해 주세요.';
    publish({ phase: 'failed', message });
  }
}

export function finishGuestResetNavigation() {
  if (snapshot.phase === 'done') publish({ phase: 'idle' });
}
