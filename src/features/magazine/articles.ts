export const magazineCategories = [
  '전체',
  '목욕바구니',
  '홈배스',
  '목욕탕 산책',
  '사라지는 목욕탕',
] as const;

export type MagazineCategory = (typeof magazineCategories)[number];

type Article = {
  id: string;
  category: Exclude<MagazineCategory, '전체'>;
  title: string;
  intro: string;
  cover: string;
  sections: readonly { heading: string; text: string }[];
  places?: readonly { id: string; name: string }[];
};

export const articles: readonly [Article, ...Article[]] = [
  {
    id: 'cold-bath-walk',
    category: '목욕탕 산책',
    title: '냉탕이 궁금한 날, 서울 목욕탕 두 곳',
    intro: '같은 냉탕도 물과 주변 풍경이 다르면 기억에 남는 게 달라요. 구기동과 자양동에서 각자 어떤 점을 눈여겨보면 좋을지 정리했어요.',
    cover: '#BFE9DD',
    sections: [
      {
        heading: '구기동에서 암반수 냉탕',
        text: '북한산 등산로 입구에 있는 쉐레이암반수사우나는 냉탕에 지하 암반수를 쓰는 곳이에요. 냉탕을 좋아한다면 물의 느낌이나 다시 온탕에 들어갔을 때의 차이를 기록해 보세요.',
      },
      {
        heading: '자양동에서 두 개의 냉탕',
        text: '우리유황온천에는 냉탕이 두 개 있어요. 탕마다 체감이 어떻게 다른지, 내가 다시 들어가고 싶은 쪽은 어디였는지 비교하는 재미가 있어요.',
      },
      {
        heading: '목욕을 기억하는 짧은 메모',
        text: '몇 도였는지 몰라도 괜찮아요. 입수할 때 느낌, 사람이 많았는지, 쉬어 가기 편했는지 한 줄만 적어도 다음에 가고 싶은 곳을 고르기 쉬워요.',
      },
    ],
    places: [
      { id: 'ONGI-09', name: '구기동 쉐레이암반수사우나' },
      { id: 'ONGI-10', name: '자양동 우리유황온천' },
    ],
  },
  {
    id: 'home-bath-tools',
    category: '홈배스',
    title: '반신욕 도구, 때르미스부터 욕조 트레이까지',
    intro: '욕실에 물건을 하나 더 들이기 전에 손이 자주 가는지, 씻고 말리기 편한지부터 살펴봐요.',
    cover: '#FFDDEF',
    sections: [
      {
        heading: '때르미스, 어떤 모양이 편할까?',
        text: '때르미스로 불리는 정준산업 요술 때밀이 장갑에는 손가락형과 벙어리형이 있어요. 손가락을 따로 움직이고 싶다면 손가락형, 빨리 끼우고 벗고 싶다면 벙어리형부터 살펴보세요. 세트로 들이기 전에 집에서 쓰는 때수건과 용도가 겹치는지도 확인해 보세요.',
      },
      {
        heading: '욕조 트레이를 들이기 전에',
        text: '책이나 물컵을 올려두고 싶다면 먼저 욕조 가장자리의 폭과 트레이가 걸칠 자리를 확인해요. 꺼내고 말리는 일이 번거롭다면 욕조 옆에 가벼운 선반을 두는 편이 손이 더 자주 갈 수 있어요.',
      },
      {
        heading: '다음 목욕에 또 쓸 물건만',
        text: '젖은 장갑과 수건을 걸어둘 자리를 미리 정해두면 정리가 쉬워요. 한 번 써보고 사용감, 헹구는 데 드는 수고, 마르는 속도를 짧게 적어두면 다음에 살 물건의 기준이 생겨요.',
      },
    ],
  },
  {
    id: 'first-bath-basket',
    category: '목욕바구니',
    title: '목욕탕에 처음 가져갈 가벼운 바구니',
    intro: '자주 쓰는 것과 젖은 채로 가져오는 것을 나누면 작은 바구니 하나로도 충분해요.',
    cover: '#FFE6D6',
    sections: [
      {
        heading: '늘 쓰는 것부터',
        text: '평소 쓰는 세안제와 샴푸를 작은 용기에 나눠 담아 보세요. 수건이 필요한지 장소 안내를 먼저 확인하면 짐을 더 줄일 수 있어요.',
      },
      {
        heading: '마른 옷과 젖은 물건은 따로',
        text: '얇은 방수 주머니 하나를 준비해 젖은 때수건이나 세면용품을 따로 넣어요. 집에 돌아오면 주머니까지 열어서 말려두면 다음에 챙기기 쉬워요.',
      },
      {
        heading: '다음에 뺄 물건을 적어두기',
        text: '목욕을 마친 뒤 끝까지 꺼내지 않은 물건을 한 가지씩 빼 보세요. 두세 번 다녀오면 내 루틴에 맞는 바구니 구성이 남아요.',
      },
    ],
  },
];

export function getMagazineArticles(category: MagazineCategory) {
  return category === '전체' ? articles : articles.filter((article) => article.category === category);
}

export function getMagazineArticle(id?: string) {
  return id === undefined ? articles[0] : articles.find((article) => article.id === id);
}
