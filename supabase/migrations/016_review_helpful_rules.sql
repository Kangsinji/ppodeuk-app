begin;

-- Keep existing votes and table ACLs. Public totals exclude legacy guest and self votes.
create or replace function public.get_place_review_feed(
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
      coalesce(r.user_id = auth.uid(), false) as is_own,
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
      from public.review_helpful_votes v
      join auth.users voter on voter.id = v.user_id and not voter.is_anonymous and voter.id <> r.user_id
      where v.review_id = r.id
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

create or replace function public.set_review_helpful(p_review_id uuid, p_selected boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid();
begin
  if caller is null or p_selected is null or not exists (
    select 1 from auth.users u where u.id = caller and not u.is_anonymous
  ) then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;
  perform 1 from public.reviews r
    where r.id = p_review_id and r.is_public and r.status = 'published'
      and r.user_id <> caller for update;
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
          from public.review_helpful_votes v
          join auth.users voter on voter.id = v.user_id and not voter.is_anonymous
          join public.reviews r on r.id = v.review_id and r.user_id <> voter.id
          where v.review_id = p_review_id);
end;
$$;

commit;
