import { prepareReviewPhoto } from '@/lib/reviewPhoto';
import { ensureUser, supabase } from '@/lib/supabase';
import type { MagazineActivity, MagazineComment, MagazineDetail, MagazineDraft, MagazineEntry, MagazinePost } from '@/features/magazine/community';

const postFields = 'id,author_name,editorial,kind,topic,title,body,tags,bath_ids,photo_paths,self_paid,sponsored,comments_enabled,likes_enabled,created_at';
const photoBucket = 'magazine-photos';
type Reaction = 'like' | 'scrap';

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
  const client = supabase;
  const { data, error } = await client.from('magazine_posts').select(postFields)
    .order('created_at', { ascending: false }).order('id').limit(60);
  if (error) throw error;
  return addActivity(data as MagazinePost[], client);
}

export async function loadMagazinePost(id: string): Promise<MagazineDetail | null> {
  const client = supabase;
  const { data, error } = await client.from('magazine_posts').select(postFields).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [[entry], owner] = await Promise.all([
    addActivity([data as MagazinePost], client),
    client.rpc('magazine_owns_post', { p_id: id }),
  ]);
  if (owner.error) throw owner.error;
  return { ...entry, is_own: owner.data === true };
}

export async function loadMagazineScraps() {
  const client = supabase;
  const { data: session, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (!session.session) return [];
  const { data: order, error } = await client.from('magazine_reactions').select('post_id')
    .eq('user_id', session.session.user.id).eq('kind', 'scrap').order('created_at', { ascending: false }).limit(60);
  if (error) throw error;
  const ids = order.map(({ post_id }) => String(post_id));
  if (!ids.length) return [];
  const { data: posts, error: postError } = await client.from('magazine_posts').select(postFields).in('id', ids);
  if (postError) throw postError;
  const entries = await addActivity(posts as MagazinePost[], client);
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  return ids.map((id) => byId.get(id)).filter((entry): entry is MagazineEntry => !!entry);
}

export async function setMagazineReaction(postId: string, kind: Reaction, selected: boolean) {
  const client = supabase;
  const userId = await ensureUser(client);
  const table = client.from('magazine_reactions');
  const { error } = selected
    ? await table.upsert({ post_id: postId, kind }, { onConflict: 'post_id,user_id,kind', ignoreDuplicates: true })
    : await table.delete().eq('post_id', postId).eq('kind', kind).eq('user_id', userId);
  if (error) throw error;
}

export async function loadMagazineComments(postId: string, limit: number) {
  const { data, error } = await supabase.rpc('get_magazine_comments', { p_post_id: postId, p_limit: limit });
  if (error) throw error;
  return data as MagazineComment[];
}

export async function postMagazineComment(postId: string, body: string) {
  const client = supabase;
  await ensureUser(client);
  const { error } = await client.from('magazine_comments').insert({ post_id: postId, body });
  if (error) throw error;
}

export async function updateMagazineComment(id: string, body: string) {
  const { data, error } = await supabase.from('magazine_comments').update({ body }).eq('id', id).select('id').maybeSingle();
  if (error || !data) throw error ?? new Error('수정할 댓글을 찾지 못했어요.');
}

export async function deleteMagazineComment(id: string) {
  const { data, error } = await supabase.from('magazine_comments').delete().eq('id', id).select('id').maybeSingle();
  if (error || !data) throw error ?? new Error('삭제할 댓글을 찾지 못했어요.');
}

export function magazinePhotoUrl(path: string) {
  return supabase.storage.from(photoBucket).getPublicUrl(path).data.publicUrl;
}

export function newMagazinePostId() {
  // The ID is a retry key, not a credential. Storage ownership is checked separately.
  return `post-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function publishMagazinePost(id: string, draft: MagazineDraft, photos: readonly string[]) {
  const client = supabase;
  const userId = await ensureUser(client);
  async function isPublished() {
    const { data, error } = await client.from('magazine_posts').select('id').eq('id', id).maybeSingle();
    if (error) throw error;
    return !!data;
  }
  if (await isPublished()) return;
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
    const { error } = await client.from('magazine_posts').insert({
      ...draft, id, photo_paths: paths,
    });
    if (error) throw error;
  } catch (error) {
    // A retry may find the post if the server committed before the network failed.
    if (await isPublished()) return;
    if (paths.length) await bucket.remove(paths);
    throw error;
  }
}

export async function updateMagazinePost(post: MagazineDetail, draft: MagazineDraft, keep: string[], photos: readonly string[]) {
  const client = supabase;
  const userId = await ensureUser(client);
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
    const { data, error } = await client.from('magazine_posts').update({ ...draft, photo_paths: [...keep, ...staged] })
      .eq('id', post.id).select('id').maybeSingle();
    if (error || !data) throw error ?? new Error('수정할 글을 찾지 못했어요.');
  } catch (error) {
    // The storage policy prevents removal if the update reached the server.
    if (staged.length) await bucket.remove(staged).catch(() => undefined);
    throw error;
  }
  const removed = post.photo_paths.filter((path) => !keep.includes(path));
  if (removed.length) await bucket.remove(removed).catch(() => undefined);
}

export async function deleteMagazinePost(id: string) {
  const client = supabase;
  const { data, error } = await client.from('magazine_posts').delete().eq('id', id).select('photo_paths').maybeSingle();
  if (error || !data) throw error ?? new Error('삭제할 글을 찾지 못했어요.');
  if (data.photo_paths.length) await client.storage.from(photoBucket).remove(data.photo_paths).catch(() => undefined);
}
