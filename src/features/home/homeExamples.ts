export const recommendations = [
  {
    name: '을지로 청수탕',
    description: '을지로3가 · 0.8km · 06:00–21:00',
    tags: '#레트로 감성  #냉탕 진심',
    match: 94,
    tile: '#BFE9DD',
    character: 'mint',
  },
  {
    name: '온담 사우나',
    description: '성수동 · 2.1km · 24시간',
    tags: '#세신 맛집  #사우나 필수',
    match: 88,
    tile: '#FCD9EA',
    character: 'pink',
  },
  {
    name: '금호 해수탕',
    description: '금호동 · 2.6km · 05:30–22:00',
    tags: '#동네 노포  #열탕 러버',
    match: 81,
    tile: '#FFF0B8',
    character: 'yellow',
  },
] as const;

export const exploreExamples = [
  { name: '망원 금성탕', area: '망원동', category: '대중목욕탕', reviews: 128, rating: '4.7', tile: '#CDE6FA' },
  { name: '서촌 한옥 스파', area: '서촌', category: '온천·스파', reviews: 342, rating: '4.6', tile: '#E7DDF7' },
] as const;
