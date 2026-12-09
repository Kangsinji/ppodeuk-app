begin;

alter table public.reviews add column visit_date date, add column experience jsonb;
update public.reviews r
set visit_date = (v.verified_at at time zone 'Asia/Seoul')::date
from public.visit_verifications v where v.id = r.visit_verification_id;

create function public.get_verified_review_visit_date(p_source text, p_place_id text, p_visit_id uuid)
returns date language sql stable security definer set search_path = '' as $$
  select (v.verified_at at time zone 'Asia/Seoul')::date
  from public.visit_verifications v
  where v.id = p_visit_id and v.user_id = auth.uid()
    and ((p_source = 'public' and v.bath_id = p_place_id)
      or (p_source = 'curated' and v.curated_bath_id = p_place_id));
$$;

create function public.submit_visit_review_experience(
  p_source text, p_place_id text, p_visit_id uuid, p_summary text, p_experience jsonb, p_photo_path text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_date date := public.get_verified_review_visit_date(p_source, p_place_id, p_visit_id);
  v_summary text := regexp_replace(p_summary, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  v_id uuid;
begin
  if v_date is null then
    raise exception using errcode = '42501', message = 'Valid visit verification required';
  end if;
  if v_summary is null or char_length(v_summary) not between 1 and 60
    or v_summary ~ '[[:cntrl:]]' then
    raise exception using errcode = '22023', message = 'Review summary must be a single line of 1 to 60 characters';
  end if;
  if jsonb_typeof(p_experience) is distinct from 'object'
    or exists (select 1 from jsonb_object_keys(p_experience) as k(name)
      where k.name not in ('details','moods','purposes','crowd','cleanliness','facilities','tips','revisit'))
    or jsonb_typeof(p_experience -> 'moods') is distinct from 'array'
    or jsonb_typeof(p_experience -> 'purposes') is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Invalid review experience';
  end if;
  if not (p_experience -> 'moods' <@ '["레트로","정겨움","조용함","활기참","깔끔함","따뜻함","감각적"]'::jsonb)
    or not (p_experience -> 'purposes' <@ '["혼자 휴식","친구와","연인과","가족과","여행 중","운동 후","피로 풀기"]'::jsonb)
    or coalesce(p_experience ->> 'crowd', '') not in ('','한산했어요','보통이었어요','붐볐어요')
    or coalesce(p_experience ->> 'cleanliness', '') not in ('','깨끗했어요','보통이었어요','아쉬웠어요')
    or coalesce(p_experience ->> 'revisit', '') not in ('','또 갈래요','고민돼요','다시 가진 않을 것 같아요')
    or exists (select 1 from jsonb_each(p_experience) e
      where e.key in ('details','facilities','tips') and jsonb_typeof(e.value) <> 'string') then
    raise exception using errcode = '22023', message = 'Invalid review choices';
  end if;

  v_id := public.submit_place_review_details(p_source, p_place_id, p_visit_id, v_summary, '{}'::text[], p_photo_path);
  update public.reviews set visit_date = v_date, experience = p_experience where id = v_id;
  return v_id;
end;
$$;

create function public.get_place_review_experience_feed(
  p_bath_id text, p_curated_id text, p_sort text, p_offset integer, p_limit integer
) returns jsonb language sql stable security definer set search_path = '' as $$
  with feed as (
    select public.get_place_review_feed(p_bath_id, p_curated_id, p_sort, p_offset, p_limit) as payload
  )
  select jsonb_set(payload, '{reviews}', coalesce((
    select jsonb_agg(x.item || jsonb_build_object('experience', r.experience, 'visit_date', r.visit_date) order by x.position)
    from jsonb_array_elements(payload -> 'reviews') with ordinality as x(item, position)
    join public.reviews r on r.id = (x.item ->> 'id')::uuid
  ), '[]'::jsonb))
  from feed;
$$;

revoke all on function public.get_verified_review_visit_date(text,text,uuid),
  public.submit_visit_review_experience(text,text,uuid,text,jsonb,text),
  public.get_place_review_experience_feed(text,text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.get_verified_review_visit_date(text,text,uuid),
  public.submit_visit_review_experience(text,text,uuid,text,jsonb,text) to authenticated;
grant execute on function public.get_place_review_experience_feed(text,text,text,integer,integer) to anon, authenticated;

commit;
