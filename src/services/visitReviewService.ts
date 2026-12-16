import { ensureUser, supabase, supabaseReady } from '@/lib/supabase';
import { getBathById, getCuratedBathById } from '@/services/bathService';
import { currentAccount } from '@/lib/account';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { deleteExhibitionReview, getExhibitionReview, updateExhibitionReview, exhibitionQrPayload, getExhibitionReviewStatus, getExhibitionVisit, isExhibitionVisitId, listExhibitionReviews, listGuestHelpfulVotes, recordExhibitionVisit, saveExhibitionReview, setGuestHelpfulVote } from '@/lib/exhibition';
import { visitDateInKorea, type ReviewExperience } from '@/data/reviewExperience';
import { prepareReviewPhoto } from '@/lib/reviewPhoto';
import { trackExperienceWrite } from '@/lib/experienceWrites';

export type ReviewPlace = { source: 'public' | 'curated'; id: string };
export type ReviewSort = 'latest' | 'helpful' | 'photos';
export type BathReview = {
  id: string; body: string; created_at: string; nickname: string; tags: string[];
  verified: boolean; helpful_count: number; helpful_selected: boolean; photoUrl?: string; photoUnavailable?: boolean;
  visit_date?: string | null; experience?: ReviewExperience | null; method?: 'qr' | 'location' | 'receipt';
  is_own?: boolean; isLocal?: boolean;
};
type ReviewFeed = {
  count: number; filtered_count: number; reviews: BathReview[];
  publicUnavailable?: boolean; canVote?: boolean; helpful_positive_only?: boolean;
};
const PHOTO_BUCKET = 'review-photos';
const placeKey = (place: ReviewPlace) => `${place.source}:${place.id}`;

export function reviewPlace(bathId: unknown, curatedId: unknown): ReviewPlace | null {
  if (typeof bathId === 'string' && bathId) return { source: 'public', id: bathId };
  if (typeof curatedId === 'string' && curatedId) return { source: 'curated', id: curatedId };
  return null;
}

export function getReviewPlace(place: ReviewPlace) {
  return place.source === 'public' ? getBathById(place.id) : getCuratedBathById(place.id);
}

function placeRpcArgs(place: ReviewPlace) {
  return place.source === 'public' ? { p_bath_id: place.id } : { p_curated_bath_id: place.id };
}

export function isVisitUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function visitRequestError(stage: 'account' | 'verification', error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
    ? error.code : undefined;
  if (code === 'anonymous_provider_disabled' || code === 'captcha_failed'
    || code === 'session_not_found' || code === 'refresh_token_not_found') {
    return new Error('계정을 확인할 수 없어요. 프로필에서 이메일로 로그인한 뒤 QR을 다시 스캔해 주세요.');
  }
  if (code === 'PGRST202' || code === 'PGRST203' || code === '42883') {
    return new Error(`서버에서 방문 인증 기능을 찾지 못했어요. 운영자에게 알려 주세요. (${code})`);
  }
  if (code === '42501') {
    return new Error('방문 인증 요청에 필요한 권한이 없어요. 로그인 상태를 확인해 주세요. (42501)');
  }
  if (stage === 'account') {
    return new Error('방문 인증에 사용할 계정을 확인하지 못했어요. 인터넷 연결을 확인하거나 프로필에서 로그인해 주세요.');
  }
  const reference = code && /^(?:PGRST\d{3}|[0-9A-Z]{5})$/.test(code) ? ` (${code})` : '';
  return new Error('서버에서 방문 인증을 완료하지 못했어요. 연결을 확인하고 다시 스캔해 주세요.' + reference);
}

export function verifyVisitQr(place: ReviewPlace, qr: string, purpose: 'review' | 'record') {
  return trackExperienceWrite(() => redeemVisitQr(place, qr, purpose));
}

async function redeemVisitQr(place: ReviewPlace, qr: string, purpose: 'review' | 'record') {
  const exhibition = exhibitionMode;
  const client = supabase;
  const prefix = 'ppodeuk:visit-review:';
  const payload = qr.trim();
  const isExhibitionQr = payload === exhibitionQrPayload;
  if (exhibition && !isExhibitionQr) throw new Error('전시장에 인쇄된 뽀득 체험 QR을 스캔해 주세요.');
  if (isExhibitionQr) {
    const user = await currentAccount(client);
    if (client !== supabase || !user?.is_anonymous) throw new Error('전시 QR을 사용하려면 게스트로 시작해 주세요.');
    return recordExhibitionVisit(placeKey(place), user.id, purpose);
  }
  const token = payload.startsWith(prefix) ? payload.slice(prefix.length) : null;
  if (!isVisitUuid(token)) throw new Error('뽀득 방문 인증 QR이 아니에요.');

  try {
    await ensureUser(client);
  } catch (error) {
    throw visitRequestError('account', error);
  }
  if (client !== supabase) throw new Error('이용 모드가 바뀌었어요. QR을 다시 스캔해 주세요.');
  const rpc = place.source === 'public' ? 'redeem_visit_review_qr' : 'redeem_curated_visit_review_qr';
  const { data, error } = await client.rpc(rpc, { ...placeRpcArgs(place), p_token: token });
  if (error) throw visitRequestError('verification', error);
  return isVisitUuid(data) ? data : null;
}

export function startGuestLocationVisit(place: ReviewPlace, purpose: 'review' | 'record', expectedUserId: string) {
  return trackExperienceWrite(async () => {
    const client = supabase;
    const user = await currentAccount(client);
    if (client !== supabase || !user?.is_anonymous || user.id !== expectedUserId) {
      throw new Error('위치를 확인한 게스트로 다시 시도해 주세요.');
    }
    return recordExhibitionVisit(placeKey(place), user.id, purpose, 'location');
  });
}

export async function getVisitReviewStatus(place: ReviewPlace, visitId: string) {
  if (isExhibitionVisitId(visitId)) {
    const user = await currentAccount();
    return user?.is_anonymous ? getExhibitionReviewStatus(placeKey(place), visitId, user.id) : 'invalid';
  }
  if (exhibitionMode) return 'invalid';
  const rpc = place.source === 'public' ? 'get_visit_review_status' : 'get_curated_visit_review_status';
  const { data, error } = await supabase.rpc(rpc, { ...placeRpcArgs(place), p_visit_id: visitId });
  if (error) throw error;
  return data === 'ready' || data === 'published' ? data : 'invalid';
}

export async function getVerifiedReviewVisitDate(place: ReviewPlace, visitId: string) {
  if (isExhibitionVisitId(visitId)) {
    const user = await currentAccount();
    const visit = user?.is_anonymous ? getExhibitionVisit(visitId, user.id, 'review', placeKey(place)) : null;
    return visit ? visitDateInKorea(new Date(visit.scannedAt)) : null;
  }
  if (exhibitionMode) return null;
  const { data, error } = await supabase.rpc('get_verified_review_visit_date', {
    p_source: place.source, p_place_id: place.id, p_visit_id: visitId,
  });
  if (error) throw error;
  return typeof data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : null;
}

function reviewSummary(body: string) {
  const summary = body.trim();
  if (!summary || Array.from(summary).length > 60 || /[\r\n]/.test(summary)) throw new Error('한 줄 후기를 60자 이내로 입력해 주세요.');
  return summary;
}

export async function getOwnGuestReview(place: ReviewPlace, id: string) {
  const user = await currentAccount();
  return user?.is_anonymous ? getExhibitionReview(placeKey(place), id, user.id) : undefined;
}

export async function editOwnGuestReview(place: ReviewPlace, id: string, body: string, experience: ReviewExperience, photo?: string | null) {
  const user = await currentAccount();
  if (!user?.is_anonymous) throw new Error('후기를 작성한 게스트로 로그인해 주세요.');
  return updateExhibitionReview(placeKey(place), id, user.id, reviewSummary(body), experience, photo);
}

export function removeOwnGuestReview(place: ReviewPlace, id: string) {
  return trackExperienceWrite(async () => {
    const user = await currentAccount();
    if (!user?.is_anonymous) throw new Error('후기를 작성한 게스트로 로그인해 주세요.');
    return deleteExhibitionReview(placeKey(place), id, user.id);
  });
}

export async function submitVisitReview(
  place: ReviewPlace, visitId: string, body: string, experience: ReviewExperience,
  photo?: { path?: string; base64?: string },
) {
  const summary = reviewSummary(body);
  if (isExhibitionVisitId(visitId)) {
    const user = await currentAccount();
    if (!user?.is_anonymous) throw new Error('전시 게스트로 로그인해 주세요.');
    return saveExhibitionReview(placeKey(place), visitId, user.id, summary, experience, photo?.base64);
  }
  if (exhibitionMode) throw new Error('전시 QR을 다시 스캔해 주세요.');
  const { data, error } = await supabase.rpc('submit_visit_review_experience', {
    p_source: place.source, p_place_id: place.id,
    p_visit_id: visitId, p_summary: summary, p_experience: experience, p_photo_path: photo?.path ?? null,
  });
  if (error?.code === '42501') throw new Error('이 시설의 본인 방문 인증을 확인해 주세요.');
  if (error?.code === '23505') throw new Error('이 방문 인증으로 작성한 후기가 이미 있어요.');
  if (error || !isVisitUuid(data)) throw new Error('후기를 등록하지 못했어요. 연결을 확인하고 다시 시도해 주세요.');
}

export async function uploadVisitReviewPhoto(visitId: string, base64: string) {
  if (!isVisitUuid(visitId) || exhibitionMode) throw new Error('실제 방문 인증이 필요한 사진이에요.');
  const bytes = prepareReviewPhoto(base64);
  const path = `${visitId}/photo.jpg`;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, bytes.buffer, { contentType: 'image/jpeg', upsert: true });
  if (error) throw new Error('사진을 올리지 못했어요. 다시 시도해 주세요.');
  return path;
}

export function reviewHelpfulPreview(review: BathReview, selected: boolean) {
  return {
    helpful_selected: selected,
    helpful_count: Math.max(0, review.helpful_count - Number(review.helpful_selected) + Number(selected)),
  };
}

export function setReviewHelpful(place: ReviewPlace, review: BathReview, selected: boolean, userId: string) {
  return trackExperienceWrite(() => persistReviewHelpful(place, review, selected, userId));
}

async function persistReviewHelpful(place: ReviewPlace, review: BathReview, selected: boolean, userId: string) {
  const client = supabase;
  const user = await currentAccount(client);
  if (!user || user.id !== userId || client !== supabase) {
    throw new Error('이 후기에는 도움이 됐어요를 누를 수 없어요.');
  }
  if (review.isLocal) {
    if (!user.is_anonymous || !exhibitionMode || !await getExhibitionReview(placeKey(place), review.id, userId)
      || client !== supabase || !exhibitionMode) {
      throw new Error('전시 체험에서 작성한 내 후기만 체험 반응을 남길 수 있어요.');
    }
  } else if (review.is_own !== false) {
    throw new Error('이 후기에는 도움이 됐어요를 누를 수 없어요.');
  }
  if (user.is_anonymous) {
    await setGuestHelpfulVote(user.id, review.id, selected);
    return reviewHelpfulPreview(review, selected);
  }
  const { data, error } = await client.rpc('set_review_helpful', { p_review_id: review.id, p_selected: selected });
  if (error || !data) throw new Error('도움이 됐어요를 저장하지 못했어요. 다시 시도해 주세요.');
  return data as Pick<BathReview, 'helpful_count' | 'helpful_selected'>;
}

export async function getCuratedReviewBathId(curatedBathId: string) {
  if (exhibitionMode) return undefined;
  if (!supabaseReady) throw new Error('Supabase 연결 설정을 확인해 주세요.');
  const { data, error } = await supabase.from('curated_bath_review_links')
    .select('bath_id').eq('curated_bath_id', curatedBathId).maybeSingle();
  if (error) throw error;
  return data?.bath_id as string | undefined;
}

export async function getBathReviews(
  bathId: string | undefined, curatedId: string | undefined, sort: ReviewSort, from: number, pageSize: number,
): Promise<ReviewFeed> {
  const client = supabase;
  const user = await currentAccount(client);
  const place = reviewPlace(bathId, curatedId);
  if (!user?.is_anonymous || !place) {
    return { ...await getVisiblePublicReviews(bathId, curatedId, sort, from, pageSize), canVote: Boolean(user) };
  }

  const [local, votes] = await Promise.all([
    listExhibitionReviews(placeKey(place), user.id, 0, Infinity, sort === 'photos'),
    listGuestHelpfulVotes(user.id),
  ]);
  const selected = new Set(votes);
  const localRows: BathReview[] = local.reviews.map((review) => ({
    ...review, nickname: '체험 게스트', tags: [], verified: false, isLocal: true, is_own: true,
    helpful_count: Number(selected.has(review.id)), helpful_selected: selected.has(review.id),
  })).filter((review) => sort !== 'helpful' || review.helpful_count > 0);
  const rank = (a: BathReview, b: BathReview) =>
    (sort === 'helpful' ? b.helpful_count - a.helpful_count : 0)
    || Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id);
  const rerankPublic = sort === 'helpful' && votes.some((id) => !isExhibitionVisitId(id));
  // A device-only vote can bring a zero-vote public review into the results.
  const publicSort = rerankPublic ? 'latest' : sort;
  const start = rerankPublic ? 0 : Math.max(0, from - localRows.length);
  let publicFeed: ReviewFeed;
  let publicRows: BathReview[];
  try {
    publicFeed = await getVisiblePublicReviews(bathId, curatedId, publicSort, start,
      rerankPublic ? 50 : Math.min(50, from + pageSize - start));
    publicRows = [...publicFeed.reviews];
    const end = rerankPublic ? publicFeed.filtered_count : Math.min(publicFeed.filtered_count, from + pageSize);
    for (let offset = start + publicRows.length; offset < end;) {
      const next = await getVisiblePublicReviews(bathId, curatedId, publicSort, offset, 50);
      if (!next.reviews.length) break;
      publicRows.push(...next.reviews);
      offset += next.reviews.length;
    }
  } catch {
    return {
      count: local.count, filtered_count: localRows.length, publicUnavailable: true,
      canVote: true, reviews: localRows.sort(rank).slice(from, from + pageSize),
    };
  }
  const combined = new Map(publicRows.map((review) => {
    const voted = selected.has(review.id) && !review.is_own;
    return [review.id, { ...review, helpful_selected: voted, helpful_count: review.helpful_count + Number(voted) }] as const;
  }));
  for (const review of localRows) combined.set(review.id, review);
  const ranked = [...combined.values()]
    .filter((review) => sort !== 'helpful' || review.helpful_count > 0)
    .sort(rank);
  return {
    count: publicFeed.count + local.count,
    filtered_count: rerankPublic ? ranked.length : publicFeed.filtered_count + localRows.length,
    reviews: ranked.slice(from - start, from - start + pageSize),
    canVote: true,
  };
}

async function getVisiblePublicReviews(
  bathId: string | undefined, curatedId: string | undefined, sort: ReviewSort, from: number, pageSize: number,
): Promise<ReviewFeed> {
  const page = await getPublicBathReviews(bathId, curatedId, sort, from, pageSize);
  if (sort !== 'helpful' || page.helpful_positive_only) return page;

  // Older RPCs already rank by vote count but still include trailing zero-vote reviews.
  const positive = [];
  for (let offset = 0; offset < page.filtered_count;) {
    const batch = await getPublicBathReviews(bathId, curatedId, sort, offset, 50);
    positive.push(...batch.reviews.filter((review) => review.helpful_count > 0));
    if (!batch.reviews.length || batch.reviews.some((review) => review.helpful_count === 0)) break;
    offset += batch.reviews.length;
  }
  return { ...page, filtered_count: positive.length, reviews: positive.slice(from, from + pageSize) };
}

async function getPublicBathReviews(
  bathId: string | undefined, curatedId: string | undefined, sort: ReviewSort, from: number, pageSize: number,
): Promise<ReviewFeed> {
  if (!supabaseReady) throw new Error('Supabase 연결 설정을 확인해 주세요.');
  const client = supabase;
  const args = {
    p_bath_id: bathId ?? null, p_curated_id: curatedId ?? null, p_sort: sort, p_offset: from, p_limit: pageSize,
  };
  const structured = await client.rpc('get_place_review_experience_feed', args);
  const { data, error } = structured.error?.code === 'PGRST202'
    ? await client.rpc('get_place_review_feed', args) : structured;
  if (error?.code === 'PGRST202') {
    return getLegacyBathReviews(client, bathId, curatedId, sort, from, pageSize);
  }
  if (error || !data) throw error ?? new Error('후기를 불러오지 못했어요.');
  const feed = data as Omit<ReviewFeed, 'reviews'> & { reviews: (BathReview & { photo_path: string | null })[] };
  const paths = [...new Set(feed.reviews.flatMap((review) => review.photo_path ? [review.photo_path] : []))];
  const signed = paths.length ? await client.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600) : null;
  const urls = new Map(signed?.data?.map((item) => [item.path, item.signedUrl]));
  return { ...feed, reviews: feed.reviews.map(({ photo_path, ...review }) => ({
    ...review, photoUrl: photo_path ? urls.get(photo_path) ?? undefined : undefined,
    photoUnavailable: Boolean(photo_path && !urls.get(photo_path)),
  })) };
}

async function getLegacyBathReviews(
  client: typeof supabase, bathId: string | undefined, curatedId: string | undefined,
  sort: ReviewSort, from: number, pageSize: number,
): Promise<ReviewFeed> {
  let publicId = bathId;
  const keys = new Set<string>();
  if (curatedId && !bathId) {
    keys.add('curated:' + curatedId);
    const { data, error } = await client.from('curated_bath_review_links')
      .select('bath_id').eq('curated_bath_id', curatedId).maybeSingle();
    if (error) throw error;
    publicId = data?.bath_id;
  }
  if (publicId) {
    keys.add('public:' + publicId);
    const { data, error } = await client.from('curated_bath_review_links')
      .select('curated_bath_id').eq('bath_id', publicId);
    if (error) throw error;
    for (const link of data ?? []) keys.add('curated:' + link.curated_bath_id);
  }
  const query = client.from('reviews')
    .select('id,body,created_at', { count: 'exact', head: sort === 'photos' })
    .in('place_key', [...keys]);
  const { data, count, error } = await (sort === 'photos' ? query
    : query.order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(from, from + pageSize - 1));
  if (error) throw error;
  if (count === null) throw new Error('후기 개수를 확인하지 못했어요.');
  return {
    count,
    filtered_count: sort === 'photos' ? 0 : count,
    reviews: (data ?? []).map((review) => ({
      ...review, nickname: '방문자', tags: [], verified: false, helpful_count: 0, helpful_selected: false,
    })),
  };
}

export async function getGuestExperienceReviews(
  bathId: string | undefined, curatedId: string | undefined, from = 0, pageSize = 10, photosOnly = false,
) {
  const place = reviewPlace(bathId, curatedId);
  const user = await currentAccount();
  return place && user?.is_anonymous ? listExhibitionReviews(placeKey(place), user.id, from, pageSize, photosOnly)
    : { reviews: [], count: 0, filtered_count: 0 };
}
