import AsyncStorage from '@react-native-async-storage/async-storage';
import { experienceKey } from './exhibitionStorage';

const KEY = 'ppodeuk.basket.v1';
const DEFAULT_ITEMS = ['샴푸·린스', '때타월', '바디로션', '머리끈'];

export async function loadBasket(): Promise<string[]> {
  const stored = await AsyncStorage.getItem(experienceKey(KEY));
  if (stored === null) return DEFAULT_ITEMS;
  const items: unknown = JSON.parse(stored);
  if (!Array.isArray(items) || !items.every((item) => typeof item === 'string')) {
    throw new Error('준비물 목록을 읽을 수 없어요.');
  }
  return items;
}

export async function saveBasket(items: string[]): Promise<void> {
  await AsyncStorage.setItem(experienceKey(KEY), JSON.stringify(items));
}
