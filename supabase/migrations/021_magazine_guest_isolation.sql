begin;

-- Preserve historical rows while keeping guest contributions out of public reads.
alter table public.magazine_posts add column legacy_guest boolean not null default false;
alter table public.magazine_comments add column legacy_guest boolean not null default false;
alter table public.magazine_reactions add column legacy_guest boolean not null default false;

update public.magazine_posts p set legacy_guest = true
from auth.users u where u.id = p.author_id and u.is_anonymous and not p.editorial;
update public.magazine_comments c set legacy_guest = true
from auth.users u where u.id = c.user_id and u.is_anonymous;
update public.magazine_reactions r set legacy_guest = true
from auth.users u where u.id = r.user_id and u.is_anonymous;

-- The reactions table originally granted SELECT at table level.
revoke select on public.magazine_reactions from authenticated;
grant select (post_id, user_id, kind, created_at) on public.magazine_reactions to authenticated;

create function public.magazine_is_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u
    where u.id = auth.uid() and u.is_anonymous is false);
$$;
revoke all on function public.magazine_is_member() from public, anon, authenticated;
grant execute on function public.magazine_is_member() to authenticated;

create policy magazine_public_post on public.magazine_posts
as restrictive for select using (not legacy_guest);
create policy magazine_public_comment on public.magazine_comments
as restrictive for select using (not legacy_guest and exists
  (select 1 from public.magazine_posts p where p.id = post_id));
create policy magazine_public_reaction on public.magazine_reactions
as restrictive for select using (not legacy_guest and exists
  (select 1 from public.magazine_posts p where p.id = post_id));

create policy magazine_member_post_insert on public.magazine_posts
as restrictive for insert to authenticated with check ((select public.magazine_is_member()));
create policy magazine_member_post_update on public.magazine_posts
as restrictive for update to authenticated
using ((select public.magazine_is_member()) and not legacy_guest)
with check ((select public.magazine_is_member()) and not legacy_guest);
create policy magazine_member_post_delete on public.magazine_posts
as restrictive for delete to authenticated using ((select public.magazine_is_member()) and not legacy_guest);

create policy magazine_member_comment_insert on public.magazine_comments
as restrictive for insert to authenticated with check ((select public.magazine_is_member()));
create policy magazine_member_comment_update on public.magazine_comments
as restrictive for update to authenticated
using ((select public.magazine_is_member()) and not legacy_guest)
with check ((select public.magazine_is_member()) and not legacy_guest);
create policy magazine_member_comment_delete on public.magazine_comments
as restrictive for delete to authenticated using ((select public.magazine_is_member()) and not legacy_guest);

create policy magazine_member_reaction_insert on public.magazine_reactions
as restrictive for insert to authenticated with check ((select public.magazine_is_member()) and exists
  (select 1 from public.magazine_posts p where p.id = post_id));
create policy magazine_member_reaction_delete on public.magazine_reactions
as restrictive for delete to authenticated using ((select public.magazine_is_member()) and not legacy_guest);

create policy magazine_member_photo_insert on storage.objects
as restrictive for insert to authenticated
with check (bucket_id <> 'magazine-photos' or (select public.magazine_is_member()));
create policy magazine_member_photo_update on storage.objects
as restrictive for update to authenticated
using (bucket_id <> 'magazine-photos' or (select public.magazine_is_member()))
with check (bucket_id <> 'magazine-photos' or (select public.magazine_is_member()));
create policy magazine_member_photo_delete on storage.objects
as restrictive for delete to authenticated
using (bucket_id <> 'magazine-photos' or (select public.magazine_is_member()));

-- SECURITY DEFINER functions need explicit visibility checks independent of RLS.
create or replace function public.get_magazine_activity(p_ids text[])
returns table (post_id text, likes integer, comments integer, liked boolean, scrapped boolean)
language sql stable security definer set search_path = '' as $$
  select p.id,
    (select count(*)::integer from public.magazine_reactions r
      where r.post_id = p.id and r.kind = 'like' and not r.legacy_guest),
    (select count(*)::integer from public.magazine_comments c
      where c.post_id = p.id and not c.legacy_guest),
    exists (select 1 from public.magazine_reactions r
      where r.post_id = p.id and r.kind = 'like' and r.user_id = auth.uid() and not r.legacy_guest),
    exists (select 1 from public.magazine_reactions r
      where r.post_id = p.id and r.kind = 'scrap' and r.user_id = auth.uid() and not r.legacy_guest)
  from public.magazine_posts p
  where not p.legacy_guest and p.id in (select unnest(p_ids[1:60]));
$$;

create or replace function public.magazine_owns_post(p_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.magazine_is_member() and exists (select 1 from public.magazine_posts
    where id = p_id and author_id = auth.uid() and not editorial and not legacy_guest);
$$;

create or replace function public.get_magazine_comments(p_post_id text, p_limit integer)
returns table(id uuid, author_name text, body text, created_at timestamptz, is_own boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.author_name, c.body, c.created_at, coalesce(c.user_id = auth.uid(), false)
  from public.magazine_comments c join public.magazine_posts p on p.id = c.post_id
  where c.post_id = p_post_id and not c.legacy_guest and not p.legacy_guest
  order by c.created_at desc, c.id desc
  limit least(500, greatest(1, coalesce(p_limit, 20)));
$$;

commit;
