import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSavedPreferences, savePreferences as saveAccountPreferences } from '@/services/preferenceService';
import { currentAccount } from './account';

const KEY = 'ppodeuk.onboarding.v1';

export async function loadPreferences(): Promise<string[] | null> {
  const user = await currentAccount();
  const saved = getSavedPreferences(user);
  if (saved !== null || (user && !user.is_anonymous)) return saved;

  const stored = await AsyncStorage.getItem(KEY);
  if (stored === null) return null;
  const values: unknown = JSON.parse(stored);
  if (!Array.isArray(values) || !values.every((value) => typeof value === 'string')) return null;
  return values;
}

export async function savePreferences(values: string[]) {
  const user = await currentAccount();
  if (user) {
    await saveAccountPreferences(user.id, values);
    return;
  }
  await AsyncStorage.setItem(KEY, JSON.stringify(values));
}
