-- Run in Supabase SQL Editor before or after migration 021. Read-only.
with guest_posts as (
  select p.id, p.photo_paths
  from public.magazine_posts p
  left join auth.users u on u.id = p.author_id
  where not p.editorial
    and (u.is_anonymous is true or to_jsonb(p)->>'legacy_guest' = 'true')
), guest_comments as (
  select c.id from public.magazine_comments c
  left join auth.users u on u.id = c.user_id
  where u.is_anonymous is true or to_jsonb(c)->>'legacy_guest' = 'true'
), guest_reactions as (
  select r.kind from public.magazine_reactions r
  left join auth.users u on u.id = r.user_id
  where u.is_anonymous is true or to_jsonb(r)->>'legacy_guest' = 'true'
), guest_photo_objects as (
  select o.name from storage.objects o
  where o.bucket_id = 'magazine-photos'
    and (exists (select 1 from auth.users u
      where u.is_anonymous and u.id::text = split_part(o.name, '/', 1))
      or exists (select 1 from guest_posts p where o.name = any(p.photo_paths)))
)
select (select count(*) from guest_posts) as guest_posts,
       (select count(*) from guest_comments) as guest_comments,
       (select count(*) from guest_reactions where kind = 'like') as guest_likes,
       (select count(*) from guest_reactions where kind = 'scrap') as guest_scraps,
       (select count(*) from guest_photo_objects) as guest_photo_objects;

select schemaname, tablename, policyname, permissive, cmd
from pg_policies
where policyname like 'magazine_member_%' or policyname in
  ('magazine_public_post', 'magazine_public_comment', 'magazine_public_reaction')
order by schemaname, tablename, policyname;

select p.oid::regprocedure as function_name,
       strpos(pg_get_functiondef(p.oid), 'legacy_guest') > 0 as checks_legacy_guest
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('get_magazine_activity', 'get_magazine_comments', 'magazine_owns_post')
order by p.proname;
