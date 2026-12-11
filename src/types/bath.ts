import type { SearchRegion } from '@/data/searchRegions';

export type BathVisitInfoSource = { label: string; url: string };

export type PublicBathVisitInfo = {
  name: string;
  address: string;
  checkedOn: string;
  expiresAt?: string;
  price?: string;
  hours?: string;
  holiday?: string;
  sources: BathVisitInfoSource[];
};

export interface Bath {
  id: string;
  name: string;
  status: string | null;
  province: string | null;
  province_full: string | null;
  district: string | null;
  category: string | null;
  licensed_year: number | null;
  area_pyeong: string | null;
  bathroom_count: string | null;
  sauna_status: string | null;
  address: string | null;
  road_address: string | null;
  lot_address: string | null;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  cold_bath: string | null;
  scrub_service: string | null;
  towel_provided: string | null;
  early_open: string | null;
  regular_holiday: string | null;
  price: string | null;
  verified_at: string | null;
  visit_info?: PublicBathVisitInfo | null;
  source: string | null;
}

export interface BathStation {
  bath_id: string;
  station_name: string | null;
  line_name: string | null;
  distance_m: number | null;
}

export interface CuratedBath {
  id: string;
  name: string;
  category: string | null;
  area: string | null;
  mood: string | null;
  min_price: number | null;
  price: string | null;
  hours: string | null;
  off_days: string | null;
  facilities: string[] | null;
  note: string | null;
  address: string | null;
  trust: string | null;
  survey_date: string | null;
  visit_info_sources?: BathVisitInfoSource[] | null;
}

export type CuratedMapBath = CuratedBath & Partial<Pick<Bath, 'latitude' | 'longitude'>>;

export interface BathDetail extends Bath {
  station: BathStation | null;
}

export interface BathSearchOptions {
  keyword?: string;
  province?: string;
  category?: string;
  oldOnly?: boolean;
  saunaOnly?: boolean;
  nearStation?: boolean;
  sort?: 'old' | 'name';
  page?: number;
  pageSize?: number;
  bounds?: BathMapBounds;
  area?: BathSearchArea;
  excludeIds?: string[];
}

export type BathMapBounds = { south: number; north: number; west: number; east: number };
export type BathSearchArea = { region: SearchRegion; district?: string; ward?: string };
