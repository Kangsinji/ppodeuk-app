// 영수증 OCR 글자를 분석하고 목욕탕 정보와 비교하는 순수 함수 모음이에요.
// 네트워크나 Deno API를 쓰지 않아서 receipt_test.ts로 따로 테스트할 수 있어요.

export type ClovaField = { inferText?: unknown; lineBreak?: unknown };

export type PlaceProfile = {
  name: string;
  phones: string[];
  addresses: string[];
  district?: string | null;
};

export type ReceiptFacts = {
  lines: string[];
  compact: string;
  phones: string[];
  localNumbers: string[];
  paidAt: Date | null;
  paidAtPrecision: 'second' | 'minute' | 'day' | null;
  receiptNo: string | null;
  amount: number | null;
};

export type MatchSignal = 'phone' | 'address' | 'name_district' | 'name_local_phone';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const FUTURE_TOLERANCE_MS = 10 * 60 * 1000;
const NAME_SUFFIXES = /(불한증막|한증막|찜질방|사우나|목욕탕|목욕장|대중탕|온천|스파|휴게텔|랜드|탕)+$/;

/** 비교용으로 공백·기호를 지우고 숫자·영문·한글만 남겨요. */
export function compactText(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
}

const digitsOnly = (value: string) => value.replace(/\D/g, '');

/** CLOVA General OCR의 글자 조각을 lineBreak 기준으로 줄 단위로 묶어요. */
export function linesFromFields(fields: ClovaField[]): string[] {
  const lines: string[] = [];
  let current: string[] = [];
  for (const field of fields) {
    if (typeof field?.inferText === 'string' && field.inferText.trim()) current.push(field.inferText.trim());
    if (field?.lineBreak === true && current.length) {
      lines.push(current.join(' '));
      current = [];
    }
  }
  if (current.length) lines.push(current.join(' '));
  return lines.map((line) => line.normalize('NFKC'));
}

/** 지역번호가 있는 전화번호(0으로 시작)만 숫자로 모아요. 카드사 대표번호(1588 등)는 0으로 시작하지 않아 제외돼요. */
export function extractPhones(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(/(?<!\d)(0\d{1,2})[\s).-]*(\d{3,4})[\s.-]*(\d{4})(?!\d)/g)) {
    const phone = match[1] + match[2] + match[3];
    if (phone.length >= 9 && phone.length <= 11 && !phone.startsWith('080')) found.add(phone);
  }
  return [...found];
}

/** 지역번호 없이 찍힌 번호(예: 643-4738)를 모아요. */
function extractLocalNumbers(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(/(?<![\d-])(\d{3,4})-(\d{4})(?![\d-])/g)) found.add(match[1] + match[2]);
  return [...found];
}

/** 목욕탕 데이터의 전화번호 칸을 숫자만 남긴 목록으로 바꿔요. 여러 개가 쉼표 등으로 이어진 경우도 처리해요. */
export function normalizePlacePhones(value: string | null | undefined): string[] {
  if (!value) return [];
  return value.split(/[,/·]|\s{2,}/).map(digitsOnly).filter((phone) => phone.length >= 9 && phone.length <= 11);
}

/** 주소에서 "도로명+건물번호"(예: 하평1길20)와 "동·리+지번"(예: 포남동1291) 비교 키를 뽑아요. */
export function addressKeys(address: string | null | undefined): string[] {
  if (!address) return [];
  const text = address.normalize('NFKC').replace(/\([^)]*\)/g, ' ');
  const keys = new Set<string>();
  const road = [...text.matchAll(/([가-힣0-9]+(?:로|길))\s*(\d+(?:-\d+)?)/g)].at(-1);
  if (road) keys.add(compactText(road[1] + road[2]));
  const lot = [...text.matchAll(/([가-힣0-9]+(?:동|리|가))\s*(\d+(?:-\d+)?)(?!\d)/g)].at(-1);
  if (lot) keys.add(compactText(lot[1] + lot[2]));
  return [...keys].filter((key) => key.length >= 4);
}

function kstDate(y: number, m: number, d: number, hh = 12, mm = 0, ss = 0): Date | null {
  if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59 || ss > 59) return null;
  const utc = Date.UTC(y, m - 1, d, hh, mm, ss) - KST_OFFSET_MS;
  const check = new Date(utc + KST_OFFSET_MS);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
  return new Date(utc);
}

const DATE_PATTERN = /(?<!\d)(20\d{2}|\d{2})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})(?!\d)/;
const TIME_PATTERN = /(?<!\d)([01]?\d|2[0-3])\s*:\s*([0-5]\d)(?:\s*:\s*([0-5]\d))?(?!\d)/;
const DATE_LABEL = /결제|거래|승인|판매|일시|날짜|일자|매출/;

/** 결제 일시를 한국 시간으로 읽어요. 시각이 없으면 그날 정오로 둬요. 미래 날짜는 잘못 읽은 것으로 보고 버려요. */
export function extractPaidAt(lines: string[], now: Date): Pick<ReceiptFacts, 'paidAt' | 'paidAtPrecision'> {
  const ordered = [...lines.filter((line) => DATE_LABEL.test(line)), ...lines.filter((line) => !DATE_LABEL.test(line))];
  for (const line of ordered) {
    const date = line.match(DATE_PATTERN);
    if (!date) continue;
    const year = date[1].length === 2 ? 2000 + Number(date[1]) : Number(date[1]);
    const rest = line.slice((date.index ?? 0) + date[0].length);
    const time = rest.match(TIME_PATTERN);
    const paidAt = time
      ? kstDate(year, Number(date[2]), Number(date[3]), Number(time[1]), Number(time[2]), Number(time[3] ?? 0))
      : kstDate(year, Number(date[2]), Number(date[3]));
    if (!paidAt || year < 2000 || paidAt.getTime() > now.getTime() + FUTURE_TOLERANCE_MS) continue;
    return { paidAt, paidAtPrecision: time ? (time[3] ? 'second' : 'minute') : 'day' };
  }
  return { paidAt: null, paidAtPrecision: null };
}

const RECEIPT_NO_LABEL = /(승인\s*번\s*호|승인\s*no|거래\s*번\s*호|영수증\s*번\s*호|전표\s*번\s*호)/i;

/** 승인번호·거래번호처럼 영수증마다 다른 번호를 읽어요. 같은 줄에 없으면 다음 줄 맨 앞 숫자를 봐요. */
export function extractReceiptNo(lines: string[]): string | null {
  for (let i = 0; i < lines.length; i += 1) {
    const label = lines[i].match(RECEIPT_NO_LABEL);
    if (!label) continue;
    const after = lines[i].slice((label.index ?? 0) + label[0].length);
    const sameLine = after.match(/(\d[\d-]{3,24})/);
    const nextLine = lines[i + 1]?.match(/^\s*(\d[\d-]{3,24})/);
    const value = digitsOnly(sameLine?.[1] ?? nextLine?.[1] ?? '');
    if (value.length >= 4 && value.length <= 20) return value;
  }
  return null;
}

const AMOUNT_LABEL = /(합\s*계|총\s*액|총\s*금\s*액|결제\s*금\s*액|받을\s*금\s*액|청구\s*금\s*액|판매\s*금\s*액|승인\s*금\s*액)/;

/** 합계·결제금액 줄의 금액(원)을 읽어요. */
export function extractAmount(lines: string[]): number | null {
  for (let i = 0; i < lines.length; i += 1) {
    const label = lines[i].match(AMOUNT_LABEL);
    if (!label) continue;
    const after = lines[i].slice((label.index ?? 0) + label[0].length);
    const numbers = [...after.matchAll(/(\d{1,3}(?:,\d{3})+|\d+)/g)].map((m) => Number(m[1].replace(/,/g, '')));
    const next = lines[i + 1]?.match(/^\s*(\d{1,3}(?:,\d{3})+|\d+)\s*원?\s*$/);
    const amount = numbers.at(-1) ?? (next ? Number(next[1].replace(/,/g, '')) : undefined);
    if (amount !== undefined && Number.isSafeInteger(amount) && amount > 0 && amount <= 10_000_000) return amount;
  }
  return null;
}

export function analyzeReceipt(lines: string[], now: Date): ReceiptFacts {
  const text = lines.join('\n');
  return {
    lines,
    compact: compactText(text),
    phones: extractPhones(text),
    localNumbers: extractLocalNumbers(text),
    ...extractPaidAt(lines, now),
    receiptNo: extractReceiptNo(lines),
    amount: extractAmount(lines),
  };
}

/** 영수증에 이 목욕탕 이름이 있는지 봐요. "고려목욕탕" → "고려"처럼 업종 이름을 뗀 핵심 이름도 확인해요. */
export function nameMatches(name: string, compact: string) {
  const full = compactText(name);
  if (full.length >= 2 && compact.includes(full)) return true;
  const core = full.replace(NAME_SUFFIXES, '');
  return core.length >= 2 && core !== full && compact.includes(core);
}

/**
 * 영수증이 이 목욕탕 것인지 판단해요. 하나라도 맞으면 통과예요.
 * 1) 전화번호(지역번호 포함) 일치  2) 도로명+건물번호 또는 동+지번 일치
 * 3) 이름 + 시군구 일치  4) 이름 + 지역번호 없는 전화번호 일치
 */
export function matchPlace(place: PlaceProfile, facts: ReceiptFacts): MatchSignal | null {
  const placePhones = new Set(place.phones.map(digitsOnly));
  if (facts.phones.some((phone) => placePhones.has(phone))) return 'phone';
  if (place.addresses.flatMap(addressKeys).some((key) => facts.compact.includes(key))) return 'address';
  if (!nameMatches(place.name, facts.compact)) return null;
  const district = compactText(place.district ?? '');
  if (district.length >= 2 && facts.compact.includes(district)) return 'name_district';
  const locals = new Set(facts.localNumbers);
  if ([...placePhones].some((phone) => locals.has(phone.slice(-8)) || locals.has(phone.slice(-7)))) return 'name_local_phone';
  return null;
}

function kstDay(date: Date) {
  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * 같은 영수증을 두 번 쓰지 못하게 막는 키예요.
 * 승인번호가 있으면 장소+번호+결제일+금액, 없으면 초 단위 결제 시각+금액을 써요.
 * 둘 다 없으면 null이고, 이때는 같은 사진(해시) 검사만 적용돼요.
 */
export function dedupeKey(placeKey: string, facts: ReceiptFacts): string | null {
  if (facts.receiptNo) {
    return [placeKey, 'no', facts.receiptNo, facts.paidAt ? kstDay(facts.paidAt) : '-', facts.amount ?? '-'].join('|');
  }
  if (facts.paidAt && facts.paidAtPrecision === 'second' && facts.amount !== null) {
    return [placeKey, 'time', facts.paidAt.toISOString(), facts.amount].join('|');
  }
  return null;
}
