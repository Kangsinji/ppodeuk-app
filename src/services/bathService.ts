import { supabase } from '../lib/supabase';

import type {
    Bath,
    BathDetail,
    BathSearchOptions,
    BathStation,
    CuratedBath,
} from '../types/bath';

// 전체 목욕탕 개수 조회
export async function getBathCount() {
  const { count, error } = await supabase
    .from('baths')
    .select('id', {
      count: 'exact',
      head: true,
    });

  if (error) throw error;

  return count ?? 0;
}

// 목욕탕 검색 및 필터링
export async function searchBaths(
  options: BathSearchOptions = {}
) {
  const {
    keyword = '',
    province,
    category,
    oldOnly = false,
    sort = 'old',
    page = 0,
    pageSize = 30,
  } = options;

  let query = supabase
    .from('baths')
    .select('*', { count: 'exact' });

  // 지역 필터
  if (province && province !== '전국') {
    query = query.eq('province', province);
  }

  // 업종 필터
  if (category && category !== '전체') {
    query = query.eq('category', category);
  }

  // 인허가 기준 30년 이상
  if (oldOnly) {
    const year = new Date().getFullYear();

    query = query.lte(
      'licensed_year',
      year - 30
    );
  }

  // 이름, 지역, 주소 검색
  const word = keyword
    .trim()
    .replace(/[(),.%*_"\\]/g, ' ')
    .trim();

  if (word) {
    query = query.or(
      `name.ilike.%${word}%,` +
      `district.ilike.%${word}%,` +
      `province.ilike.%${word}%,` +
      `address.ilike.%${word}%`
    );
  }

  // 정렬
  if (sort === 'old') {
    query = query.order('licensed_year', {
      ascending: true,
      nullsFirst: false,
    });
  } else {
    query = query.order('name');
  }

  query = query.order('id');

  // 페이지 단위 조회
  const from = page * pageSize;
  const to = from + pageSize - 1;

  const { data, error, count } =
    await query.range(from, to);

  if (error) throw error;

  return {
    baths: (data ?? []) as Bath[],
    total: count ?? 0,
  };
}

// 특정 목욕탕 상세 정보 조회
export async function getBathById(
  id: string
): Promise<BathDetail> {
  const { data: bath, error: bathError } =
    await supabase
      .from('baths')
      .select('*')
      .eq('id', id)
      .single();

  if (bathError) throw bathError;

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

// 에디터 큐레이션 시설 조회
export async function getCuratedBaths() {
  const { data, error } = await supabase
    .from('curated_baths')
    .select('*')
    .order('name');

  if (error) throw error;

  return (data ?? []) as CuratedBath[];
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

// 네이버 지도 검색 주소 생성
export function getBathMapUrl(
  name: string,
  address: string = ''
) {
  return (
    'https://map.naver.com/p/search/' +
    encodeURIComponent(`${name} ${address}`)
  );
}