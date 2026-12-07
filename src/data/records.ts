// 아카이브 예시 데이터 (2026년 11월). 실제 앱에서는 서버의 기록으로 바뀌어요.
export type Cat = 'bath' | 'half' | 'home';
export type LogItem = { day: number; cat: Cat; mood: number; title: string; note: string };

export const NOV_2026: LogItem[] = [
  { day: 2, cat: 'half', mood: 4, title: '반신욕 25분 · 40℃', note: '라벤더 입욕제, 재즈 플레이리스트' },
  { day: 4, cat: 'half', mood: 3, title: '반신욕 20분 · 39℃', note: '마사지바로 종아리 풀기' },
  { day: 7, cat: 'home', mood: 2, title: '바디 스크럽 데이', note: '소금 스크럽 → 바디오일' },
  { day: 9, cat: 'bath', mood: 3, title: '을지로 청수탕', note: '엄마랑 같이. 바나나우유 필수' },
  { day: 11, cat: 'half', mood: 4, title: '반신욕 30분 · 40℃', note: '유자 입욕제, 책 한 챕터' },
  { day: 14, cat: 'half', mood: 1, title: '반신욕 15분 · 38℃', note: '피곤해서 짧게' },
  { day: 18, cat: 'half', mood: 3, title: '반신욕 20분 · 40℃', note: '마사지 오일 새로 개시' },
  { day: 22, cat: 'bath', mood: 4, title: '온담 사우나', note: '건식 사우나 90도, 수면실 조용함' },
  { day: 23, cat: 'half', mood: 2, title: '반신욕 15분 · 39℃', note: '물이 금방 식음' },
  { day: 25, cat: 'half', mood: 4, title: '간이 욕조 첫 개시', note: '접이식 욕조 생각보다 넉넉함' },
  { day: 28, cat: 'half', mood: 3, title: '반신욕 25분 · 40℃', note: '캔들 켜고 조용히' },
  { day: 30, cat: 'bath', mood: 4, title: '을지로 청수탕', note: '열탕 42도 → 냉탕 3세트' },
];

export const CAT_INFO: Record<Cat, { name: string; tile: string; photo: [string, string]; dot: string; tag: string }> = {
  bath: { name: '목욕탕 · 입장권', tile: '#BFE9DD', photo: ['#B9E6F2', '#2F7E99'], dot: '#2E8F74', tag: '#CFF3E6' },
  half: { name: '반신욕', tile: '#FFE6D6', photo: ['#FFE7B8', '#8E5B43'], dot: '#E0804F', tag: '#FFE6D6' },
  home: { name: '집 목욕', tile: '#E7DDF7', photo: ['#F4ECE6', '#CFBCAF'], dot: '#8B6FC9', tag: '#EEE6FA' },
};
