// 실행: deno test supabase/functions/verify-receipt/  (또는 node --test supabase/functions/verify-receipt/receipt_test.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addressKeys, analyzeReceipt, dedupeKey, extractPhones, linesFromFields, matchPlace, normalizePlacePhones,
  type PlaceProfile,
} from './receipt.ts';

const NOW = new Date('2026-12-10T03:00:00Z'); // 한국 시간 2026-12-10 12:00

const goryeo: PlaceProfile = {
  name: '고려목욕탕',
  phones: normalizePlacePhones('033-651-1259'),
  addresses: ['강원특별자치도 강릉시 하평1길 20 (포남동)', '강원특별자치도 강릉시 포남동 1291'],
  district: '강릉시',
};

const goryeoReceipt = [
  '고려목욕탕',
  '사업자번호 123-45-67890 대표 홍길동',
  '강원 강릉시 하평1길 20',
  'TEL 033-651-1259',
  '거래일시 2026-12-08 14:32:11',
  '대인 입욕 1 9,000',
  '합계 9,000원',
  '카드사 고객센터 1588-1234',
  '승인번호 12345678',
];

test('CLOVA 글자 조각을 lineBreak 기준으로 줄로 묶어요', () => {
  const lines = linesFromFields([
    { inferText: '고려', lineBreak: false }, { inferText: '목욕탕', lineBreak: true },
    { inferText: '합계', lineBreak: false }, { inferText: '9,000원', lineBreak: true },
    { inferText: '꼬리' },
  ]);
  assert.deepEqual(lines, ['고려 목욕탕', '합계 9,000원', '꼬리']);
});

test('영수증 항목을 읽어요', () => {
  const facts = analyzeReceipt(goryeoReceipt, NOW);
  assert.deepEqual(facts.phones, ['0336511259']);
  assert.equal(facts.paidAt?.toISOString(), '2026-12-08T05:32:11.000Z');
  assert.equal(facts.paidAtPrecision, 'second');
  assert.equal(facts.receiptNo, '12345678');
  assert.equal(facts.amount, 9000);
});

test('전화번호가 같으면 통과해요', () => {
  assert.equal(matchPlace(goryeo, analyzeReceipt(goryeoReceipt, NOW)), 'phone');
});

test('전화번호가 달라도 도로명+건물번호가 같으면 통과해요', () => {
  const lines = ['고려사우나', '강릉시 하평1길 20', 'TEL 033-000-0000'];
  assert.equal(matchPlace(goryeo, analyzeReceipt(lines, NOW)), 'address');
});

test('이름 핵심어와 시군구가 같으면 통과해요', () => {
  const lines = ['고려사우나', '강원도 강릉시', '합계 9,000'];
  assert.equal(matchPlace(goryeo, analyzeReceipt(lines, NOW)), 'name_district');
});

test('이름과 지역번호 없는 전화번호가 같으면 통과해요', () => {
  const lines = ['고려 목욕탕', '전화 651-1259'];
  assert.equal(matchPlace(goryeo, analyzeReceipt(lines, NOW)), 'name_local_phone');
});

test('다른 목욕탕 영수증은 거절해요', () => {
  const lines = ['을지로 청수탕', '서울 중구 을지로 100', 'TEL 02-123-4567', '2026-12-08 10:00'];
  assert.equal(matchPlace(goryeo, analyzeReceipt(lines, NOW)), null);
});

test('이름만 같고 다른 단서가 없으면 거절해요', () => {
  assert.equal(matchPlace(goryeo, analyzeReceipt(['고려목욕탕', '합계 9,000'], NOW)), null);
});

test('카드사 대표번호와 사업자번호는 전화번호로 보지 않아요', () => {
  assert.deepEqual(extractPhones('고객센터 1588-1234 사업자 123-45-67890'), []);
});

test('날짜 형식을 여러 가지로 읽고 시간 제한은 두지 않아요', () => {
  const short = analyzeReceipt(['26/12/08 09:05'], NOW);
  assert.equal(short.paidAt?.toISOString(), '2026-12-08T00:05:00.000Z');
  assert.equal(short.paidAtPrecision, 'minute');

  const old = analyzeReceipt(['2024.03.01'], NOW);
  assert.equal(old.paidAt?.toISOString(), '2024-03-01T03:00:00.000Z'); // 시각이 없으면 한국 시간 정오
  assert.equal(old.paidAtPrecision, 'day');
});

test('미래 날짜는 잘못 읽은 것으로 보고 버려요', () => {
  assert.equal(analyzeReceipt(['2026-12-25 10:00'], NOW).paidAt, null);
});

test('승인번호가 다음 줄에 있어도 읽어요', () => {
  assert.equal(analyzeReceipt(['승인 번호', '87654321'], NOW).receiptNo, '87654321');
});

test('중복 방지 키를 만들어요', () => {
  const withNo = analyzeReceipt(goryeoReceipt, NOW);
  assert.equal(dedupeKey('public:B1', withNo), 'public:B1|no|12345678|2026-12-08|9000');

  const cash = analyzeReceipt(['2026-12-08 14:32:11', '합계 9,000'], NOW);
  assert.equal(dedupeKey('public:B1', cash), 'public:B1|time|2026-12-08T05:32:11.000Z|9000');

  assert.equal(dedupeKey('public:B1', analyzeReceipt(['2026-12-08 14:32', '합계 9,000'], NOW)), null);
});

test('주소 비교 키와 여러 전화번호를 정리해요', () => {
  assert.deepEqual(addressKeys('강원특별자치도 강릉시 동해대로3305번길 17 (죽헌동)'), ['동해대로3305번길17']);
  assert.deepEqual(addressKeys('강원특별자치도 강릉시 포남동 1291'), ['포남동1291']);
  assert.deepEqual(normalizePlacePhones('02-123-4567, 02-765-4321'), ['021234567', '027654321']);
});
