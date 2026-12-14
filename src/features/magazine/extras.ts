import type { MagazinePost, MagazineTopic } from './community';

// 매거진 글에 덧붙이는 선택 항목이에요. DB 글 구조는 그대로 두고, 글 ID로 연결해요.
// 여기 적지 않은 글은 요약·꿀템·TIP이 보이지 않아요.

export const magazineImages = {
  trayMitt: require('@/assets/magazine/thumb-tray-mitt.png'),
  editorsPick: require('@/assets/magazine/hero-editors-pick.png'),
  bath: require('@/assets/magazine/thumb-bath.png'),
  cold: require('@/assets/magazine/thumb-cold.png'),
  basketVeteran: require('@/assets/magazine/thumb-basket-veteran.png'),
  basketHalfbath: require('@/assets/magazine/thumb-basket-halfbath.png'),
  basketBeginner: require('@/assets/magazine/thumb-basket-beginner.png'),
  productMitt: require('@/assets/magazine/product-mitt.png'),
  productTray: require('@/assets/magazine/product-tray.png'),
  productBomb: require('@/assets/magazine/product-bomb.png'),
} as const;
type ImageKey = keyof typeof magazineImages;

/** 예시 글 사진에 쓰는 앱 내장 이미지. DB에는 "asset:이름"으로 적어요. */
const magazineAssets: Partial<Record<string, number>> = {
  'basket-post-sample': require('@/assets/magazine/basket-post-sample.png'),
  'avatar-ppodeuk': require('@/assets/magazine/avatar-ppodeuk.png'),
  'product-mitt': magazineImages.productMitt,
  'product-tray': magazineImages.productTray,
  'product-bomb': magazineImages.productBomb,
};
export function magazineAsset(name: string) {
  return magazineAssets[name];
}
export const ppodeukAvatar = magazineAssets['avatar-ppodeuk'];

const topicImages: Record<MagazineTopic, ImageKey> = {
  반신욕: 'bath', 입욕제: 'bath', 탐방기: 'cold', 루틴: 'basketVeteran', 추천템: 'trayMitt', 때밀이: 'trayMitt',
};

export type MagazineProduct = {
  /** 홈 가로 카드에 쓰는 짧은 이름 */
  label: string;
  /** 홈 가로 카드 아래 한 줄 */
  short: string;
  /** 글 속 꿀템 카드에 쓰는 이름과 설명 */
  name: string;
  desc: string;
  image: ImageKey;
  /** 바구니 담기를 누르면 내 목욕바구니에 들어가는 이름 */
  basketItem: string;
  /** 이 물건을 소개하는 글. 없으면 카드를 눌러도 이동하지 않아요. */
  postId?: string;
};

export type ProductId = 'mitt' | 'tray' | 'bomb';
export const magazineProducts: Record<ProductId, MagazineProduct> = {
  mitt: {
    label: '때르미스 장갑', short: '손가락형 vs 벙어리형',
    name: '요술 때밀이 장갑', desc: '꼼꼼하게는 손가락형, 빠르게는 벙어리형',
    image: 'productMitt', basketItem: '때밀이 장갑', postId: 'home-bath-tools',
  },
  tray: {
    label: '원목 욕조 트레이', short: '책·물컵 올려두기',
    name: '원목 욕조 트레이', desc: '욕조 폭과 걸칠 자리부터 확인하기',
    image: 'productTray', basketItem: '욕조 트레이', postId: 'home-bath-tools',
  },
  bomb: {
    label: '꽃잎 입욕제', short: '반신욕에 향 더하기',
    name: '꽃잎 입욕제', desc: '반신욕에 향 더하기',
    image: 'productBomb', basketItem: '입욕제',
  },
};
/** 홈 "반신욕 추천템" 가로 카드 순서 */
export const homeProducts: ProductId[] = ['mitt', 'tray', 'bomb'];

type MagazineExtra = {
  /** 커버 그림(카드·에디터 픽·상세 공통). 글에 올린 사진보다 먼저 써요. 없으면 사진 → 주제 그림 순서예요. */
  cover?: ImageKey;
  featuredCover?: ImageKey;
  /** 제목을 이 글자 뒤에서 줄바꿈해요. 제목이 이 글자로 시작할 때만 적용돼요. */
  titleBreak?: string;
  summary?: string[];
  /** 본문 소제목(문단 첫 줄)이 heading인 문단 바로 뒤에 꿀템 카드를 보여 줘요. */
  products?: { after: string; id: ProductId }[];
  tip?: string;
};

const extras: Partial<Record<string, MagazineExtra>> = {
  'home-bath-tools': {
    cover: 'trayMitt',
    featuredCover: 'editorsPick',
    titleBreak: '반신욕 도구,',
    summary: [
      '때르미스는 손가락형(꼼꼼)과 벙어리형(빠름) 중 고르기',
      '욕조 트레이는 욕조 폭과 걸칠 자리부터 확인',
      '다음 목욕에 또 쓸 물건만 들이기',
    ],
    products: [
      { after: '때르미스, 어떤 모양이 편할까?', id: 'mitt' },
      { after: '욕조 트레이를 들이기 전에', id: 'tray' },
    ],
    tip: '새 물건은 한 번에 하나씩 들여 보세요. 무엇이 내 손에 맞았는지 알기 쉬워요.',
  },
  'cold-bath-walk': {
    summary: [
      '구기동 쉐레이암반수사우나는 냉탕에 암반수를 써요',
      '자양동 우리유황온천은 냉탕 두 곳을 비교해 보기',
      '입수 느낌과 붐빔을 한 줄만 적어도 충분해요',
    ],
  },
  // 바구니 글 세 개는 목록에서 서로 다른 그림을 써요.
  'basket-sample-mint': { cover: 'basketVeteran' },
  'basket-sample-bogeul': { cover: 'basketHalfbath' },
  'first-bath-basket': {
    cover: 'basketBeginner',
    summary: [
      '늘 쓰는 세안제와 샴푸를 작은 용기에 나눠 담기',
      '젖은 물건은 방수 주머니에 따로',
      '끝까지 안 꺼낸 물건은 다음에 하나씩 빼기',
    ],
  },
};

export function magazineExtra(id: string): MagazineExtra {
  return extras[id] ?? {};
}

/** 이 글에 정해 둔 커버 그림. 정해 둔 게 없으면 undefined예요. */
export function magazineFixedCover(post: Pick<MagazinePost, 'id'>, featured = false) {
  const extra = extras[post.id];
  const key = (featured ? extra?.featuredCover : undefined) ?? extra?.cover;
  return key ? magazineImages[key] : undefined;
}

export function magazineCoverImage(post: Pick<MagazinePost, 'id' | 'topic'>) {
  return magazineFixedCover(post) ?? magazineImages[topicImages[post.topic]];
}

export function magazineTitle(post: Pick<MagazinePost, 'id' | 'title'>) {
  const cut = extras[post.id]?.titleBreak;
  return cut && post.title.startsWith(cut) && post.title.length > cut.length
    ? `${cut}\n${post.title.slice(cut.length).trim()}` : post.title;
}

/** 글자 수로 어림한 읽는 시간(분). 천천히 읽는 속도(1분에 200자)로 잡고 올림해요. */
export function readMinutes(body: string) {
  return Math.max(1, Math.ceil(body.replace(/\s+/g, '').length / 200));
}

/** 카드·목록에 쓰는 "작성자 · n분" */
export function magazineMeta(post: Pick<MagazinePost, 'kind' | 'author_name' | 'body' | 'basket'>) {
  if (post.kind === 'qna') return '고수에게 물어봐';
  if (post.kind === 'basket') return `${post.author_name} · 아이템 ${post.basket?.items.length ?? 0}개`;
  return `${post.author_name} · ${readMinutes(post.body)}분`;
}
