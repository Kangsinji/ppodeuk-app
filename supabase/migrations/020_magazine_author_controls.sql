begin;

-- Use the authenticated user's profile and keep their account ID out of public feeds.
create function public.magazine_display_name(p_user_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case when u.is_anonymous then
      (array['냉탕','거품','반신욕','온탕','노천탕','보글보글','수건','소금방'])[1 + get_byte(decode(md5(u.id::text), 'hex'), 0) % 8]
      || (array['요정','탐험가','단골','수집가','친구','여행자','고수','덕후'])[1 + get_byte(decode(md5(u.id::text), 'hex'), 1) % 8]
    when n.nickname is null or n.nickname = '' or n.nickname ~ '@|[0-9a-fA-F]{8}-[0-9a-fA-F]{4}'
      or length(regexp_replace(n.nickname, '[^0-9]', '', 'g')) >= 7 then '목욕러'
    else left(n.nickname, 40)
    end
  from auth.users u
  cross join lateral (select btrim(regexp_replace(
    case when jsonb_typeof(u.raw_user_meta_data #> '{ppodeuk_profile,nickname}') = 'string'
      then u.raw_user_meta_data #>> '{ppodeuk_profile,nickname}' end, '[[:cntrl:]]', '', 'g')) as nickname) n
  where u.id = p_user_id;
$$;
revoke all on function public.magazine_display_name(uuid) from public, anon, authenticated;

create function public.set_magazine_author_name()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'magazine_posts' then
    if new.author_id is not null then
      new.author_name := coalesce(public.magazine_display_name(new.author_id), '목욕러');
    end if;
  else
    new.author_name := coalesce(public.magazine_display_name(new.user_id), '목욕러');
  end if;
  return new;
end;
$$;
revoke all on function public.set_magazine_author_name() from public, anon, authenticated;
create trigger magazine_post_author before insert on public.magazine_posts
for each row execute function public.set_magazine_author_name();
create trigger magazine_comment_author before insert on public.magazine_comments
for each row execute function public.set_magazine_author_name();

update public.magazine_posts p set author_name = public.magazine_display_name(p.author_id)
from auth.users u where u.id = p.author_id and u.is_anonymous and not p.editorial;
update public.magazine_comments c set author_name = public.magazine_display_name(c.user_id)
from auth.users u where u.id = c.user_id and u.is_anonymous;

create function public.magazine_owns_post(p_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.magazine_posts
    where id = p_id and author_id = auth.uid() and not editorial);
$$;

create function public.get_magazine_comments(p_post_id text, p_limit integer)
returns table(id uuid, author_name text, body text, created_at timestamptz, is_own boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.author_name, c.body, c.created_at, coalesce(c.user_id = auth.uid(), false)
  from public.magazine_comments c where c.post_id = p_post_id
  order by c.created_at desc, c.id desc
  limit least(500, greatest(1, coalesce(p_limit, 20)));
$$;

revoke all on function public.magazine_owns_post(text), public.get_magazine_comments(text, integer) from public, anon, authenticated;
grant execute on function public.magazine_owns_post(text), public.get_magazine_comments(text, integer) to anon, authenticated;

grant update (kind, topic, title, body, tags, bath_ids, photo_paths, self_paid,
  sponsored, comments_enabled, likes_enabled), delete on public.magazine_posts to authenticated;
grant update (body), delete on public.magazine_comments to authenticated;

create policy magazine_edit_post on public.magazine_posts for update to authenticated
using (author_id = (select auth.uid()) and not editorial)
with check (author_id = (select auth.uid()) and not editorial
  and not exists (select 1 from unnest(photo_paths) as p(path)
    where p.path is null or split_part(p.path, '/', 1) <> (select auth.uid())::text)
  and not exists (select 1 from unnest(bath_ids) as b(id)
    where not exists (select 1 from public.curated_baths c where c.id = b.id)));
create policy magazine_delete_post on public.magazine_posts for delete to authenticated
using (author_id = (select auth.uid()) and not editorial);
create policy magazine_edit_comment on public.magazine_comments for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy magazine_delete_comment on public.magazine_comments for delete to authenticated
using (user_id = (select auth.uid()));

commit;
