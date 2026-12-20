begin;

-- Keep the public facility IDs and allow curated-only facilities to issue their own QR codes.
alter table public.visit_verifications
  alter column bath_id drop not null,
  add column curated_bath_id text references public.curated_baths(id),
  add constraint visit_verifications_one_place check (num_nonnulls(bath_id, curated_bath_id) = 1),
  add constraint visit_verifications_curated_identity unique (id, user_id, curated_bath_id);

alter table public.reviews
  alter column bath_id drop not null,
  add column curated_bath_id text references public.curated_baths(id),
  add column place_key text generated always as
    (coalesce('public:' || bath_id, 'curated:' || curated_bath_id)) stored,
  add constraint reviews_one_place check (num_nonnulls(bath_id, curated_bath_id) = 1),
  add constraint reviews_curated_verification
    foreign key (visit_verification_id, user_id, curated_bath_id)
    references public.visit_verifications(id, user_id, curated_bath_id) on delete cascade;

grant select (place_key) on public.reviews to anon, authenticated;

create index reviews_public_place_created_idx on public.reviews (place_key, created_at desc, id desc)
  where is_public and status = 'published';

create index curated_bath_review_links_bath_idx on public.curated_bath_review_links (bath_id);

create function public.redeem_curated_visit_review_qr(p_curated_bath_id text, p_token uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  visit_id uuid;
begin
  if caller is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  update public.visit_verifications
     set user_id = caller, verified_at = clock_timestamp()
   where curated_bath_id = p_curated_bath_id and qr_token = p_token
     and user_id is null and expires_at > clock_timestamp()
   returning id into visit_id;

  if visit_id is null then
    -- Recover the same proof if the original success response was lost.
    select id into visit_id from public.visit_verifications
     where curated_bath_id = p_curated_bath_id and qr_token = p_token and user_id = caller;
  end if;
  return visit_id;
end;
$$;

create function public.get_curated_visit_review_status(p_curated_bath_id text, p_visit_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case when exists (
      select 1 from public.reviews r where r.visit_verification_id = v.id
    ) then 'published' else 'ready' end
    from public.visit_verifications v
    where v.id = p_visit_id and v.curated_bath_id = p_curated_bath_id
      and v.user_id = auth.uid() and v.verified_at is not null
  ), 'invalid');
$$;

create function public.submit_curated_visit_review(p_curated_bath_id text, p_visit_id uuid, p_body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  review_id uuid;
  review_body text := regexp_replace(p_body, '^[[:space:]]+|[[:space:]]+$', '', 'g');
begin
  if caller is null or not exists (
    select 1 from public.visit_verifications v
    where v.id = p_visit_id and v.curated_bath_id = p_curated_bath_id
      and v.user_id = caller and v.verified_at is not null
  ) then
    raise exception using errcode = '42501', message = 'Valid visit verification required';
  end if;
  if review_body is null or review_body = '' then
    raise exception using errcode = '22023', message = 'Review body required';
  end if;

  insert into public.reviews (user_id, curated_bath_id, visit_verification_id, body)
  values (caller, p_curated_bath_id, p_visit_id, review_body)
  on conflict (visit_verification_id) do nothing
  returning id into review_id;

  if review_id is null then
    select id into review_id from public.reviews
     where visit_verification_id = p_visit_id and body = review_body;
    if review_id is null then
      raise exception using errcode = '23505', message = 'A review already exists for this visit';
    end if;
  end if;
  return review_id;
end;
$$;

revoke all on function public.redeem_curated_visit_review_qr(text, uuid),
  public.get_curated_visit_review_status(text, uuid), public.submit_curated_visit_review(text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.redeem_curated_visit_review_qr(text, uuid),
  public.get_curated_visit_review_status(text, uuid), public.submit_curated_visit_review(text, uuid, text)
  to authenticated;

-- Use from SQL Editor or a trusted venue backend. The mobile app cannot issue codes.
create function public.issue_place_visit_review_qr(p_source text, p_place_id text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  public_id text;
  curated_id text;
  token uuid;
begin
  if p_source = 'public' then
    select id into public_id from public.baths where id = p_place_id;
  elsif p_source = 'curated' then
    select id into curated_id from public.curated_baths where id = p_place_id;
    select bath_id into public_id from public.curated_bath_review_links where curated_bath_id = curated_id;
    if public_id is not null then
      curated_id := null;
    end if;
  end if;

  if public_id is null and curated_id is null then
    raise exception using errcode = '22023', message = 'Review place not found';
  end if;

  insert into public.visit_verifications (bath_id, curated_bath_id, expires_at)
  values (public_id, curated_id, clock_timestamp() + interval '5 minutes')
  returning qr_token into token;
  return 'ppodeuk:visit-review:' || token::text;
end;
$$;

revoke all on function public.issue_place_visit_review_qr(text, text) from public, anon, authenticated;
grant execute on function public.issue_place_visit_review_qr(text, text) to service_role;

commit;
