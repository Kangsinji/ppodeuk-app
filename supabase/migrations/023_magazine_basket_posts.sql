-- 매거진 "바구니 자랑" 글 종류 + 전시용 예시 글 2개
-- 기존 magazine_posts 표에 글 종류 하나(basket)와 칸 하나(basket jsonb)만 추가해요.
-- 다른 글 종류와 기존 앱은 그대로 동작해요 (basket 칸은 바구니 자랑 글에만 채워져요).
begin;

-- 1) 글 종류에 'basket' 추가
alter table public.magazine_posts drop constraint if exists magazine_posts_kind_check;
alter table public.magazine_posts add constraint magazine_posts_kind_check
  check (kind in ('diary', 'item', 'visit', 'qna', 'basket'));

-- 2) 바구니 자랑 정보 칸
--    { years?, items: [{ name, memo?, self_paid?, photo? }], pins: [{ item, x, y }], qna: [{ q, a }], quote?, sample? }
--    photo는 photo_paths 안의 사진 번호, 핀 x·y는 사진 기준 비율(0~1)이에요.
alter table public.magazine_posts add column basket jsonb;
alter table public.magazine_posts add constraint magazine_posts_basket_shape check (
  basket is null or (
    jsonb_typeof(basket) = 'object'
    and jsonb_typeof(basket -> 'items') = 'array'
    and jsonb_array_length(basket -> 'items') between 1 and 20
    and jsonb_typeof(coalesce(basket -> 'pins', '[]'::jsonb)) = 'array'
    and jsonb_typeof(coalesce(basket -> 'qna', '[]'::jsonb)) = 'array'
    and pg_column_size(basket) <= 16384
  )
);
-- 바구니 자랑 글에만 basket 칸이 있어요.
alter table public.magazine_posts add constraint magazine_posts_basket_kind
  check ((kind = 'basket') = (basket is not null));

-- 3) 앱이 읽고 쓸 수 있게 권한 열기 (기존 칸들과 같은 방식)
grant select (basket) on public.magazine_posts to anon, authenticated;
grant insert (basket), update (basket) on public.magazine_posts to authenticated;

-- 4) 전시용 예시 글 2개. 사진은 앱에 들어 있는 이미지(asset:이름)를 써요.
--    작성자가 없는 글(author_id null)이라 누구도 수정·삭제할 수 없어요. 이미 있으면 건너뛰어요.
insert into public.magazine_posts
  (id, author_id, author_name, editorial, kind, topic, title, body, tags, photo_paths, created_at, basket)
values
(
  'basket-sample-mint', null, '민트님', false, 'basket', '루틴',
  '15년차 목욕러의 바구니엔 뭐가 들었을까?',
  E'Q. 목욕탕에 가면 제일 먼저 하는 일은?\n온탕에 바로 안 들어가요. 따뜻한 물로 샤워하고 10분쯤 몸을 데운 다음에 들어가야 몸이 놀라지 않아요.\n\nQ. 바구니에서 절대 안 빠지는 한 가지\n때밀이 장갑이요. 목욕탕마다 있긴 한데 손에 익은 내 것이 제일 편해요.\n\n“바구니는 가벼울수록 목욕탕에 자주 가게 돼요.”\n\n바구니 속 아이템 7개\n· 때밀이 장갑 — 손가락형. 15년째 같은 거 써요\n· 꽃잎 입욕제 — 집 반신욕 날 전용\n· 메쉬 목욕바구니 — 물 빠짐이 빨라서 좋아요\n· 미니 샴푸 — 작은 용기에 덜어 와요\n· 바디워시 — 향이 순한 걸로\n· 샤워캡 — 머리 안 감는 날 필수\n· 방수 파우치 — 젖은 물건은 따로',
  array['내돈내산', '단골탕', '주말아침목욕'],
  array['asset:basket-post-sample', 'asset:product-mitt', 'asset:product-bomb'],
  now(),
  $basket${
    "sample": true,
    "years": 15,
    "highlights": ["때밀이", "입욕제", "샤워캡"],
    "items": [
      { "name": "때밀이 장갑", "memo": "손가락형. 15년째 같은 거 써요", "self_paid": true, "photo": 1 },
      { "name": "꽃잎 입욕제", "memo": "집 반신욕 날 전용", "self_paid": true, "photo": 2 },
      { "name": "메쉬 목욕바구니", "memo": "물 빠짐이 빨라서 좋아요", "photo": 0 },
      { "name": "미니 샴푸", "memo": "작은 용기에 덜어 와요" },
      { "name": "바디워시", "memo": "향이 순한 걸로" },
      { "name": "샤워캡", "memo": "머리 안 감는 날 필수" },
      { "name": "방수 파우치", "memo": "젖은 물건은 따로" }
    ],
    "pins": [
      { "item": 4, "x": 0.386, "y": 0.386 },
      { "item": 0, "x": 0.480, "y": 0.322 },
      { "item": 2, "x": 0.538, "y": 0.807 }
    ],
    "qna": [
      { "q": "목욕탕에 가면 제일 먼저 하는 일은?", "a": "온탕에 바로 안 들어가요. 따뜻한 물로 샤워하고 10분쯤 몸을 데운 다음에 들어가야 몸이 놀라지 않아요." },
      { "q": "바구니에서 절대 안 빠지는 한 가지", "a": "때밀이 장갑이요. 목욕탕마다 있긴 한데 손에 익은 내 것이 제일 편해요." }
    ],
    "quote": "바구니는 가벼울수록 목욕탕에 자주 가게 돼요."
  }$basket$::jsonb
),
(
  'basket-sample-bogeul', null, '보글님', false, 'basket', '루틴',
  '3년차의 가벼운 반신욕 바구니',
  E'Q. 목욕탕에 가면 제일 먼저 하는 일은?\n물 한 잔 마시고 시작해요. 오래 있으면 목이 금방 말라요.\n\nQ. 바구니를 꾸릴 때 나만의 기준은?\n한 손으로 들 수 있을 만큼만 담아요.\n\n“바구니가 가벼우면 퇴근길에도 들르게 돼요.”\n\n바구니 속 아이템 4개\n· 꽃잎 입욕제 — 반신욕 20분 전용\n· 때밀이 장갑 — 벙어리형이라 빨리 끼워요\n· 샤워캡 — 머리가 덜 젖어요\n· 보습 크림 — 나오자마자 발라요',
  array['반신욕', '가벼운바구니'],
  array['asset:basket-post-sample', 'asset:product-bomb', 'asset:product-mitt'],
  now() - interval '1 hour',
  $basket${
    "sample": true,
    "years": 3,
    "items": [
      { "name": "꽃잎 입욕제", "memo": "반신욕 20분 전용", "self_paid": true, "photo": 1 },
      { "name": "때밀이 장갑", "memo": "벙어리형이라 빨리 끼워요", "photo": 2 },
      { "name": "샤워캡", "memo": "머리가 덜 젖어요" },
      { "name": "보습 크림", "memo": "나오자마자 발라요" }
    ],
    "pins": [
      { "item": 1, "x": 0.480, "y": 0.322 }
    ],
    "qna": [
      { "q": "목욕탕에 가면 제일 먼저 하는 일은?", "a": "물 한 잔 마시고 시작해요. 오래 있으면 목이 금방 말라요." },
      { "q": "바구니를 꾸릴 때 나만의 기준은?", "a": "한 손으로 들 수 있을 만큼만 담아요." }
    ],
    "quote": "바구니가 가벼우면 퇴근길에도 들르게 돼요."
  }$basket$::jsonb
)
on conflict (id) do nothing;

commit;
