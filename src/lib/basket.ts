import AsyncStorage from '@react-native-async-storage/async-storage';
import { experienceKey } from './exhibitionStorage';
import { currentAccount } from './account';
import { supabase } from './supabase';
import { trackExperienceWrite } from './experienceWrites';

const KEY = 'ppodeuk.basket.v1';
const DEFAULT_ITEMS = ['샴푸·린스', '때타월', '바디로션', '머리끈'];
let pendingWrite = Promise.resolve();

async function basketScope() {
  const client = supabase;
  const key = experienceKey(KEY);
  const user = await currentAccount(client);
  return { client, user, key: user ? `${key}.${user.id}` : `${key}.signed-out` };
}

export async function loadBasket(): Promise<string[]> {
  return (await loadPackingList()).items;
}

export async function loadPackingList() {
  const { client, user, key } = await basketScope();
  if (user && !user.is_anonymous) {
    const { data, error } = await client.from('member_baskets')
      .select('items, checked_items').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return { items: (data?.items ?? DEFAULT_ITEMS) as string[], checked: (data?.checked_items ?? []) as string[], ownerId: user.id, memberId: user.id };
  }
  const stored = await AsyncStorage.getItem(key);
  const items: unknown = stored === null ? DEFAULT_ITEMS : JSON.parse(stored);
  if (!Array.isArray(items) || !items.every((item) => typeof item === 'string')) {
    throw new Error('준비물 목록을 읽을 수 없어요.');
  }
  return { items, checked: [] as string[], ownerId: user?.id ?? null, memberId: null };
}

export function saveBasket(items: string[], ownerId: string | null): Promise<void> {
  return trackExperienceWrite(async () => {
    const { client, user, key } = await basketScope();
    if ((user?.id ?? null) !== ownerId) throw new Error('로그인 상태가 변경됐어요.');
    if (user && !user.is_anonymous) {
      const { error } = await client.from('member_baskets').upsert({ user_id: user.id, items });
      if (error) throw error;
      return;
    }
    const write = pendingWrite.then(() => AsyncStorage.setItem(key, JSON.stringify(items)));
    pendingWrite = write.catch(() => {});
    await write;
  });
}

/** 여러 준비물을 한 번에 추가해요("전부 준비물에 추가"). 새로 담은 이름만 돌려줘요. 이미 있던 건 건너뛰어요. */
export async function addBasketItems(names: string[]): Promise<string[]> {
  const { items, ownerId } = await loadPackingList();
  const added = [...new Set(names.map((name) => name.trim()).filter(Boolean))].filter((name) => !items.includes(name));
  if (added.length) await saveBasket([...items, ...added], ownerId);
  return added;
}

export function savePackingChecks(userId: string, checked: string[]) {
  return trackExperienceWrite(async () => {
    const { client, user } = await basketScope();
    if (user?.id !== userId || user.is_anonymous) throw new Error('로그인 상태가 변경됐어요.');
    const { error } = await client.from('member_baskets').upsert({ user_id: userId, checked_items: checked });
    if (error) throw error;
  });
}

export async function clearGuestBasket(userId: string) {
  await pendingWrite;
  await AsyncStorage.multiRemove([`${KEY}.${userId}`, `${experienceKey(KEY, true)}.${userId}`]);
}
