begin;

alter table public.reviews
  add column tags text[] not null default '{}',
  add column photo_path text;

create table public.review_helpful_votes (
  review_id uuid not null references public.reviews(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (review_id, user_id)
);
create index review_helpful_votes_user_idx on public.review_helpful_votes (user_id);
alter table public.review_helpful_votes enable row level security;
revoke all on public.review_helpful_votes from public, anon, authenticated;

create function public.get_place_review_feed(
  p_bath_id text, p_curated_id text, p_sort text, p_offset integer, p_limit integer
) returns jsonb language sql stable security definer set search_path = '' as $$
  with public_place as (
    select coalesce(p_bath_id, (
      select l.bath_id from public.curated_bath_review_links l where l.curated_bath_id = p_curated_id
    )) as bath_id
  ), place_keys as (
    select 'public:' || bath_id as key from public_place where bath_id is not null
    union
    select 'curated:' || p_curated_id
    where p_curated_id is not null and (p_bath_id is null or exists (
      select 1 from public.curated_bath_review_links l
      where l.bath_id = p_bath_id and l.curated_bath_id = p_curated_id
    ))
    union
    select 'curated:' || l.curated_bath_id from public.curated_bath_review_links l
    join public_place p on p.bath_id = l.bath_id
  ), visible as materialized (
    select r.id, r.user_id, r.visit_verification_id, r.body, r.created_at, r.tags, o.name as photo_path
    from public.reviews r
    join place_keys p on p.key = r.place_key
    left join storage.objects o on o.bucket_id = 'review-photos' and o.name = r.photo_path
    where r.is_public and r.status = 'published'
  ), filtered as materialized (
    select * from visible where p_sort is distinct from 'photos' or photo_path is not null
  ), ranked as (
    select r.id, r.body, r.created_at, r.tags, r.photo_path,
      exists (select 1 from public.visit_verifications v
        where v.id = r.visit_verification_id and v.verified_at is not null) as verified,
      coalesce(nullif(btrim(regexp_replace(
        case when jsonb_typeof(u.raw_user_meta_data #> '{ppodeuk_profile,nickname}') = 'string'
          then u.raw_user_meta_data #>> '{ppodeuk_profile,nickname}' end,
        '[[:cntrl:]]', '', 'g')), ''), '방문자') as nickname,
      votes.total as helpful_count, votes.selected as helpful_selected
    from filtered r
    join auth.users u on u.id = r.user_id
    cross join lateral (
      select count(*) as total, coalesce(bool_or(v.user_id = auth.uid()), false) as selected
      from public.review_helpful_votes v where v.review_id = r.id
    ) votes
    order by case when p_sort = 'helpful' then votes.total else 0 end desc, r.created_at desc, r.id desc
    offset greatest(0, coalesce(p_offset, 0))
    limit greatest(1, least(50, coalesce(p_limit, 10)))
  )
  select jsonb_build_object(
    'count', (select count(*) from visible),
    'filtered_count', (select count(*) from filtered),
    'reviews', coalesce((
      select jsonb_agg(
        to_jsonb(r) || jsonb_build_object('nickname', case
          when r.nickname ~ '@|[0-9a-fA-F]{8}-[0-9a-fA-F]{4}'
            or length(regexp_replace(r.nickname, '[^0-9]', '', 'g')) >= 7 then '방문자'
          else left(r.nickname, 40) end)
        order by case when p_sort = 'helpful' then r.helpful_count else 0 end desc, r.created_at desc, r.id desc
      ) from ranked r
    ), '[]'::jsonb)
  );
$$;

create function public.set_review_helpful(p_review_id uuid, p_selected boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid();
begin
  if caller is null or p_selected is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;
  perform 1 from public.reviews r
    where r.id = p_review_id and r.is_public and r.status = 'published' for update;
  if not found then
    raise exception using errcode = '42501', message = 'Review unavailable';
  end if;
  if p_selected then
    insert into public.review_helpful_votes (review_id, user_id)
    values (p_review_id, caller) on conflict do nothing;
  else
    delete from public.review_helpful_votes where review_id = p_review_id and user_id = caller;
  end if;
  return (select jsonb_build_object('helpful_count', count(*), 'helpful_selected', p_selected)
          from public.review_helpful_votes where review_id = p_review_id);
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 5242880, array['image/jpeg']);

-- The object key starts with the visit ID so media authorization uses the same proof.
create function public.can_access_review_photo(p_name text, p_upload boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select case when p_upload then
    p_name ~ '^[0-9a-f-]{36}/photo\.jpg$' and exists (
      select 1 from public.visit_verifications v
      where v.id::text = split_part(p_name, '/', 1)
        and v.user_id = auth.uid() and v.verified_at is not null
    )
  else exists (
    select 1 from public.reviews r
    where r.photo_path = p_name and r.is_public and r.status = 'published'
  ) end;
$$;

create function public.can_edit_review_photo(p_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.can_access_review_photo(p_name, true) and not exists (
    select 1 from public.reviews r where r.photo_path = p_name
  );
$$;

create policy "Upload photos for own verified visits" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'review-photos' and public.can_edit_review_photo(name)
  );
create policy "Read published review photos" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'review-photos' and public.can_access_review_photo(name, false)
  );
create policy "Read own staged review photo" on storage.objects
  for select to authenticated using (bucket_id = 'review-photos' and public.can_edit_review_photo(name));
create policy "Replace own staged review photo" on storage.objects
  for update to authenticated using (bucket_id = 'review-photos' and public.can_edit_review_photo(name))
  with check (bucket_id = 'review-photos' and public.can_edit_review_photo(name));
create index reviews_photo_idx on public.reviews (photo_path) where photo_path is not null;

create function public.submit_place_review_details(
  p_source text, p_place_id text, p_visit_id uuid, p_body text, p_tags text[], p_photo_path text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare review_id uuid;
begin
  if p_tags is null or not (p_tags <@ array['깨끗해요','탕이 좋아요','조용해요','시설이 좋아요','친절해요','또 가고 싶어요'])
    or array_position(p_tags, null) is not null then
    raise exception using errcode = '22023', message = 'Invalid review tags';
  end if;
  if p_photo_path is not null and (
    split_part(p_photo_path, '/', 1) <> p_visit_id::text
    or not public.can_access_review_photo(p_photo_path, true)
    or not exists (select 1 from storage.objects o where o.bucket_id = 'review-photos' and o.name = p_photo_path)
  ) then
    raise exception using errcode = '22023', message = 'Invalid review photo';
  end if;
  if p_source = 'public' then
    review_id := public.submit_visit_review(p_place_id, p_visit_id, p_body);
  elsif p_source = 'curated' then
    review_id := public.submit_curated_visit_review(p_place_id, p_visit_id, p_body);
  else
    raise exception using errcode = '22023', message = 'Invalid place source';
  end if;
  update public.reviews set tags = p_tags, photo_path = p_photo_path where id = review_id;
  return review_id;
end;
$$;

revoke all on function public.get_place_review_feed(text,text,text,integer,integer),
  public.set_review_helpful(uuid,boolean), public.can_access_review_photo(text,boolean),
  public.can_edit_review_photo(text),
  public.submit_place_review_details(text,text,uuid,text,text[],text) from public, anon, authenticated;
grant execute on function public.get_place_review_feed(text,text,text,integer,integer),
  public.can_access_review_photo(text,boolean) to anon, authenticated;
grant execute on function public.set_review_helpful(uuid,boolean),
  public.can_edit_review_photo(text), public.submit_place_review_details(text,text,uuid,text,text[],text) to authenticated;

commit;
