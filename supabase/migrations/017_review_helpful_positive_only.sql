begin;

-- Filter helpful reviews before pagination while keeping the unfiltered count.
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
  ), scored as (
    select r.*, votes.total as helpful_count, votes.selected as helpful_selected
    from visible r
    cross join lateral (
      select count(*) as total, coalesce(bool_or(v.user_id = auth.uid()), false) as selected
      from public.review_helpful_votes v
      join auth.users voter on voter.id = v.user_id and not voter.is_anonymous and voter.id <> r.user_id
      where v.review_id = r.id
    ) votes
    where p_sort is distinct from 'photos' or r.photo_path is not null
  ), filtered as materialized (
    select * from scored where p_sort is distinct from 'helpful' or helpful_count > 0
  ), ranked as (
    select r.id, r.body, r.created_at, r.tags, r.photo_path,
      coalesce(r.user_id = auth.uid(), false) as is_own,
      exists (select 1 from public.visit_verifications v
        where v.id = r.visit_verification_id and v.verified_at is not null) as verified,
      coalesce(nullif(btrim(regexp_replace(
        case when jsonb_typeof(u.raw_user_meta_data #> '{ppodeuk_profile,nickname}') = 'string'
          then u.raw_user_meta_data #>> '{ppodeuk_profile,nickname}' end,
        '[[:cntrl:]]', '', 'g')), ''), '방문자') as nickname,
      r.helpful_count, r.helpful_selected
    from filtered r
    join auth.users u on u.id = r.user_id
    order by case when p_sort = 'helpful' then r.helpful_count else 0 end desc, r.created_at desc, r.id desc
    offset greatest(0, coalesce(p_offset, 0))
    limit greatest(1, least(50, coalesce(p_limit, 10)))
  )
  select jsonb_build_object(
    'helpful_positive_only', true,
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

commit;
