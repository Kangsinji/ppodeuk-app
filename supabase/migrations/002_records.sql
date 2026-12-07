-- Apply only after checking the existing records schema and access policies.
begin;

create table if not exists public.records (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category    text not null check (category in ('bath', 'half', 'home')),  -- 목욕탕 / 반신욕 / 집 목욕
  mood        smallint not null check (mood between 0 and 4),              -- 0 별로 ~ 4 최고 (필수)
  title       text not null default '',
  memo        text,
  bath_name   text,                                                        -- 목욕탕 기록일 때 (3단계에서 bath_id로 연결)
  keywords    text[] not null default '{}',
  items       text[] not null default '{}',                                -- 오늘 쓴 템
  water_temp  smallint,
  minutes     smallint,
  is_public   boolean not null default false,
  photo_path  text,                                                        -- 사진은 3단계에서
  recorded_on date not null default current_date,
  created_at  timestamptz not null default now()
);

create index if not exists records_user_date_idx on public.records (user_id, recorded_on desc);

-- RLS: 내 기록은 나만 읽고 쓰기
alter table public.records enable row level security;

drop policy if exists "내 기록 읽기" on public.records;
create policy "내 기록 읽기" on public.records
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "내 기록 쓰기" on public.records;
create policy "내 기록 쓰기" on public.records
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "내 기록 수정" on public.records;
create policy "내 기록 수정" on public.records
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "내 기록 삭제" on public.records;
create policy "내 기록 삭제" on public.records
  for delete to authenticated using (user_id = auth.uid());

-- 기록 저장과 조회에 필요한 Data API 권한. 접근 가능한 행은 위 RLS 정책이 제한합니다.
grant select, insert on table public.records to authenticated;

alter table public.records add column if not exists bath_id text references public.baths(id) on delete set null;

commit;
