import type { BathStation } from '@/types/bath';
import { estimateWalkingMinutes } from './bathService';

export function formatStation(station: BathStation | null) {
  if (!station?.station_name) return '';
  const walk = station.distance_m === null ? '' : '도보 약 ' + estimateWalkingMinutes(station.distance_m) + '분';
  return [station.station_name, walk, station.line_name].filter(Boolean).join(' · ');
}

export function bathDetailHref(source: 'public' | 'curated', id: string) {
  return {
    pathname: '/bath-detail' as const,
    params: source === 'public' ? { id } : { source, place: id },
  };
}

export function won(amount: number | null) {
  if (amount === null) return '요금 확인 중';
  return amount.toLocaleString('ko-KR') + '원부터';
}
