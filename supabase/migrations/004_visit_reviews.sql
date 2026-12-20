begin;

-- Link editorial entries only after confirming their public facility ID.
create table public.curated_bath_review_links (
  curated_bath_id text primary key references public.curated_baths(id) on delete cascade,
  bath_id text not null references public.baths(id) on delete cascade
);

-- A trusted operator issues a short-lived code at the venue, then the visitor redeems it.
create table public.visit_verifications (
  id uuid primary key default gen_random_uuid(),
  bath_id text not null references public.baths(id),
  qr_token uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null,
  user_id uuid references auth.users(id) on delete cascade,
  verified_at timestamptz,
  unique (id, user_id, bath_id),
  check ((user_id is null) = (verified_at is null))
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  bath_id text not null references public.baths(id),
  visit_verification_id uuid not null unique,
  body text not null check (body ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  is_public boolean not null default true,
  status text not null default 'published' check (status in ('published', 'hidden')),
  foreign key (visit_verification_id, user_id, bath_id)
    references public.visit_verifications(id, user_id, bath_id) on delete cascade
);

create index reviews_public_bath_created_idx on public.reviews (bath_id, created_at desc, id desc)
  where is_public and status = 'published';

alter table public.visit_verifications enable row level security;
alter table public.reviews enable row level security;
alter table public.curated_bath_review_links enable row level security;
revoke all on public.visit_verifications, public.reviews, public.curated_bath_review_links from public, anon, authenticated;
grant select (id, bath_id, body, created_at) on public.reviews to anon, authenticated;
grant select on public.curated_bath_review_links to anon, authenticated;

create policy "Read published public reviews" on public.reviews
  for select to anon, authenticated using (is_public and status = 'published');
create policy "Read curated bath review links" on public.curated_bath_review_links
  for select to anon, authenticated using (true);

create function public.redeem_visit_review_qr(p_bath_id text, p_token uuid)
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
   where bath_id = p_bath_id and qr_token = p_token
     and user_id is null and expires_at > clock_timestamp()
   returning id into visit_id;

  if visit_id is null then
    -- Recover the same proof if the original success response was lost.
    select id into visit_id from public.visit_verifications
     where bath_id = p_bath_id and qr_token = p_token and user_id = caller;
  end if;
  return visit_id;
end;
$$;

create function public.get_visit_review_status(p_bath_id text, p_visit_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case when exists (
      select 1 from public.reviews r where r.visit_verification_id = v.id
    ) then 'published' else 'ready' end
    from public.visit_verifications v
    where v.id = p_visit_id and v.bath_id = p_bath_id
      and v.user_id = auth.uid() and v.verified_at is not null
  ), 'invalid');
$$;

create function public.submit_visit_review(p_bath_id text, p_visit_id uuid, p_body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  review_id uuid;
  review_body text := regexp_replace(p_body, '^[[:space:]]+|[[:space:]]+$', '', 'g');
begin
  if caller is null or not exists (
    select 1 from public.visit_verifications v
    where v.id = p_visit_id and v.bath_id = p_bath_id
      and v.user_id = caller and v.verified_at is not null
  ) then
    raise exception using errcode = '42501', message = 'Valid visit verification required';
  end if;
  if review_body is null or review_body = '' then
    raise exception using errcode = '22023', message = 'Review body required';
  end if;

  insert into public.reviews (user_id, bath_id, visit_verification_id, body)
  values (caller, p_bath_id, p_visit_id, review_body)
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

revoke all on function public.redeem_visit_review_qr(text, uuid),
  public.get_visit_review_status(text, uuid), public.submit_visit_review(text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.redeem_visit_review_qr(text, uuid),
  public.get_visit_review_status(text, uuid), public.submit_visit_review(text, uuid, text)
  to authenticated;

commit;
