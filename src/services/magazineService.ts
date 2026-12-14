import { prepareReviewPhoto } from '@/lib/reviewPhoto';
import { ensureUser, supabase } from '@/lib/supabase';
import { currentAccount } from '@/lib/account';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { trackExperienceWrite } from '@/lib/experienceWrites';
import { changeGuestMagazine, guestMagazineScope, readGuestMagazine, saveGuestMagazinePhotos, type GuestMagazine } from '@/lib/guestMagazine';
import type { MagazineActivity, MagazineComment, MagazineDetail, MagazineDraft, MagazineEntry, MagazinePost } from '@/features/magazine/community';
import { magazineAsset } from '@/features/magazine/extras';

const baseFields = 'id,author_name,editorial,kind,topic,title,body,tags,bath_ids,photo_paths,self_paid,sponsored,comments_enabled,likes_enabled,created_at';
// 바구니 자랑 글 정보(basket 칸)는 023 마이그레이션 뒤에 생겨요.
// 칸이 아직 없는 DB에서는 예전 칸만 읽어서 매거진이 그대로 동작하게 해요.
let hasBasketColumn = true;
const postFields = () => hasBasketColumn ? baseFields + ',basket' : baseFields;
type QueryResult = { data: unknown; error: { code?: string; message: string } | null };

async function selectPosts(run: (fields: string) => PromiseLike<QueryResult>) {
  let result = await run(postFields());
  if (result.error && hasBasketColumn && (result.error.code === '42703' || result.error.message.includes('basket'))) {
    hasBasketColumn = false;
    result = await run(postFields());
  }
  if (result.error) throw result.error;
  return result.data;
}

/** 저장할 글 내용. 바구니 자랑 글이 아니면 basket 칸을 보내지 않아요(바구니 글에서 바뀐 경우만 비워요). */
function postRow(draft: MagazineDraft, wasBasket = false) {
  const { basket, ...rest } = draft;
  if (draft.kind === 'basket') return { ...rest, basket: basket ?? { items: [], pins: [], qna: [] } };
  return wasBasket ? { ...rest, basket: null } : rest;
}
const photoBucket = 'magazine-photos';
type Reaction = 'like' | 'scrap';

async function magazineSession() {
  const client = supabase;
  const exhibition = exhibitionMode;
  const account = await currentAccount(client);
  const scope = account?.is_anonymous ? guestMagazineScope(account.id, exhibition) : undefined;
  return { client, scope };
}

function magazineWrite<T>(write: (client: typeof supabase, scope: string | undefined, userId: string) => Promise<T>) {
  return trackExperienceWrite(async () => {
    const client = supabase;
    const exhibition = exhibitionMode;
    const userId = await ensureUser(client);
    const account = await currentAccount(client);
    if (client !== supabase || account?.id !== userId) throw new Error('로그인 상태가 변경됐어요.');
    const scope = account.is_anonymous ? guestMagazineScope(userId, exhibition) : undefined;
    return write(client, scope, userId);
  });
}

const newest = <T extends { created_at: string }>(a: T, b: T) => b.created_at.localeCompare(a.created_at);

function guestActivity(post: MagazinePost, state: GuestMagazine, publicActivity?: MagazineActivity): MagazineEntry {
  const liked = state.likes.includes(post.id);
  return {
    ...post, post_id: post.id, liked, scrapped: state.scraps.includes(post.id),
    likes: (publicActivity?.likes ?? 0) + Number(liked),
    comments: (publicActivity?.comments ?? 0) + state.comments.filter((comment) => comment.postId === post.id).length,
  };
}

async function addActivity(posts: MagazinePost[], client = supabase): Promise<MagazineEntry[]> {
  if (!posts.length) return [];
  const { data, error } = await client.rpc('get_magazine_activity', { p_ids: posts.map(({ id }) => id) });
  if (error) throw error;
  const byId = new Map((data as MagazineActivity[]).map((item) => [item.post_id, item]));
  return posts.map((post) => ({
    ...post, post_id: post.id, liked: false, scrapped: false, likes: 0, comments: 0,
    ...byId.get(post.id),
  }));
}

export async function loadMagazineFeed() {
  const { client, scope } = await magazineSession();
  const data = await selectPosts((fields) => client.from('magazine_posts').select(fields)
    .order('created_at', { ascending: false }).order('id').limit(60));
  const entries = await addActivity(data as MagazinePost[], client);
  if (!scope) return entries;
  const state = await readGuestMagazine(scope);
  return [...state.posts.map((post) => guestActivity(post, state)),
    ...entries.map((post) => guestActivity(post, state, post))].sort(newest).slice(0, 60);
}

export async function loadMagazinePost(id: string): Promise<MagazineDetail | null> {
  const { client, scope } = await magazineSession();
  return loadPost(id, client, scope);
}

async function loadPost(id: string, client: typeof supabase, scope: string | undefined): Promise<MagazineDetail | null> {
  const state = scope ? await readGuestMagazine(scope) : undefined;
  const local = state?.posts.find((post) => post.id === id);
  if (local && state) return { ...guestActivity(local, state), is_own: true };
  const data = await selectPosts((fields) => client.from('magazine_posts').select(fields).eq('id', id).maybeSingle());
  if (!data) return null;
  const [[entry], owner] = await Promise.all([
    addActivity([data as MagazinePost], client),
    client.rpc('magazine_owns_post', { p_id: id }),
  ]);
  if (owner.error) throw owner.error;
  return { ...(state ? guestActivity(entry, state, entry) : entry), is_own: !scope && owner.data === true };
}

export async function loadMagazineScraps() {
  const { client, scope } = await magazineSession();
  if (scope) {
    const state = await readGuestMagazine(scope);
    const ids = state.scraps.slice(0, 60);
    const own = new Map(state.posts.map((post) => [post.id, guestActivity(post, state)]));
    const publicIds = ids.filter((id) => !own.has(id));
    if (publicIds.length) {
      const data = await selectPosts((fields) => client.from('magazine_posts').select(fields).in('id', publicIds));
      for (const entry of await addActivity(data as MagazinePost[], client)) {
        own.set(entry.id, guestActivity(entry, state, entry));
      }
    }
    return ids.flatMap((id) => own.get(id) ?? []);
  }
  const { data: session, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (!session.session) return [];
  const { data: order, error } = await client.from('magazine_reactions').select('post_id')
    .eq('user_id', session.session.user.id).eq('kind', 'scrap').order('created_at', { ascending: false }).limit(60);
  if (error) throw error;
  const ids = order.map(({ post_id }) => String(post_id));
  if (!ids.length) return [];
  const posts = await selectPosts((fields) => client.from('magazine_posts').select(fields).in('id', ids));
  const entries = await addActivity(posts as MagazinePost[], client);
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  return ids.map((id) => byId.get(id)).filter((entry): entry is MagazineEntry => !!entry);
}

export function setMagazineReaction(postId: string, kind: Reaction, selected: boolean) {
  return magazineWrite(async (client, scope, userId) => {
    if (scope) {
      if (selected) {
        const post = await loadPost(postId, client, scope);
        if (!post || (kind === 'like' && !post.likes_enabled)) throw new Error('반응을 남길 수 없는 글이에요.');
      }
      await changeGuestMagazine(scope, (state) => {
        const field = kind === 'like' ? 'likes' : 'scraps';
        const ids = state[field].filter((id) => id !== postId);
        state[field] = selected ? [postId, ...ids] : ids;
      });
      return;
    }
    const table = client.from('magazine_reactions');
    const { error } = selected
      ? await table.upsert({ post_id: postId, kind }, { onConflict: 'post_id,user_id,kind', ignoreDuplicates: true })
      : await table.delete().eq('post_id', postId).eq('kind', kind).eq('user_id', userId);
    if (error) throw error;
  });
}

export async function loadMagazineComments(postId: string, limit: number) {
  const { client, scope } = await magazineSession();
  const state = scope ? await readGuestMagazine(scope) : undefined;
  const local = state?.comments.filter((comment) => comment.postId === postId) ?? [];
  if (state?.posts.some((post) => post.id === postId)) return local.sort(newest).slice(0, limit);
  const { data, error } = await client.rpc('get_magazine_comments', { p_post_id: postId, p_limit: limit });
  if (error) throw error;
  return [...local, ...(data as MagazineComment[])].sort(newest).slice(0, limit);
}

export function postMagazineComment(postId: string, body: string) {
  return magazineWrite(async (client, scope) => {
    if (scope) {
      const post = await loadPost(postId, client, scope);
      if (!post?.comments_enabled) throw new Error('댓글을 남길 수 없는 글이에요.');
      await changeGuestMagazine(scope, (state) => {
        state.comments.push({ id: newMagazinePostId(), postId, body, author_name: '체험 목욕러',
          created_at: new Date().toISOString(), is_own: true });
      });
      return;
    }
    const { error } = await client.from('magazine_comments').insert({ post_id: postId, body });
    if (error) throw error;
  });
}

export function updateMagazineComment(id: string, body: string) {
  return magazineWrite(async (client, scope) => {
    if (scope) return changeGuestMagazine(scope, (state) => {
      const comment = state.comments.find((item) => item.id === id);
      if (!comment) throw new Error('수정할 댓글을 찾지 못했어요.');
      comment.body = body;
    });
    const { data, error } = await client.from('magazine_comments').update({ body }).eq('id', id).select('id').maybeSingle();
    if (error || !data) throw error ?? new Error('수정할 댓글을 찾지 못했어요.');
  });
}

export function deleteMagazineComment(id: string) {
  return magazineWrite(async (client, scope) => {
    if (scope) return changeGuestMagazine(scope, (state) => {
      state.comments = state.comments.filter((item) => item.id !== id);
    });
    const { data, error } = await client.from('magazine_comments').delete().eq('id', id).select('id').maybeSingle();
    if (error || !data) throw error ?? new Error('삭제할 댓글을 찾지 못했어요.');
  });
}

export const isLocalMagazinePhoto = (path: string) => path.startsWith('file:') || path.startsWith('data:image/jpeg;');

export function magazinePhotoUrl(path: string) {
  if (isLocalMagazinePhoto(path)) return path;
  return supabase.storage.from(photoBucket).getPublicUrl(path).data.publicUrl;
}

/** 사진을 Image에 넣을 값. "asset:이름"은 앱에 들어 있는 예시 이미지예요. */
export function magazinePhotoSource(path: string) {
  return path.startsWith('asset:') ? magazineAsset(path.slice('asset:'.length)) ?? null : magazinePhotoUrl(path);
}

export function newMagazinePostId() {
  // The ID is a retry key, not a credential. Storage ownership is checked separately.
  return `post-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function publishMagazinePost(id: string, draft: MagazineDraft, photos: readonly string[]) {
  return magazineWrite(async (client, scope, userId) => {
    if (scope) {
      await changeGuestMagazine(scope, async (state) => {
        if (state.posts.some((post) => post.id === id)) return;
        const photo_paths = await saveGuestMagazinePhotos(scope, newMagazinePostId(), photos);
        state.posts.push({ ...postRow(draft), id, editorial: false, author_name: '체험 목욕러',
          created_at: new Date().toISOString(), photo_paths });
      });
      return id;
    }
    async function findPublishedId() {
      const { data, error } = await client.from('magazine_posts').select('id').eq('id', id).maybeSingle();
      if (error) throw error;
      return data?.id;
    }
    const existingId = await findPublishedId();
    if (existingId) return existingId;
    const paths: string[] = [];
    const bucket = client.storage.from(photoBucket);
    try {
      for (const [index, photo] of photos.entries()) {
        const path = `${userId}/${id}/${index}.jpg`;
        const bytes = prepareReviewPhoto(photo);
        const { error } = await bucket.upload(path, bytes.buffer, { contentType: 'image/jpeg' });
        if (error && error.statusCode !== '409') throw error;
        paths.push(path);
      }
      const { data, error } = await client.from('magazine_posts').insert({
        ...postRow(draft), id, photo_paths: paths,
      }).select('id').single();
      if (error) throw error;
      return data.id;
    } catch (error) {
      // A retry may find the post if the server committed before the network failed.
      const savedId = await findPublishedId();
      if (savedId) return savedId;
      if (paths.length) await bucket.remove(paths);
      throw error;
    }
  });
}

export function updateMagazinePost(post: MagazineDetail, draft: MagazineDraft, keep: string[], photos: readonly string[]) {
  return magazineWrite(async (client, scope, userId) => {
    if (scope) return changeGuestMagazine(scope, async (state) => {
      const index = state.posts.findIndex((item) => item.id === post.id);
      if (index < 0) throw new Error('수정할 글을 찾지 못했어요.');
      const previous = state.posts[index];
      const photo_paths = [...previous.photo_paths.filter((path) => keep.includes(path)),
        ...await saveGuestMagazinePhotos(scope, newMagazinePostId(), photos)];
      state.posts[index] = { ...previous, ...postRow(draft, previous.kind === 'basket'), photo_paths };
    });
    const bucket = client.storage.from(photoBucket);
    const staged: string[] = [];
    const batch = newMagazinePostId();
    try {
      for (const [index, photo] of photos.entries()) {
        const path = `${userId}/${post.id}/${batch}-${index}.jpg`;
        const { error } = await bucket.upload(path, prepareReviewPhoto(photo).buffer, { contentType: 'image/jpeg' });
        if (error) throw error;
        staged.push(path);
      }
      const { data, error } = await client.from('magazine_posts').update({ ...postRow(draft, post.kind === 'basket'), photo_paths: [...keep, ...staged] })
        .eq('id', post.id).select('id').maybeSingle();
      if (error || !data) throw error ?? new Error('수정할 글을 찾지 못했어요.');
    } catch (error) {
      // The storage policy prevents removal if the update reached the server.
      if (staged.length) await bucket.remove(staged).catch(() => undefined);
      throw error;
    }
    const removed = post.photo_paths.filter((path) => !keep.includes(path));
    if (removed.length) await bucket.remove(removed).catch(() => undefined);
  });
}

export function deleteMagazinePost(id: string) {
  return magazineWrite(async (client, scope) => {
    if (scope) return changeGuestMagazine(scope, (state) => {
      if (!state.posts.some((post) => post.id === id)) throw new Error('삭제할 글을 찾지 못했어요.');
      state.posts = state.posts.filter((post) => post.id !== id);
      state.comments = state.comments.filter((comment) => comment.postId !== id);
      state.likes = state.likes.filter((postId) => postId !== id);
      state.scraps = state.scraps.filter((postId) => postId !== id);
    });
    const { data, error } = await client.from('magazine_posts').delete().eq('id', id).select('photo_paths').maybeSingle();
    if (error || !data) throw error ?? new Error('삭제할 글을 찾지 못했어요.');
    if (data.photo_paths.length) await client.storage.from(photoBucket).remove(data.photo_paths).catch(() => undefined);
  });
}
