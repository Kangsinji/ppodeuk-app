import AsyncStorage from '@react-native-async-storage/async-storage';

export let exhibitionMode = false;
const modeListeners = new Set<(enabled: boolean) => void>();
const modeKey = 'ppodeuk.exhibition-mode.v1';
const prefix = 'ppodeuk.exhibition.v1.';
const reviewPrefix = `${prefix}reviews.`;

function setExhibitionMode(enabled: boolean) {
  if (exhibitionMode === enabled) return;
  exhibitionMode = enabled;
  for (const listener of modeListeners) listener(enabled);
}

export async function selectExhibitionMode(enabled: boolean) {
  await AsyncStorage.setItem(modeKey, enabled ? '1' : '0');
  setExhibitionMode(enabled);
}

export async function restoreExhibitionMode() {
  setExhibitionMode(await AsyncStorage.getItem(modeKey) === '1');
}

export function onExhibitionModeChange(listener: (enabled: boolean) => void) {
  modeListeners.add(listener);
}

export function experienceKey(key: string, exhibition = exhibitionMode) {
  return exhibition ? prefix + key : key;
}

export function guestExperienceReviewKey(userId: string) {
  return reviewPrefix + userId;
}

export async function clearExhibitionStorage() {
  // Normal-mode guests can also save a review using the exhibition QR.
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix) && !key.startsWith(reviewPrefix));
  if (keys.length) await AsyncStorage.multiRemove(keys);
}
