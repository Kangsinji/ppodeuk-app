import AsyncStorage from '@react-native-async-storage/async-storage';
import { currentAccount } from './account';
import { experienceKey } from './exhibitionStorage';
import { trackExperienceWrite } from './experienceWrites';

type LocationVisit = {
  bathId: string;
  method: 'location';
  verifiedAt: string;
};

const visitPrefix = (userId: string) => `ppodeuk.location-visit.v2.${userId}.`;
const visitKey = (userId: string, bathId: string) => experienceKey(visitPrefix(userId) + bathId);

export async function loadLocationVisit(userId: string, bathId: string): Promise<LocationVisit | null> {
  const value = await AsyncStorage.getItem(visitKey(userId, bathId));
  if (!value) return null;
  const visit = JSON.parse(value) as LocationVisit;
  if (visit.bathId !== bathId || visit.method !== 'location' || !Number.isFinite(Date.parse(visit.verifiedAt))) return null;
  return visit;
}

export function saveLocationVisit(userId: string, bathId: string): Promise<LocationVisit> {
  const key = visitKey(userId, bathId);
  return trackExperienceWrite(async () => {
    if ((await currentAccount())?.id !== userId || key !== visitKey(userId, bathId)) {
      throw new Error('로그인 상태가 변경됐어요.');
    }
    const visit: LocationVisit = { bathId, method: 'location', verifiedAt: new Date().toISOString() };
    await AsyncStorage.setItem(key, JSON.stringify(visit));
    return visit;
  });
}

export async function clearLocationVisits(userId: string) {
  const prefix = visitPrefix(userId);
  const exhibitionPrefix = experienceKey(prefix, true);
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix) || key.startsWith(exhibitionPrefix));
  if (keys.length) await AsyncStorage.multiRemove(keys);
}
