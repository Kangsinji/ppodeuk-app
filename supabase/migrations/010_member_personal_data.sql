begin;

create table public.member_baskets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  items text[],
  checked_items text[]
);

create table public.member_favorite_baths (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  bath_id text references public.baths(id) on delete cascade,
  curated_bath_id text references public.curated_baths(id) on delete cascade,
  check (num_nonnulls(bath_id, curated_bath_id) = 1),
  unique (user_id, bath_id),
  unique (user_id, curated_bath_id)
);

alter table public.member_baskets enable row level security;
alter table public.member_favorite_baths enable row level security;
revoke all on public.member_baskets, public.member_favorite_baths from public, anon, authenticated;
grant select, insert, update on public.member_baskets to authenticated;
grant select, insert, delete on public.member_favorite_baths to authenticated;

create policy member_owns_basket on public.member_baskets for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') = 'false')
  with check (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') = 'false');

create policy member_owns_favorites on public.member_favorite_baths for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') = 'false')
  with check (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') = 'false');

alter table public.records add column if not exists photo_path text;
grant update (photo_path) on public.records to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('record-photos', 'record-photos', false, 5242880, array['image/jpeg']);

create policy member_reads_record_photos on storage.objects for select to authenticated
  using (bucket_id = 'record-photos' and owner_id = (select auth.uid())::text
    and (select auth.jwt()->>'is_anonymous') = 'false');

create policy member_uploads_record_photos on storage.objects for insert to authenticated
  with check (bucket_id = 'record-photos' and owner_id = (select auth.uid())::text
    and (select auth.jwt()->>'is_anonymous') = 'false'
    and exists (select 1 from public.records r
      where r.user_id = (select auth.uid()) and name = r.user_id::text || '/' || r.id::text || '.jpg'));

create policy member_updates_record_photos on storage.objects for update to authenticated
  using (bucket_id = 'record-photos' and owner_id = (select auth.uid())::text
    and (select auth.jwt()->>'is_anonymous') = 'false')
  with check (bucket_id = 'record-photos' and owner_id = (select auth.uid())::text
    and (select auth.jwt()->>'is_anonymous') = 'false'
    and exists (select 1 from public.records r
      where r.user_id = (select auth.uid()) and name = r.user_id::text || '/' || r.id::text || '.jpg'));

create policy member_deletes_record_photos on storage.objects for delete to authenticated
  using (bucket_id = 'record-photos' and owner_id = (select auth.uid())::text
    and (select auth.jwt()->>'is_anonymous') = 'false');

create index visit_verifications_member_history_idx
  on public.visit_verifications (user_id, verified_at desc, id desc)
  where verified_at is not null;

create function public.get_my_verified_visits(p_offset integer, p_limit integer)
returns table (id uuid, source text, place_id text, place_name text, verified_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select v.id,
    case when v.bath_id is not null then 'public' else 'curated' end,
    coalesce(v.bath_id, v.curated_bath_id), coalesce(b.name, c.name), v.verified_at
  from public.visit_verifications v
  left join public.baths b on b.id = v.bath_id
  left join public.curated_baths c on c.id = v.curated_bath_id
  where v.user_id = (select auth.uid()) and v.verified_at is not null
    and (select auth.jwt()->>'is_anonymous') = 'false'
  order by v.verified_at desc, v.id desc
  offset greatest(0, coalesce(p_offset, 0))
  limit greatest(1, least(51, coalesce(p_limit, 20)));
$$;

revoke all on function public.get_my_verified_visits(integer, integer) from public, anon, authenticated;
grant execute on function public.get_my_verified_visits(integer, integer) to authenticated;

commit;
