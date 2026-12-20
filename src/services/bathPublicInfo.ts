// 목욕탕 상세의 공공데이터 항목(영업 상태·업력·위생 등급)을 화면 글자로 바꾸는 함수들이에요.
// 다른 파일을 불러오지 않아서 따로 실행해 확인할 수 있어요.

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 한국 시간 기준 올해예요. */
export function koreaYear(now = new Date()) {
  return new Date(now.getTime() + KST_OFFSET_MS).getUTCFullYear();
}

/**
 * 인허가 연도로 업력을 만들어요. 2001년이면 2026년에는 "2001년부터 · 26년째"예요.
 * 연도만 있어서 그해를 1년째로 세요. 이상한 연도면 아무것도 보여 주지 않아요.
 */
export function businessSince(licensedYear: number | null | undefined, now = new Date()) {
  const thisYear = koreaYear(now);
  if (!licensedYear || !Number.isInteger(licensedYear) || licensedYear < 1900 || licensedYear > thisYear) return undefined;
  const years = thisYear - licensedYear + 1;
  return years === 1 ? `${licensedYear}년부터 · 올해 인허가` : `${licensedYear}년부터 · ${years}년째`;
}

export type BusinessStatus = '영업중' | '휴업' | '폐업';

/** DB의 영업 상태를 세 가지 중 하나로 읽어요. 그 밖의 값(깨진 글자 등)은 표시하지 않아요. */
export function businessStatus(value: string | null | undefined): BusinessStatus | undefined {
  const text = value?.trim();
  return text === '영업중' || text === '휴업' || text === '폐업' ? text : undefined;
}

/** "2026-12-06" → "2026.12.06" */
export function formatDay(value: string | null | undefined) {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}.${match[2]}.${match[3]}` : undefined;
}

const HYGIENE_GRADES: Record<string, string> = {
  최우수: '최우수 (녹색 등급)',
  우수: '우수 (황색 등급)',
  일반관리: '일반관리 (백색 등급)',
};
/** 기준 연도가 이 햇수보다 오래되면 지금 상태와 다를 수 있어서 숨겨요. */
export const HYGIENE_MAX_AGE_YEARS = 3;

/** 공중위생서비스평가 등급을 "최우수 (녹색 등급) · 2025년 기준"처럼 만들어요. 없거나 오래됐으면 숨겨요. */
export function hygieneRating(grade: string | null | undefined, year: number | null | undefined, now = new Date()) {
  const label = grade ? HYGIENE_GRADES[grade.trim()] : undefined;
  const thisYear = koreaYear(now);
  if (!label || !year || !Number.isInteger(year) || year > thisYear || thisYear - year > HYGIENE_MAX_AGE_YEARS) return undefined;
  return `${label} · ${year}년 기준`;
}

/** 등급 색(녹색·황색·백색)에 맞춘 작은 이모지. */
const HYGIENE_EMOJI: Record<string, string> = { 최우수: '🟢', 우수: '🟡', 일반관리: '⚪' };

export function hygieneEmoji(grade: string | null | undefined) {
  return grade ? HYGIENE_EMOJI[grade.trim()] : undefined;
}
