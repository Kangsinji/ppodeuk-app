// 뽀득 디자인 기준 (개발 전달 문서 "디자인 기준"과 같은 값)
export const colors = {
  bg: '#F7F6F3',
  ink: '#111111',
  sub: '#5E5E5E',
  body: '#2D2D2D',
  card: '#FFFFFF',
  chip: '#EBE9E4',
  line: '#E2DFD8',
  soft: '#F1EFEA',
  mintBg: '#CFF3E6',
  mintInk: '#2E8F74',
  mintDeep: '#14382F',
  white: '#FFFFFF',
  warnBg: '#FFF4D6',
  warnInk: '#5C3D00',
  cat: {
    bath: '#BFE9DD',
    half: '#FFE6D6',
    home: '#E7DDF7',
  },
};

// 캐릭터 색: [밝은 면, 어두운 면]
export const blob = {
  mint: ['#A6EEDA', '#4FC2A5'],
  pink: ['#FFB3DA', '#EE5FAE'],
  yellow: ['#FFE58A', '#F4C430'],
  blue: ['#A9D8FF', '#4E9BE6'],
  apricot: ['#FFC9A8', '#E0804F'],
  lavender: ['#D9C8F5', '#8B6FC9'],
  gray: ['#E3E0DA', '#B9B4AA'],
  sky: ['#CDE6FA', '#7FB6E6'],
  lemon: ['#FFF0B8', '#F4C430'],
  rose: ['#FFC9E4', '#EE5FAE'],
} as const;

export type BlobColor = keyof typeof blob;

// 기분 5단계 (별로 → 최고). 표정 디자인 확정되면 MoodFace만 바꾸면 됨
export const moods = [
  { label: '별로', color: 'gray' as BlobColor },
  { label: '그냥', color: 'sky' as BlobColor },
  { label: '괜찮음', color: 'lemon' as BlobColor },
  { label: '개운', color: 'rose' as BlobColor },
  { label: '최고', color: 'mint' as BlobColor },
];

export const fonts = {
  r: 'NotoSansKR_400Regular',
  m: 'NotoSansKR_500Medium',
  b: 'NotoSansKR_700Bold',
  x: 'NotoSansKR_900Black',
};

export const radius = { pill: 999, card: 20, big: 28 };
