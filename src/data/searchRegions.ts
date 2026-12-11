// MOIS 2026 local-government areas, with the 2026 Incheon and Jeonnam–Gwangju changes.
// Special-city general districts are supplemental levels, not separate provinces.
export const REGIONS = {
  서울: '강남구 강동구 강북구 강서구 관악구 광진구 구로구 금천구 노원구 도봉구 동대문구 동작구 마포구 서대문구 서초구 성동구 성북구 송파구 양천구 영등포구 용산구 은평구 종로구 중구 중랑구',
  경기: '가평군 고양시 과천시 광명시 광주시 구리시 군포시 김포시 남양주시 동두천시 부천시 성남시 수원시 시흥시 안산시 안성시 안양시 양주시 양평군 여주시 연천군 오산시 용인시 의왕시 의정부시 이천시 파주시 평택시 포천시 하남시 화성시',
  부산: '강서구 금정구 기장군 남구 동구 동래구 부산진구 북구 사상구 사하구 서구 수영구 연제구 영도구 중구 해운대구',
  경남: '거제시 거창군 고성군 김해시 남해군 밀양시 사천시 산청군 양산시 의령군 진주시 창녕군 창원시 통영시 하동군 함안군 함양군 합천군',
  인천: '강화군 검단구 계양구 남동구 미추홀구 부평구 서해구 연수구 영종구 옹진군 제물포구',
  대구: '군위군 남구 달서구 달성군 동구 북구 서구 수성구 중구',
  경북: '경산시 경주시 고령군 구미시 김천시 문경시 봉화군 상주시 성주군 안동시 영덕군 영양군 영주시 영천시 예천군 울릉군 울진군 의성군 청도군 청송군 칠곡군 포항시',
  전남: '강진군 고흥군 곡성군 광양시 구례군 나주시 담양군 목포시 무안군 보성군 순천시 신안군 여수시 영광군 영암군 완도군 장성군 장흥군 진도군 함평군 해남군 화순군',
  광주: '광산구 남구 동구 북구 서구',
  전북: '고창군 군산시 김제시 남원시 무주군 부안군 순창군 완주군 익산시 임실군 장수군 전주시 정읍시 진안군',
  강원: '강릉시 고성군 동해시 삼척시 속초시 양구군 양양군 영월군 원주시 인제군 정선군 철원군 춘천시 태백시 평창군 홍천군 화천군 횡성군',
  충남: '계룡시 공주시 금산군 논산시 당진시 보령시 부여군 서산시 서천군 아산시 예산군 천안시 청양군 태안군 홍성군',
  충북: '괴산군 단양군 보은군 영동군 옥천군 음성군 제천시 증평군 진천군 청주시 충주시',
  울산: '남구 동구 북구 울주군 중구',
  대전: '대덕구 동구 서구 유성구 중구',
  제주: '서귀포시 제주시',
  세종: '',
} as const;

export type SearchRegion = keyof typeof REGIONS;
export const REGION_NAMES = Object.keys(REGIONS) as SearchRegion[];

const GENERAL_DISTRICTS: Record<string, string> = {
  '경기:고양시': '덕양구 일산동구 일산서구',
  '경기:부천시': '소사구 오정구 원미구',
  '경기:성남시': '분당구 수정구 중원구',
  '경기:수원시': '권선구 영통구 장안구 팔달구',
  '경기:안산시': '단원구 상록구',
  '경기:안양시': '동안구 만안구',
  '경기:용인시': '기흥구 수지구 처인구',
  '경기:화성시': '동탄구 만세구 병점구 효행구',
  '경남:창원시': '마산합포구 마산회원구 성산구 의창구 진해구',
  '경북:포항시': '남구 북구',
  '전북:전주시': '덕진구 완산구',
  '충남:천안시': '동남구 서북구',
  '충북:청주시': '상당구 서원구 청원구 흥덕구',
};

const PREFIXES: Record<SearchRegion, string[]> = {
  서울: ['서울특별시', '서울시'], 경기: ['경기도'], 부산: ['부산광역시', '부산시'],
  경남: ['경상남도', '경남도'], 인천: ['인천광역시', '인천시'], 대구: ['대구광역시', '대구시'],
  경북: ['경상북도', '경북도'], 전남: ['전라남도', '전남광주통합특별시', '전남광주특별시'],
  광주: ['광주광역시', '광주시', '전남광주통합특별시', '전남광주특별시'],
  전북: ['전북특별자치도', '전라북도'], 강원: ['강원특별자치도', '강원도'],
  충남: ['충청남도', '충남도'], 충북: ['충청북도', '충북도'], 울산: ['울산광역시', '울산시'],
  대전: ['대전광역시', '대전시'], 제주: ['제주특별자치도', '제주도'], 세종: ['세종특별자치시', '세종시'],
};

export function isSearchRegion(value?: string): value is SearchRegion {
  return !!value && Object.hasOwn(REGIONS, value);
}

export const districtsOf = (region: SearchRegion) => REGIONS[region] ? REGIONS[region].split(' ') : [];
export const wardsOf = (region: SearchRegion, district: string) => GENERAL_DISTRICTS[`${region}:${district}`]?.split(' ') ?? [];

export function provinceAliases(region: SearchRegion) {
  const oldCombined = region === '광주' || region === '전남' ? ['전남광주'] : [];
  return [region, ...PREFIXES[region], ...oldCombined];
}

export function districtAddressPrefixes(region: SearchRegion, district: string, ward: string) {
  return [district, ...[region, ...PREFIXES[region]].map((prefix) => `${prefix} ${district}`)]
    .map((prefix) => `${prefix} ${ward}`);
}

export function addressMatchesRegion(address: string, region: SearchRegion, district?: string, ward?: string) {
  const [province, city, subdivision] = address.trim().split(/\s+/);
  if (!provinceAliases(region).includes(province)) return false;
  // 광주와 전남은 통합 이전 지명을 탐색 범위로도 제공해요.
  if ((region === '광주' || region === '전남') && !districtsOf(region).includes(city)) return false;
  return (!district || city === district) && (!ward || subdivision === ward);
}
