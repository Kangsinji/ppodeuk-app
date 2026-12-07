import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'ppodeuk.onboarding.v1';

export async function loadPreferences(): Promise<string[] | null> {
  const stored = await AsyncStorage.getItem(KEY);
  if (stored === null) return null;
  const values: unknown = JSON.parse(stored);
  if (!Array.isArray(values) || !values.every((value) => typeof value === 'string')) return null;
  return values;
}

export async function savePreferences(values: string[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(values));
}
