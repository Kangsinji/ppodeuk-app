export const MOODS = ['레트로', '정겨움', '조용함', '활기참', '깔끔함', '따뜻함', '감각적'];
export const PURPOSES = ['혼자 휴식', '친구와', '연인과', '가족과', '여행 중', '운동 후', '피로 풀기'];
export const CROWD = ['한산했어요', '보통이었어요', '붐볐어요'];
export const CLEANLINESS = ['깨끗했어요', '보통이었어요', '아쉬웠어요'];
export const REVISIT = ['또 갈래요', '고민돼요', '다시 가진 않을 것 같아요'];

export type ReviewExperience = {
  moods: string[];
  purposes: string[];
  details?: string;
  crowd?: string;
  cleanliness?: string;
  facilities?: string;
  tips?: string;
  revisit?: string;
};

export function visitDateInKorea(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  return ['year', 'month', 'day'].map((part) => parts.find(({ type }) => type === part)?.value).join('-');
}
