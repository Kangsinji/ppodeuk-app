begin;

create table public.magazine_posts (
  id text primary key default gen_random_uuid()::text,
  author_id uuid references auth.users on delete cascade default auth.uid(),
  author_name text not null check (char_length(author_name) between 1 and 40),
  editorial boolean not null default false,
  kind text not null check (kind in ('diary', 'item', 'visit', 'qna')),
  topic text not null check (topic in ('반신욕', '추천템', '때밀이', '루틴', '탐방기', '입욕제')),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  body text not null check (char_length(btrim(body)) between 1 and 8000),
  tags text[] not null default '{}' check (cardinality(tags) <= 8),
  bath_ids text[] not null default '{}' check (cardinality(bath_ids) <= 5),
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 10),
  self_paid boolean not null default false,
  sponsored boolean not null default false,
  comments_enabled boolean not null default true,
  likes_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  check (not (self_paid and sponsored))
);
create table public.magazine_comments (
  id uuid primary key default gen_random_uuid(),
  post_id text not null references public.magazine_posts on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  author_name text not null check (char_length(author_name) between 1 and 40),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create table public.magazine_reactions (
  post_id text not null references public.magazine_posts on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  kind text not null check (kind in ('like', 'scrap')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, kind)
);
create index magazine_posts_latest on public.magazine_posts (created_at desc, id);
create index magazine_comments_post_latest on public.magazine_comments (post_id, created_at desc);
create index magazine_reactions_user_latest on public.magazine_reactions (user_id, kind, created_at desc);

alter table public.magazine_posts enable row level security;
alter table public.magazine_comments enable row level security;
alter table public.magazine_reactions enable row level security;
revoke all on public.magazine_posts, public.magazine_comments, public.magazine_reactions from public, anon, authenticated;
grant select (id, author_name, editorial, kind, topic, title, body, tags, bath_ids, photo_paths, self_paid,
  sponsored, comments_enabled, likes_enabled, created_at) on public.magazine_posts to anon, authenticated;
grant insert (id, author_name, kind, topic, title, body, tags, bath_ids, photo_paths, self_paid,
  sponsored, comments_enabled, likes_enabled) on public.magazine_posts to authenticated;
grant select (id, post_id, author_name, body, created_at) on public.magazine_comments to anon, authenticated;
grant insert (post_id, author_name, body) on public.magazine_comments to authenticated;
grant select, delete on public.magazine_reactions to authenticated;
grant insert (post_id, kind) on public.magazine_reactions to authenticated;

create policy magazine_read_posts on public.magazine_posts for select using (true);
create policy magazine_publish on public.magazine_posts for insert to authenticated
  with check (author_id = (select auth.uid()) and not editorial
    and not exists (select 1 from unnest(photo_paths) as p(path)
      where p.path is null or split_part(p.path, '/', 1) <> (select auth.uid())::text)
    and not exists (select 1 from unnest(bath_ids) as b(id)
      where not exists (select 1 from public.curated_baths c where c.id = b.id)));
create policy magazine_read_comments on public.magazine_comments for select using (true);
create policy magazine_comment on public.magazine_comments for insert to authenticated
  with check (user_id = (select auth.uid()) and exists
    (select 1 from public.magazine_posts p where p.id = post_id and p.comments_enabled));
create policy magazine_own_reactions on public.magazine_reactions for select to authenticated
  using (user_id = (select auth.uid()));
create policy magazine_react on public.magazine_reactions for insert to authenticated
  with check (user_id = (select auth.uid()) and (kind = 'scrap' or exists
    (select 1 from public.magazine_posts p where p.id = post_id and p.likes_enabled)));
create policy magazine_remove_reaction on public.magazine_reactions for delete to authenticated
  using (user_id = (select auth.uid()));

create function public.get_magazine_activity(p_ids text[])
returns table (post_id text, likes integer, comments integer, liked boolean, scrapped boolean)
language sql stable security definer set search_path = '' as $$
  select p.id,
    (select count(*)::integer from public.magazine_reactions r where r.post_id = p.id and r.kind = 'like'),
    (select count(*)::integer from public.magazine_comments c where c.post_id = p.id),
    exists (select 1 from public.magazine_reactions r where r.post_id = p.id and r.kind = 'like' and r.user_id = auth.uid()),
    exists (select 1 from public.magazine_reactions r where r.post_id = p.id and r.kind = 'scrap' and r.user_id = auth.uid())
  from public.magazine_posts p where p.id in (select unnest(p_ids[1:60]));
$$;
revoke all on function public.get_magazine_activity(text[]) from public, anon, authenticated;
grant execute on function public.get_magazine_activity(text[]) to anon, authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('magazine-photos', 'magazine-photos', true, 5000000, array['image/jpeg'])
on conflict (id) do nothing;
create policy magazine_upload_photo on storage.objects for insert to authenticated
  with check (bucket_id = 'magazine-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy magazine_remove_unpublished_photo on storage.objects for delete to authenticated
  using (bucket_id = 'magazine-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.magazine_posts p where name = any(p.photo_paths)));
create policy magazine_read_own_photo on storage.objects for select to authenticated
  using (bucket_id = 'magazine-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

insert into public.magazine_posts (id, author_name, editorial, kind, topic, title, body, tags, bath_ids)
select s.id, '뽀득 에디터', true, s.kind, s.topic, s.title, s.body, s.tags, s.bath_ids
from jsonb_to_recordset($magazine_seed$[
  {
    "id": "cold-bath-walk",
    "kind": "visit",
    "topic": "탐방기",
    "tags": [
      "냉탕"
    ],
    "title": "냉탕이 궁금한 날, 서울 목욕탕 두 곳",
    "body": "같은 냉탕도 물과 주변 풍경이 다르면 기억에 남는 게 달라요. 구기동과 자양동에서 각자 어떤 점을 눈여겨보면 좋을지 정리했어요.\n\n구기동에서 암반수 냉탕\n북한산 등산로 입구에 있는 쉐레이암반수사우나는 냉탕에 지하 암반수를 쓰는 곳이에요. 냉탕을 좋아한다면 물의 느낌이나 다시 온탕에 들어갔을 때의 차이를 기록해 보세요.\n\n자양동에서 두 개의 냉탕\n우리유황온천에는 냉탕이 두 개 있어요. 탕마다 체감이 어떻게 다른지, 내가 다시 들어가고 싶은 쪽은 어디였는지 비교하는 재미가 있어요.\n\n목욕을 기억하는 짧은 메모\n몇 도였는지 몰라도 괜찮아요. 입수할 때 느낌, 사람이 많았는지, 쉬어 가기 편했는지 한 줄만 적어도 다음에 가고 싶은 곳을 고르기 쉬워요.",
    "bath_ids": [
      "ONGI-09",
      "ONGI-10"
    ]
  },
  {
    "id": "home-bath-tools",
    "kind": "item",
    "topic": "추천템",
    "tags": [
      "반신욕",
      "때밀이"
    ],
    "title": "반신욕 도구, 때르미스부터 욕조 트레이까지",
    "body": "욕실에 물건을 하나 더 들이기 전에 손이 자주 가는지, 씻고 말리기 편한지부터 살펴봐요.\n\n때르미스, 어떤 모양이 편할까?\n때르미스로 불리는 정준산업 요술 때밀이 장갑에는 손가락형과 벙어리형이 있어요. 손가락을 따로 움직이고 싶다면 손가락형, 빨리 끼우고 벗고 싶다면 벙어리형부터 살펴보세요. 세트로 들이기 전에 집에서 쓰는 때수건과 용도가 겹치는지도 확인해 보세요.\n\n욕조 트레이를 들이기 전에\n책이나 물컵을 올려두고 싶다면 먼저 욕조 가장자리의 폭과 트레이가 걸칠 자리를 확인해요. 꺼내고 말리는 일이 번거롭다면 욕조 옆에 가벼운 선반을 두는 편이 손이 더 자주 갈 수 있어요.\n\n다음 목욕에 또 쓸 물건만\n젖은 장갑과 수건을 걸어둘 자리를 미리 정해두면 정리가 쉬워요. 한 번 써보고 사용감, 헹구는 데 드는 수고, 마르는 속도를 짧게 적어두면 다음에 살 물건의 기준이 생겨요.",
    "bath_ids": []
  },
  {
    "id": "first-bath-basket",
    "kind": "diary",
    "topic": "루틴",
    "tags": [
      "목욕바구니"
    ],
    "title": "목욕탕에 처음 가져갈 가벼운 바구니",
    "body": "자주 쓰는 것과 젖은 채로 가져오는 것을 나누면 작은 바구니 하나로도 충분해요.\n\n늘 쓰는 것부터\n평소 쓰는 세안제와 샴푸를 작은 용기에 나눠 담아 보세요. 수건이 필요한지 장소 안내를 먼저 확인하면 짐을 더 줄일 수 있어요.\n\n마른 옷과 젖은 물건은 따로\n얇은 방수 주머니 하나를 준비해 젖은 때수건이나 세면용품을 따로 넣어요. 집에 돌아오면 주머니까지 열어서 말려두면 다음에 챙기기 쉬워요.\n\n다음에 뺄 물건을 적어두기\n목욕을 마친 뒤 끝까지 꺼내지 않은 물건을 한 가지씩 빼 보세요. 두세 번 다녀오면 내 루틴에 맞는 바구니 구성이 남아요.",
    "bath_ids": []
  },
  {
    "id": "ask-home-bath",
    "kind": "qna",
    "topic": "반신욕",
    "tags": [
      "반신욕"
    ],
    "title": "집에서 반신욕할 때 꼭 챙기는 게 있나요?",
    "body": "욕조 옆에 놓는 도구나 정리할 때 편한 물건이 궁금해요. 실제로 써본 물건이 있다면 어떤 점이 편하고 어떤 점이 아쉬웠는지 댓글로 알려주세요.",
    "bath_ids": []
  }
]$magazine_seed$::jsonb)
  as s(id text, kind text, topic text, title text, body text, tags text[], bath_ids text[])
on conflict (id) do nothing;

commit;
