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

export function bathSelectionHref(
  source: 'public' | 'curated',
  bath: { id: string; name: string },
  mode?: string,
  date?: string,
) {
  if (mode === 'record') {
    return {
      pathname: '/record' as const,
      params: { bath: bath.name, bathId: source === 'public' ? bath.id : undefined, date },
    };
  }
  if (mode === 'verify-record') {
    return {
      pathname: '/verify' as const,
      params: { purpose: 'record', date, ...(source === 'public' ? { bathId: bath.id } : { curatedId: bath.id }) },
    };
  }
  return bathDetailHref(source, bath.id);
}

export function won(amount: number | null) {
  if (amount === null) return null;
  return amount.toLocaleString('ko-KR') + '원부터';
}
