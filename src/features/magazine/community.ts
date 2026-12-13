export const magazineTopics = ['반신욕', '추천템', '때밀이', '루틴', '탐방기', '입욕제'] as const;
export type MagazineTopic = (typeof magazineTopics)[number];

export const magazineKinds = {
  diary: { label: '목욕 일기', hint: '오늘의 목욕 기록', topic: '반신욕' },
  item: { label: '추천템', hint: '써보고 좋았던 아이템', topic: '추천템' },
  visit: { label: '탐방기', hint: '다녀온 목욕탕 이야기', topic: '탐방기' },
  qna: { label: '질문', hint: '목욕러에게 물어보기', topic: '루틴' },
  basket: { label: '바구니 자랑', hint: '내 목욕바구니 보여 주기', topic: '루틴' },
} as const;
export type MagazineKind = keyof typeof magazineKinds;

/** 바구니 자랑 글쓰기에서 답하는 인터뷰 질문 */
export const basketQuestions = [
  '목욕탕에 가면 제일 먼저 하는 일은?',
  '바구니에서 절대 안 빠지는 한 가지',
  '바구니를 꾸릴 때 나만의 기준은?',
] as const;

/** 바구니 자랑 글의 아이템 하나 */
export type BasketPostItem = {
  name: string;
  memo?: string;
  self_paid?: boolean;
  /** 글 사진(photo_paths) 중 몇 번째 사진인지. 없으면 빈 칸으로 보여요. */
  photo?: number;
};
/** 사진 위 상품 태그 핀. x, y는 사진 기준 비율(0~1)이에요. */
export type BasketPin = { item: number; x: number; y: number };
/** 바구니 자랑 글에만 있는 추가 정보 (DB magazine_posts.basket 칸) */
export type BasketPostData = {
  years?: number;
  items: BasketPostItem[];
  pins: BasketPin[];
  qna: { q: string; a: string }[];
  quote?: string;
  /** 홈 카드에 보여 줄 짧은 아이템 이름 (예: 때밀이, 입욕제). 없으면 아이템 이름 앞 3개를 써요. */
  highlights?: string[];
  /** 전시용 예시 글 표시 */
  sample?: boolean;
};

export type MagazinePost = {
  id: string;
  author_name: string;
  editorial: boolean;
  kind: MagazineKind;
  topic: MagazineTopic;
  title: string;
  body: string;
  tags: string[];
  bath_ids: string[];
  photo_paths: string[];
  self_paid: boolean;
  sponsored: boolean;
  comments_enabled: boolean;
  likes_enabled: boolean;
  created_at: string;
  /** 바구니 자랑 글에만 있어요. 다른 글은 비어 있어요. */
  basket?: BasketPostData | null;
};

export type MagazineActivity = {
  post_id: string;
  likes: number;
  comments: number;
  liked: boolean;
  scrapped: boolean;
};
export type MagazineComment = { id: string; author_name: string; body: string; created_at: string; is_own: boolean };
export type MagazineEntry = MagazinePost & MagazineActivity;
export type MagazineDetail = MagazineEntry & { is_own: boolean };
export type MagazineDraft = Pick<MagazinePost, 'kind' | 'topic' | 'title' | 'body' | 'tags' | 'bath_ids' | 'self_paid' | 'sponsored' | 'comments_enabled' | 'likes_enabled' | 'basket'>;

export const emptyMagazineDraft: MagazineDraft = {
  kind: 'diary', topic: '반신욕', title: '', body: '', tags: [], bath_ids: [],
  self_paid: false, sponsored: false, comments_enabled: true, likes_enabled: true,
};
