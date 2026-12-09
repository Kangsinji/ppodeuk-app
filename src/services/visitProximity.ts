// The editorial entry and public-license entry have the same street address.
const curatedVisitPoints: Partial<Record<string, Point>> = {
  'ONGI-08': { latitude: 37.5238812, longitude: 127.052853 },
};

export function getCuratedVisitPoint(id: string) {
  return curatedVisitPoints[id];
}

type Point = { latitude: number; longitude: number };

export function isVisitPoint(coords: { latitude: number | null; longitude: number | null }): coords is Point {
  const { latitude, longitude } = coords;
  return latitude !== null && longitude !== null &&
    Number.isFinite(latitude) && Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 &&
    (latitude !== 0 || longitude !== 0);
}

export function getExhibitionVisitPoint() {
  const lat = process.env.EXPO_PUBLIC_EXHIBITION_LATITUDE?.trim();
  const lon = process.env.EXPO_PUBLIC_EXHIBITION_LONGITUDE?.trim();
  // Official CAU Art & Technology campus map, Davinci Campus building 810.
  if (!lat && !lon) return { latitude: 37.0010925, longitude: 127.2290059 };
  if (!lat || !lon) return undefined;
  const point = { latitude: Number(lat), longitude: Number(lon) };
  return isVisitPoint(point) ? point : undefined;
}

export const VISIT_RADIUS_METERS = 150;
const MAX_ACCURACY_METERS = 75;
const radians = (degrees: number) => degrees * Math.PI / 180;

export function checkVisitProximity(venue: Point, position: Point & { accuracy: number | null }) {
  if (!isVisitPoint(position) || position.accuracy === null || !Number.isFinite(position.accuracy) ||
      position.accuracy < 0 || position.accuracy > MAX_ACCURACY_METERS) return 'inaccurate';

  const latGap = radians(position.latitude - venue.latitude);
  const lonGap = radians(position.longitude - venue.longitude);
  const distance = Math.sin(latGap / 2) ** 2 +
    Math.cos(radians(venue.latitude)) * Math.cos(radians(position.latitude)) * Math.sin(lonGap / 2) ** 2;
  const meters = 6_371_000 * 2 * Math.asin(Math.sqrt(Math.min(1, distance)));
  return meters <= VISIT_RADIUS_METERS ? 'nearby' : 'outside';
}
