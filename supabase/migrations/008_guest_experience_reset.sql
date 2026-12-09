begin;

-- Use the current Auth row, since an old anonymous JWT may outlive account conversion.
create function public.guest_experience_owner()
returns uuid language sql stable security definer set search_path = '' as $$
  select u.id from auth.users u
  where u.id = auth.uid() and u.is_anonymous is true
    and nullif(u.email, '') is null and nullif(u.email_change, '') is null;
$$;

create function public.list_guest_experience_staged_photos()
returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(o.name order by o.name), '{}'::text[])
  from storage.objects o
  join public.visit_verifications v on v.id::text = split_part(o.name, '/', 1)
  where o.bucket_id = 'review-photos'
    and o.name = v.id::text || '/photo.jpg'
    and v.user_id = public.guest_experience_owner()
    and v.verified_at is not null
    and not exists (select 1 from public.reviews r where r.photo_path = o.name);
$$;

-- Delete the file through Storage's API, which also removes the underlying object.
create policy "Guest reset removes own staged review photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'review-photos'
    and public.guest_experience_owner() is not null
    and public.can_edit_review_photo(name));

create function public.clear_guest_experience_data()
returns void language plpgsql security definer set search_path = '' as $$
declare
  guest_id uuid;
begin
  -- Lock against conversion before changing any user data. The caller never supplies an ID.
  select u.id into guest_id from auth.users u
  where u.id = auth.uid() and u.is_anonymous is true
    and nullif(u.email, '') is null and nullif(u.email_change, '') is null
  for update;
  if guest_id is null then
    raise exception using errcode = '42501', message = 'An unlinked anonymous account is required';
  end if;
  if cardinality(public.list_guest_experience_staged_photos()) > 0 then
    raise exception using errcode = '55000', message = 'Remove staged photos before ending the guest experience';
  end if;

  delete from public.records where user_id = guest_id;
  delete from public.review_helpful_votes where user_id = guest_id;
  update auth.users
  set raw_user_meta_data = case
      when exists (select 1 from public.reviews r where r.user_id = guest_id)
        then coalesce(raw_user_meta_data, '{}'::jsonb) - 'ppodeuk_bath_preferences'
      else coalesce(raw_user_meta_data, '{}'::jsonb) - 'ppodeuk_bath_preferences' - 'ppodeuk_profile'
      end,
      updated_at = now()
  where id = guest_id;
  -- Keep this Auth row because real visit proofs and published reviews can reference it.
end;
$$;

revoke all on function public.guest_experience_owner(),
  public.list_guest_experience_staged_photos(), public.clear_guest_experience_data()
  from public, anon, authenticated;
grant execute on function public.guest_experience_owner(),
  public.list_guest_experience_staged_photos(), public.clear_guest_experience_data() to authenticated;

commit;
