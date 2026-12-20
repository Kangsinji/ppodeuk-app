import curatedVisitInfo from '../data/curated-bath-visit-details.json';
import { supabase, supabaseReady } from '../lib/supabase';
import { districtAddressPrefixes, districtsOf, provinceAliases, wardsOf } from '@/data/searchRegions';
import { HYGIENE_MAX_AGE_YEARS, koreaYear } from '@/services/bathPublicInfo';

import type {
    Bath,
    BathDetail,
    BathSearchOptions,
    BathMapBounds,
    BathSearchArea,
    BathStation,
    CuratedBath,
} from '../types/bath';

export const NEAR_STATION_MAX_METERS = 540;
export const SAUNA_ROOM_AVAILABLE = '있음';
export const oldBathLicenseYearCutoff = () => new Date().getFullYear() - 30;

function requireConnection() {
  if (!supabaseReady) throw new Error('Supabase 연결 설정을 확인해 주세요.');
}

// 검색·개수·지도가 모두 이 함수를 거쳐요. 폐업한 곳은 여기서 한 번에 빼요.
// 상세 화면(getBathById)은 즐겨찾기·내 후기에서 들어올 수 있어서 폐업한 곳도 그대로 열어요.
// status가 비어 있는(null) 행은 neq 조건에서 함께 빠지지만, 현재 데이터에는 null이 없어요(2026-12-11 확인).
function bathQuery(select: string, head: boolean, area?: BathSearchArea, count: 'exact' | null = 'exact') {
  let query = supabase.from('baths').select(select, { count: count ?? undefined, head }).neq('status', '폐업');
  if (!area) return query;
  const { region, district, ward } = area;
  const districts = districtsOf(region);
  query = query.in('province', provinceAliases(region));
  if (district && districts.includes(district)) {
    query = query.eq('district', district);
    if (ward && wardsOf(region, district).includes(ward)) {
      const conditions = districtAddressPrefixes(region, district, ward).flatMap((prefix) =>
        ['road_address', 'lot_address', 'address'].map((column) => `${column}.ilike.${prefix} %`));
      query = query.or(conditions.join(','));
    }
  } else if (region === '전남' || region === '광주') {
    query = query.in('district', districts);
  }
  return query;
}

export async function getBathCount(options: Pick<BathSearchOptions, 'province' | 'oldOnly' | 'area'> = {}) {
  requireConnection();
  let query = bathQuery('id', true, options.area);
  if (options.province && options.province !== '전국') query = query.eq('province', options.province);
  if (options.oldOnly) query = query.lte('licensed_year', oldBathLicenseYearCutoff());
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

export async function searchBaths(options: BathSearchOptions = {}) {
  requireConnection();
  const {
    keyword = '', province, category, oldOnly = false, saunaOnly = false,
    nearStation = false, hygieneGood = false, sort = 'old', page = 0, pageSize = 30, bounds, area, excludeIds,
  } = options;
  const words = keyword.match(/[\p{L}\p{N}]+/gu)?.slice(0, 8) ?? [];
  const from = page * pageSize;
  const stationFields = 'station:bath_stations(bath_id,station_name,line_name,distance_m)';
  const aliases = words.map((_, i) => 'station_word_' + i);
  const select = ['*', stationFields, ...aliases.map((alias) => alias + ':bath_stations()')].join(',');

  function buildQuery(head = false) {
    let query = bathQuery(select, head, area);
    if (excludeIds?.length) query = query.not('id', 'in', `(${excludeIds.map((id) => JSON.stringify(id)).join(',')})`);
    if (bounds) {
      query = query.gte('latitude', bounds.south).lte('latitude', bounds.north)
        .gte('longitude', bounds.west).lte('longitude', bounds.east)
        .or('latitude.neq.0,longitude.neq.0');
    }
    if (province && province !== '전국') query = query.eq('province', province);
    if (category && category !== '전체') query = query.eq('category', category);
    if (oldOnly) query = query.lte('licensed_year', oldBathLicenseYearCutoff());
    if (saunaOnly) query = query.eq('sauna_status', SAUNA_ROOM_AVAILABLE);
    if (nearStation) query = query.lte('station.distance_m', NEAR_STATION_MAX_METERS).not('station', 'is', null);
    // 상세 화면과 같은 기준: 3년이 넘은 등급은 치지 않아요.
    if (hygieneGood) query = query.in('hygiene_grade', ['최우수', '우수']).gte('hygiene_year', koreaYear() - HYGIENE_MAX_AGE_YEARS);
    words.forEach((word, index) => {
      const alias = aliases[index];
      const pattern = '%' + word + '%';
      const fields = ['name', 'district', 'province', 'category', 'address', 'road_address'];
      const direct = fields.map((field) => field + '.ilike.' + pattern);
      query = query
        .or('station_name.ilike.' + pattern + ',line_name.ilike.' + pattern, { referencedTable: alias })
        .or([...direct, alias + '.not.is.null'].join(','));
    });
    return (sort === 'old'
      ? query.order('licensed_year', { ascending: true, nullsFirst: false })
      : query.order('name')).order('id');
  }

  const firstWord = words[0];
  if (!firstWord) {
    const { data, count, error } = await buildQuery().range(from, from + pageSize - 1);
    if (error) throw error;
    return { baths: (data ?? []) as unknown as BathDetail[], total: count ?? 0 };
  }

  // 상호에 첫 검색어가 있는 결과를 먼저 배치하고 페이지 크기를 유지합니다.
  const pattern = '%' + firstWord + '%';
  const preferredCount = await buildQuery(true).ilike('name', pattern);
  if (preferredCount.error) throw preferredCount.error;
  const preferredTotal = preferredCount.count ?? 0;
  const preferredSize = Math.max(0, Math.min(pageSize, preferredTotal - from));
  const otherSize = pageSize - preferredSize;
  const otherFrom = Math.max(0, from - preferredTotal);
  const remaining = buildQuery(otherSize === 0).not('name', 'ilike', pattern);
  const [preferred, other] = await Promise.all([
    preferredSize ? buildQuery().ilike('name', pattern).range(from, from + preferredSize - 1) : null,
    otherSize ? remaining.range(otherFrom, otherFrom + otherSize - 1) : remaining,
  ]);
  if (preferred?.error) throw preferred.error;
  if (other.error) throw other.error;
  return {
    baths: [...(preferred?.data ?? []), ...(other.data ?? [])] as unknown as BathDetail[],
    total: preferredTotal + (other.count ?? 0),
  };
}

export async function getCuratedMapCoordinates() {
  requireConnection();
  const { data, error } = await supabase.from('curated_bath_review_links')
    .select('curated_bath_id, bath_id, bath:baths(latitude,longitude)')
    .returns<{ curated_bath_id: string; bath_id: string; bath: Pick<Bath, 'latitude' | 'longitude'> | null }[]>();
  if (error) throw error;
  return new Map((data ?? []).map(({ curated_bath_id, bath_id, bath }) =>
    [curated_bath_id, { bathId: bath_id, latitude: bath?.latitude ?? null, longitude: bath?.longitude ?? null }]));
}

export async function getBathAreaBounds(area: BathSearchArea, limits: BathMapBounds): Promise<BathMapBounds | null> {
  requireConnection();
  const queryEdge = async (column: 'latitude' | 'longitude', ascending: boolean) => {
    const { data, error } = await bathQuery('latitude,longitude', false, area, null)
      .gte('latitude', limits.south).lte('latitude', limits.north)
      .gte('longitude', limits.west).lte('longitude', limits.east)
      .order(column, { ascending }).limit(1).maybeSingle<{ latitude: number; longitude: number }>();
    if (error) throw error;
    return data?.[column];
  };
  const [south, north, west, east] = await Promise.all([
    queryEdge('latitude', true), queryEdge('latitude', false), queryEdge('longitude', true), queryEdge('longitude', false),
  ]);
  return south === undefined || north === undefined || west === undefined || east === undefined
    ? null : { south, north, west, east };
}

// 특정 목욕탕 상세 정보 조회
export async function getBathById(
  id: string
): Promise<BathDetail | null> {
  requireConnection();
  const { data: bath, error: bathError } =
    await supabase
      .from('baths')
      .select('*')
      .eq('id', id)
      .maybeSingle();

  if (bathError) throw bathError;
  if (!bath) return null;

  // 가까운 지하철역 조회
  const { data: station, error: stationError } =
    await supabase
      .from('bath_stations')
      .select('*')
      .eq('bath_id', id)
      .maybeSingle();

  if (stationError) throw stationError;

  return {
    ...(bath as Bath),
    station: station as BathStation | null,
  };
}

export type BathHygiene = Pick<Bath, 'hygiene_grade' | 'hygiene_year' | 'hygiene_source' | 'hygiene_source_url'>;

// 인허가 목욕탕 한 곳의 위생 등급만 가져와요. 에디터 조사 목욕탕 상세에서 써요.
export async function getBathHygiene(id: string): Promise<BathHygiene | null> {
  requireConnection();
  const { data, error } = await supabase.from('baths')
    .select('hygiene_grade, hygiene_year, hygiene_source, hygiene_source_url')
    .eq('id', id).maybeSingle<BathHygiene>();
  if (error) throw error;
  return data;
}

type CuratedVisitInfo =Pick<CuratedBath, 'name' | 'price' | 'hours' | 'off_days' | 'note' | 'min_price'> & {
  address: string;
  survey_date: string;
  sources: NonNullable<CuratedBath['visit_info_sources']>;
};

const curatedInfo: Readonly<Partial<Record<string, CuratedVisitInfo>>> = curatedVisitInfo;
const unconfirmedCuratedBathId = 'ONGI-06';

function withCuratedVisitInfo(bath: CuratedBath): CuratedBath {
  const info = curatedInfo[bath.id];
  if (!info || bath.name !== info.name || bath.address !== info.address) return bath;
  if ((bath.survey_date ?? '') >= info.survey_date) return bath;
  const { sources, ...details } = info;
  return { ...bath, ...details, visit_info_sources: sources };
}

// 에디터 큐레이션 시설 조회
export async function getCuratedBaths() {
  requireConnection();
  const { data, error } = await supabase
    .from('curated_baths')
    .select('*')
    .neq('id', unconfirmedCuratedBathId)
    .order('name');

  if (error) throw error;

  return (data ?? []).map(row => withCuratedVisitInfo(row as CuratedBath));
}

export async function getCuratedBathById(id: string): Promise<CuratedBath | null> {
  requireConnection();
  const { data, error } = await supabase.from('curated_baths').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? withCuratedVisitInfo(data as CuratedBath) : null;
}

// 지하철역 도보 시간 추정
export function estimateWalkingMinutes(
  distanceMeters: number
) {
  return Math.max(
    1,
    Math.round(distanceMeters * 1.25 / 67)
  );
}

