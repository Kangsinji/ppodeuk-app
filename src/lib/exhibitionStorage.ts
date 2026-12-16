import AsyncStorage from '@react-native-async-storage/async-storage';

const startInExhibition = process.env.EXPO_PUBLIC_EXHIBITION_MODE === 'true';
export let exhibitionMode = startInExhibition;
const modeListeners = new Set<(enabled: boolean) => void>();
const prefix = 'ppodeuk.exhibition.v1.';
const modeKey = 'ppodeuk.exhibition-mode.v1';

export function setExhibitionMode(enabled: boolean) {
  if (exhibitionMode === enabled) return;
  exhibitionMode = enabled;
  for (const listener of modeListeners) listener(enabled);
}

export async function selectExhibitionMode(enabled: boolean) {
  await AsyncStorage.setItem(modeKey, enabled ? '1' : '0');
  setExhibitionMode(enabled);
}

export function onExhibitionModeChange(listener: (enabled: boolean) => void) {
  modeListeners.add(listener);
  return () => { modeListeners.delete(listener); };
}

export async function restoreExhibitionMode() {
  // An Expo launch explicitly configured for the exhibition takes priority on startup.
  if (startInExhibition) {
    setExhibitionMode(true);
    return;
  }
  const stored = await AsyncStorage.getItem(modeKey);
  if (stored === 'true' || stored === '1') setExhibitionMode(true);
  else if (stored === 'false' || stored === '0') setExhibitionMode(false);
}

export function experienceKey(key: string, exhibition = exhibitionMode) {
  return exhibition ? prefix + key : key;
}
