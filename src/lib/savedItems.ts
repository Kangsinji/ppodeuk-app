import AsyncStorage from '@react-native-async-storage/async-storage';
import { experienceKey } from './exhibitionStorage';
import { currentAccount } from './account';
import { supabase } from './supabase';
import { trackExperienceWrite } from './experienceWrites';

/**
 * 매거진 꿀템의 "♡ 관심템 저장" 목록. 내 목욕바구니(준비물)와는 따로 보관해요.
 * 저장 방식은 바구니와 같아요: 회원은 서버(member_baskets.saved_items), 게스트는 폰.
 * 값은 꿀템 id('mitt', 'tray', 'bomb')예요.
 */
const KEY = 'ppodeuk.saved-items.v1';
let pendingWrite = Promise.resolve();

async function savedScope() {
  const client = supabase;
  const key = experienceKey(KEY);
  const user = await currentAccount(client);
  return { client, user, key: user ? `${key}.${user.id}` : `${key}.signed-out` };
}

function readIds(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new Error('관심템 목록을 읽을 수 없어요.');
  }
  return value;
}

export async function loadSavedItems(): Promise<string[]> {
  const { client, user, key } = await savedScope();
  if (user && !user.is_anonymous) {
    const { data, error } = await client.from('member_baskets')
      .select('saved_items').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return readIds(data?.saved_items ?? []);
  }
  const stored = await AsyncStorage.getItem(key);
  return stored === null ? [] : readIds(JSON.parse(stored));
}

function saveSavedItems(ids: string[], ownerId: string | null): Promise<void> {
  return trackExperienceWrite(async () => {
    const { client, user, key } = await savedScope();
    if ((user?.id ?? null) !== ownerId) throw new Error('로그인 상태가 변경됐어요.');
    if (user && !user.is_anonymous) {
      const { error } = await client.from('member_baskets').upsert({ user_id: user.id, saved_items: ids });
      if (error) throw error;
      return;
    }
    const write = pendingWrite.then(() => AsyncStorage.setItem(key, JSON.stringify(ids)));
    pendingWrite = write.catch(() => {});
    await write;
  });
}

/** save가 true면 관심템에 넣고, false면 빼요. 바뀐 뒤의 전체 목록을 돌려줘요. */
export async function setSavedItem(id: string, save: boolean): Promise<string[]> {
  const { user } = await savedScope();
  const current = await loadSavedItems();
  const next = save ? (current.includes(id) ? current : [...current, id]) : current.filter((item) => item !== id);
  if (next !== current) await saveSavedItems(next, user?.id ?? null);
  return next;
}

export async function clearGuestSavedItems(userId: string) {
  await pendingWrite;
  await AsyncStorage.multiRemove([`${KEY}.${userId}`, `${experienceKey(KEY, true)}.${userId}`]);
}
