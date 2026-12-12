// 에디터 조사 목욕탕의 위치 인증 기준점. 도로명 주소(도로명+건물번호)가 같은 인허가 목욕탕의 좌표예요.
// 좌표 출처는 baths 테이블(행정안전부 목욕장업 인허가 데이터를 변환한 값)이고, 2026-12-12에 주소를 하나씩 대조했어요.
// 카카오 등 지도 API 응답 좌표는 저장하지 않아요. bathId는 대조한 인허가 ID, 주석은 인허가 상호예요.
// 상세 화면은 이 bathId로 위생 등급도 가져와요.
const curatedVisitPoints: Partial<Record<string, Point & { bathId: string }>> = {
  'ONGI-01': { bathId: 'PB-4070000-202-2006-00001', latitude: 37.1942012, longitude: 127.4462827 }, // 이천테르메덴목욕장
  'ONGI-02': { bathId: 'PB-5600000-202-2010-00002', latitude: 37.9743163, longitude: 127.1042854 }, // 스프링폴 (신북온천리조트 안)
  'ONGI-03': { bathId: 'PB-5600000-202-1995-00004', latitude: 37.9675482, longitude: 127.328416 }, // 일동제일유황온천
  'ONGI-04': { bathId: 'PB-4060000-202-2019-00001', latitude: 37.7093313, longitude: 126.7046215 }, // 네이처스파
  'ONGI-05': { bathId: 'PB-3010000-202-2010-00003', latitude: 37.5668732, longitude: 127.0072809 }, // (주)스파렉스
  'ONGI-06': { bathId: 'PB-3020000-202-2006-00005', latitude: 37.5273045, longitude: 126.964088 }, // 드래곤힐스파
  'ONGI-07': { bathId: 'PB-4040000-202-2016-00001', latitude: 37.5454851, longitude: 127.2236968 }, // 아쿠아필드 하남
  'ONGI-08': { bathId: 'PB-3220000-202-2007-00007', latitude: 37.5238812, longitude: 127.052853 }, // 더프리마스파
  'ONGI-09': { bathId: 'PB-3000000-202-1989-00457', latitude: 37.6081079, longitude: 126.956537 }, // 쉐레이 암반수사우나
  'ONGI-10': { bathId: 'PB-3040000-202-2005-00003', latitude: 37.5309063, longitude: 127.0841534 }, // 우리유황온천
  'ONGI-11': { bathId: 'PB-3190000-202-2024-00002', latitude: 37.5143248, longitude: 126.9393825 }, // 솔로사우나_레포 노량진점
  'ONGI-12': { bathId: 'PB-3220000-202-2026-00001', latitude: 37.5210189, longitude: 127.0252704 }, // 시수하우스
  'ONGI-13': { bathId: 'PB-4050000-202-2026-00001', latitude: 37.3694633, longitude: 127.0386197 }, // 사우나 고온
};

export function getCuratedVisitPoint(id: string): Point | undefined {
  const point = curatedVisitPoints[id];
  return point && { latitude: point.latitude, longitude: point.longitude };
}

/** 에디터 조사 목욕탕과 주소가 같은 인허가 목욕탕 ID예요. */
export function getCuratedLicenseBathId(id: string) {
  return curatedVisitPoints[id]?.bathId;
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
