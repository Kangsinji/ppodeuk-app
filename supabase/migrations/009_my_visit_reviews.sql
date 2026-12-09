begin;

create index reviews_author_created_idx on public.reviews (user_id, created_at desc, id desc);

create function public.get_my_visit_reviews(p_offset integer, p_limit integer)
returns jsonb language sql stable security definer set search_path = '' as $$
  with own_reviews as (
    select r.id, r.body, r.created_at, r.visit_date,
      case when r.bath_id is not null then 'public' else 'curated' end as source,
      coalesce(r.bath_id, r.curated_bath_id) as place_id,
      coalesce(b.name, c.name) as place_name,
      r.is_public and r.status = 'published' as published
    from public.reviews r
    left join public.baths b on b.id = r.bath_id
    left join public.curated_baths c on c.id = r.curated_bath_id
    where r.user_id = auth.uid()
    order by r.created_at desc, r.id desc
    offset greatest(0, coalesce(p_offset, 0))
    limit greatest(1, least(50, coalesce(p_limit, 10)))
  )
  select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc, r.id desc), '[]'::jsonb)
  from own_reviews r;
$$;

revoke all on function public.get_my_visit_reviews(integer, integer) from public, anon, authenticated;
grant execute on function public.get_my_visit_reviews(integer, integer) to authenticated;

commit;
