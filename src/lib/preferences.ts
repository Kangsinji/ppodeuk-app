import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import { getSavedPreferences, savePreferences as saveAccountPreferences } from '@/services/preferenceService';
import { currentAccount } from './account';
import { exhibitionMode, experienceKey } from './exhibitionStorage';

const KEY = 'ppodeuk.onboarding.v1';

function storageKey(user: User | null, exhibition: boolean) {
  const key = experienceKey(KEY, exhibition);
  return exhibition && user ? `${key}.${user.id}` : key;
}

export async function loadPreferences(account?: User | null): Promise<string[] | null> {
  const exhibition = exhibitionMode;
  const user = account === undefined ? await currentAccount() : account;
  if (!exhibition && user) return getSavedPreferences(user);

  const stored = await AsyncStorage.getItem(storageKey(user, exhibition));
  if (stored === null) return null;
  const values: unknown = JSON.parse(stored);
  if (!Array.isArray(values) || !values.every((value) => typeof value === 'string')) return null;
  return values;
}

export async function savePreferences(values: string[], expectedUserId: string | null) {
  const exhibition = exhibitionMode;
  const user = await currentAccount();
  if (exhibition !== exhibitionMode || (user?.id ?? null) !== expectedUserId) throw new Error('로그인 세션이 변경됐어요.');
  if (!exhibition && user) {
    await saveAccountPreferences(user.id, values);
    return;
  }
  await AsyncStorage.setItem(storageKey(user, exhibition), JSON.stringify(values));
}
