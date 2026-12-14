import { districtsOf, provinceAliases, REGION_NAMES } from '@/data/searchRegions';
import publicBathDetails from '@/data/public-bath-visit-details.json';
import { won } from '@/services/bathDisplay';
import { NEAR_STATION_MAX_METERS, SAUNA_ROOM_AVAILABLE, oldBathLicenseYearCutoff } from '@/services/bathService';
import type { BathDetail, CuratedBath, PublicBathVisitInfo } from '@/types/bath';

const verifiedDetails: Readonly<Partial<Record<string, PublicBathVisitInfo>>> = publicBathDetails;
const districtSuffix = /(?<=.{2})[시군구]$/;
const neighborhood = /^[가-힣][가-힣\d]*[읍면동리가]$/;
const distinctiveFacilities = new Set(['노천탕', '냉탕', '온천수', '불가마·한증막', '소금방', '아이스룸', '세신']);

function curatedFeatures(bath: CuratedBath) {
  const moods = (bath.mood ?? '').split(',').map((mood) => mood.trim())
    .filter((mood) => mood && mood.length <= 20 && !/미확인|확인 중|[₩\d]|영업|가격|요금|예약/.test(mood));
  const facilities = (bath.facilities ?? []).map((facility) => facility.trim())
    .filter((facility) => distinctiveFacilities.has(facility));
  const category = (bath.category ?? '').replace(/\s/g, '');
  return [...new Set([...moods, ...facilities])]
    .filter((feature) => !feature.replace(/\s/g, '').split('·').some((part) => category.includes(part)))
    .slice(0, 2);
}

function shortLocation(area: string, address: string, district = '') {
  const [addressProvince, ...addressParts] = address.trim().split(/[\s,(]+/);
  const [areaProvince, ...areaParts] = area.trim().split(/\s+/);
  const province = areaProvince || addressProvince;
  const candidates = REGION_NAMES.filter((region) => provinceAliases(region).includes(province));
  const knownDistrict = district.split(/\s+/).filter(Boolean);
  const region = candidates.find((item) => districtsOf(item).includes(knownDistrict[0] || addressParts[0]))
    ?? (candidates.length === 1 ? candidates[0] : undefined);
  if (!region && !areaProvince) return '';

  const addressDistrict = addressParts[0];
  const city = knownDistrict[0]
    || (region && districtsOf(region).includes(addressDistrict) ? addressDistrict : areaParts[0]);
  const tail = addressParts.slice(addressDistrict === city ? 1 : 0);
  const districtDetail = knownDistrict[1] || (tail[0]?.endsWith('구') ? tail[0] : '');
  const subarea = districtDetail
    || tail.find((part, index) => index === 0 && neighborhood.test(part))
    || new RegExp('\\(([가-힣][가-힣\\d]*[읍면동리가])(?=[, )])').exec(address)?.[1];
  const base = [region || province, city?.replace(districtSuffix, '')].filter(Boolean).join(' ');
  return subarea ? `${base} (${subarea})` : base;
}

function shortHours(value?: string | null) {
  const hours = value?.trim() ?? '';
  if (!hours || /^(미확인|확인 중|정보 없음)$/.test(hours)) return '영업시간 정보 없음';
  const reservation = /예약제|사전 예약|예약 시간표/.test(hours);
  if (/24\s*시간|^상시 개방/.test(hours)) {
    return /마감|제외|별도|다름|상이/.test(hours) ? '운영시간 상이' : '24시간 영업';
  }
  const schedule = hours.split(/(?:[·,]\s*)?(?:입장 마감|발권|정기휴무|매주\s+[가-힣]+요일 휴무)/)[0];
  const times = [...schedule.matchAll(/(\d{1,2})(?::([0-5]\d)|시)/g)]
    .map(([, hour, minute]) => `${hour.padStart(2, '0')}:${minute ?? '00'}`);
  const ranges = [...schedule.matchAll(/(\d{1,2})(?::([0-5]\d)|시)\s*[~∼–—-]\s*(\d{1,2})(?::([0-5]\d)|시)/g)]
    .map(([, start, startMinute, end, endMinute]) =>
      `${start.padStart(2, '0')}:${startMinute ?? '00'} ~ ${end.padStart(2, '0')}:${endMinute ?? '00'}`);
  const uniqueRanges = [...new Set(ranges)];
  if (uniqueRanges.length > 1 || (times.length > ranges.length * 2 && times.length > 1)) return '운영시간 상이';
  if (reservation) return '예약제';
  if (uniqueRanges.length === 1) return uniqueRanges[0];
  if (times.length === 1 && /개장|오픈/.test(hours)) return `${times[0]} 개장`;
  return '영업시간 정보 없음';
}

function shortPrice(value?: string | null) {
  const description = (value ?? '').split(' · 행정안전부 착한가격업소')[0];
  const amounts = [...new Set(description.match(/\d{1,3}(?:,\d{3})+|\d+\s*(?=원)/g)
    ?.map((amount) => Number(amount.replace(/[,\s]/g, ''))).filter((amount) => amount > 0))];
  if (amounts.length > 1) return '요금 상이';
  if (amounts.length === 1) return amounts[0].toLocaleString('ko-KR') + (/원\s*부터/.test(description) ? '원부터' : '원');
  return undefined;
}

export function publicBathSummary(bath: BathDetail) {
  const address = bath.road_address || bath.address || bath.lot_address || '';
  const candidate = bath.visit_info ?? verifiedDetails[bath.id];
  const visit = candidate?.name === bath.name && address.includes(candidate.address)
    && (!candidate.expiresAt || Date.now() < Date.parse(candidate.expiresAt)) ? candidate : undefined;
  const localityAddress = /\([가-힣][가-힣\d]*[읍면동리가](?=[, )])/.test(address) ? address : bath.lot_address || address;
  const storedPrice = shortPrice(bath.price);
  const price = bath.price?.includes('행정안전부 착한가격업소 · 2026.09 기준')
    ? shortPrice(visit?.price) ?? storedPrice : storedPrice ?? shortPrice(visit?.price);
  const distance = bath.station?.distance_m;
  const features: string[] = [];
  if (bath.licensed_year && bath.licensed_year <= oldBathLicenseYearCutoff()) features.push('30년 넘은 노포');
  if (bath.sauna_status === SAUNA_ROOM_AVAILABLE) features.push('발한실 있음');
  if (distance != null && distance >= 0 && distance <= NEAR_STATION_MAX_METERS) features.push('역 도보 10분');
  return {
    location: shortLocation(bath.province || bath.province_full || '', localityAddress, bath.district ?? ''),
    hours: shortHours(visit?.hours),
    price,
    features: features.slice(0, 2),
  };
}

export function curatedBathSummary(bath: CuratedBath) {
  const area = bath.area?.trim().replace(/\s+/g, ' ') ?? '';
  return {
    location: /\([^)]+\)/.test(area)
      ? area.replace(/\s*\(/g, ' (')
      : shortLocation(area, bath.address ?? ''),
    hours: shortHours(bath.hours),
    price: bath.min_price && bath.min_price > 0 ? won(bath.min_price) ?? undefined : shortPrice(bath.price),
    features: curatedFeatures(bath),
  };
}
