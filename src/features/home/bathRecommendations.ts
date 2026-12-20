import type { CuratedBath } from '../../types/bath';

function hasMood(bath: CuratedBath, mood: string) {
  return bath.mood?.split(',').some((value) => value.trim() === mood) ?? false;
}

function hasFacility(bath: CuratedBath, ...names: string[]) {
  return bath.facilities?.some((facility) => names.includes(facility.trim())) ?? false;
}

// Match the editor's recorded attributes. Conditional facilities do not count as confirmed.
const matchers = new Map<string, (bath: CuratedBath) => boolean>([
  ['레트로 감성', (bath) => hasMood(bath, '오래된 동네 감성')],
  ['모던·깔끔', (bath) => hasMood(bath, '현대적인 공간')],
  ['조용한', (bath) => hasMood(bath, '조용하고 아늑한 공간')],
  ['뷰 맛집', (bath) => hasMood(bath, '전망 좋은 곳') || hasFacility(bath, '전망대', '전망탕') ||
    /한강뷰 족욕|숲이 보이는 바깥 이벤트탕/.test(bath.note ?? '')],
  ['냉탕 진심', (bath) => hasFacility(bath, '냉탕')],
  ['열탕 러버', (bath) => hasFacility(bath, '열탕') ||
    /열탕·온탕도 암반수 사용|대온천탕·열탕·바가지탕|열탕(?:이)? (?:있음|있어요)/.test(bath.note ?? '')],
  ['노천탕', (bath) => hasFacility(bath, '노천탕')],
  ['사우나', (bath) => hasFacility(bath, '건식·습식 사우나', '건식 사우나', '습식 사우나', '사우나')],
  ['세신 맛집', (bath) => hasFacility(bath, '세신')],
  ['혼목 편한', (bath) => hasFacility(bath, '1인실', '1인 사우나') ||
    /개인실 1[~–-]\d+인|1인 리추얼/.test(bath.note ?? '')],
  ['새벽·24시', (bath) => /^(?:24시간(?:$|\s*\()|상시 개방(?:$|\s*\()|0[0-6]:\d{2}\s*[-–—~])/.test(bath.hours?.trim() ?? '')],
]);

export function rankCuratedBaths(baths: readonly CuratedBath[], preferences: readonly string[]) {
  const selected = [...new Set(preferences)].filter((preference) => matchers.has(preference));
  const ranked = baths.map((bath) => {
    const matched = selected.filter((preference) => matchers.get(preference)?.(bath));
    return {
      bath,
      matched,
      percent: selected.length ? Math.round(matched.length / selected.length * 100) : null,
    };
  });
  ranked.sort((a, b) => b.matched.length - a.matched.length);
  return { ranked, hasBathPreferences: selected.length > 0 };
}
