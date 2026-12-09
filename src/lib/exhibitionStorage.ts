import AsyncStorage from '@react-native-async-storage/async-storage';

export let exhibitionMode = false;
const modeListeners = new Set<(enabled: boolean) => void>();
const modeKey = 'ppodeuk.exhibition-mode.v1';
const prefix = 'ppodeuk.exhibition.v1.';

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

export async function clearExhibitionStorage() {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix));
  if (keys.length) await AsyncStorage.multiRemove(keys);
}
