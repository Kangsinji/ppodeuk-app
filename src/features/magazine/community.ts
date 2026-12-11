export const magazineTopics = ['반신욕', '추천템', '때밀이', '루틴', '탐방기', '입욕제'] as const;
export type MagazineTopic = (typeof magazineTopics)[number];

export const magazineKinds = {
  diary: { label: '목욕 일기', hint: '오늘의 목욕 기록', topic: '반신욕' },
  item: { label: '추천템', hint: '써보고 좋았던 아이템', topic: '추천템' },
  visit: { label: '탐방기', hint: '다녀온 목욕탕 이야기', topic: '탐방기' },
  qna: { label: '질문', hint: '목욕러에게 물어보기', topic: '루틴' },
} as const;
export type MagazineKind = keyof typeof magazineKinds;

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
export type MagazineDraft = Pick<MagazinePost, 'kind' | 'topic' | 'title' | 'body' | 'tags' | 'bath_ids' | 'self_paid' | 'sponsored' | 'comments_enabled' | 'likes_enabled'>;

export const emptyMagazineDraft: MagazineDraft = {
  kind: 'diary', topic: '반신욕', title: '', body: '', tags: [], bath_ids: [],
  self_paid: false, sponsored: false, comments_enabled: true, likes_enabled: true,
};
