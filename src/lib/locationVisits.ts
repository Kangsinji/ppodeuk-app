import AsyncStorage from '@react-native-async-storage/async-storage';
import { experienceKey } from './exhibitionStorage';

type LocationVisit = {
  bathId: string;
  method: 'location';
  verifiedAt: string;
};

const visitKey = (bathId: string) => experienceKey(`ppodeuk.location-visit.v1.${bathId}`);

export async function loadLocationVisit(bathId: string): Promise<LocationVisit | null> {
  const value = await AsyncStorage.getItem(visitKey(bathId));
  if (!value) return null;
  const visit = JSON.parse(value) as LocationVisit;
  if (visit.bathId !== bathId || visit.method !== 'location' || !Number.isFinite(Date.parse(visit.verifiedAt))) return null;
  return visit;
}

export async function saveLocationVisit(bathId: string): Promise<LocationVisit> {
  const visit: LocationVisit = { bathId, method: 'location', verifiedAt: new Date().toISOString() };
  await AsyncStorage.setItem(visitKey(bathId), JSON.stringify(visit));
  return visit;
}
