/**
 * 목욕탕 상세의 외부 지도·전화 바로가기 링크를 만들어요.
 * 다른 서비스의 사진이나 업체 정보는 가져오지 않고, 우리 공공데이터(상호·지역·좌표·전화)로 링크만 만들어요.
 * 카카오맵 링크는 API 키가 필요 없는 공개 URL 형식이에요.
 */

/** 링크를 깨뜨리는 쉼표·슬래시를 빼요. 카카오맵 좌표 링크는 쉼표로 이름과 좌표를 나눠서예요. */
function cleanName(name: string | null | undefined) {
  return (name ?? '').replace(/[,/]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** 우리나라 범위 안의 좌표인지 봐요. 0이나 뒤바뀐 좌표로 엉뚱한 곳이 열리지 않게 해요. */
function inKorea(latitude: number | null | undefined, longitude: number | null | undefined) {
  return typeof latitude === 'number' && typeof longitude === 'number'
    && latitude >= 33 && latitude <= 39 && longitude >= 124 && longitude <= 132;
}

/** "상호 지역" 검색어. 지역은 "서울 강남구"처럼 시도와 시군구예요. */
function searchQuery(name: string, area: string) {
  return [name, area.trim()].filter(Boolean).join(' ');
}

/** 좌표가 있으면 그 자리에 핀을 꽂은 카카오맵, 없으면 "상호 지역" 검색 결과를 열어요. */
export function kakaoMapUrl(name: string | null | undefined, area: string, latitude?: number | null, longitude?: number | null) {
  const label = cleanName(name);
  if (!label) return undefined;
  if (inKorea(latitude, longitude)) return `https://map.kakao.com/link/map/${encodeURIComponent(label)},${latitude},${longitude}`;
  return `https://map.kakao.com/link/search/${encodeURIComponent(searchQuery(label, area))}`;
}

/**
 * 카카오맵 앱을 바로 여는 주소(카카오 공식 URL Scheme, apis.map.kakao.com 가이드).
 * 좌표가 있으면 그 주변에서 상호를 검색해서 카카오맵의 가게 정보가 바로 보여요.
 * 앱이 없으면 열기가 실패해요. 그때는 화면에서 kakaoMapUrl(웹)로 다시 열어요.
 */
export function kakaoAppUrl(name: string | null | undefined, area: string, latitude?: number | null, longitude?: number | null) {
  const label = cleanName(name);
  if (!label) return undefined;
  if (inKorea(latitude, longitude)) return `kakaomap://search?q=${encodeURIComponent(label)}&p=${latitude},${longitude}`;
  return `kakaomap://search?q=${encodeURIComponent(searchQuery(label, area))}`;
}

/** 네이버 지도에서 "상호 지역"을 검색해요. 전체 주소보다 검색이 잘 돼요. */
export function naverMapUrl(name: string | null | undefined, area: string) {
  const label = cleanName(name);
  return label ? `https://map.naver.com/p/search/${encodeURIComponent(searchQuery(label, area))}` : undefined;
}

/** 전화 앱을 여는 링크. 번호가 여러 개면 첫 번호만 써요. 자릿수가 이상하면 버튼을 숨기도록 없음으로 돌려줘요. */
export function telUrl(phone: string | null | undefined) {
  const first = (phone ?? '').split(/[,/]/)[0];
  const digits = first.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 12 ? `tel:${digits}` : undefined;
}

/** "서울특별시 강남구 테헤란로 1" → "서울특별시 강남구". 시도·시군구 칸이 없는 곳(에디터 조사)에서 써요. */
export function areaFromAddress(address: string | null | undefined) {
  return (address ?? '').trim().split(/\s+/).slice(0, 2).join(' ');
}
