// 영수증 방문 인증 Edge Function
// 앱은 영수증 사진을 Storage에 올린 뒤 이 함수에 경로만 보내요.
// CLOVA OCR Secret Key는 Supabase Secret(CLOVA_OCR_SECRET)에만 있고 앱에는 들어가지 않아요.
import { withSupabase, type SupabaseContext } from 'npm:@supabase/server@1';
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import {
  analyzeReceipt, dedupeKey, linesFromFields, matchPlace, normalizePlacePhones,
  type ClovaField, type PlaceProfile,
} from './receipt.ts';

type Source = 'public' | 'curated';
type Reason =
  | 'invalid_request' | 'unauthorized' | 'not_configured' | 'rate_limited'
  | 'duplicate' | 'unreadable' | 'place_mismatch' | 'ocr_failed' | 'server_error';
type Place = { source: Source; id: string; profile: PlaceProfile };
type Admin = SupabaseClient;
type PublicReader = SupabaseContext['supabase'];
type Bytes = Uint8Array<ArrayBuffer>;

const BUCKET = 'receipt-photos';
const MAX_BYTES = 5 * 1024 * 1024;
const OCR_TIMEOUT_MS = 15_000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const USER_HOURLY_LIMIT = 5;
const USER_DAILY_LIMIT = 10;
const PHOTO_PATH = /^[0-9a-f-]{36}\/[A-Za-z0-9_-]{1,80}\.jpg$/;

// 대시보드에 붙여 넣을 때 섞이기 쉬운 앞뒤 공백과 따옴표를 지워요.
const readSecret = (name: string) =>
  Deno.env.get(name)?.trim().replace(/^(['"])(.*)\1$/s, '$2').trim() || undefined;

function defaultSecretKey() {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, unknown>;
    const key = keys.default ?? Object.values(keys)[0];
    return typeof key === 'string' && key ? key : undefined;
  } catch {
    return undefined;
  }
}

// 관리자(service_role) 클라이언트를 직접 만들어요. Edge Function에 기본으로 들어 있는
// SUPABASE_SERVICE_ROLE_KEY를 먼저 쓰고, 없으면 새 방식의 비밀 키(SUPABASE_SECRET_KEYS)를 써요.
// 요청한 사용자의 로그인 정보는 섞지 않아서 항상 관리자 권한으로 동작해요.
function createAdminClient(): Admin | null {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || defaultSecretKey();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

const respond = (body: Record<string, unknown>, status = 200) => Response.json(body, { status });
// 인증 결과로 거절하는 경우는 200으로 보내고, 요청 자체가 잘못됐거나 서버 문제일 때만 4xx·5xx를 써요.
const reject = (reason: Reason, status = 200) => respond({ ok: false, reason }, status);

function readInput(body: unknown) {
  if (!body || typeof body !== 'object') return null;
  const { source, placeId, photoPath } = body as Record<string, unknown>;
  if (source !== 'public' && source !== 'curated') return null;
  if (typeof placeId !== 'string' || !placeId || placeId.length > 100) return null;
  if (typeof photoPath !== 'string' || !PHOTO_PATH.test(photoPath)) return null;
  return { source: source as Source, placeId, photoPath };
}

// 큐레이션 목욕탕이 공공 시설과 연결돼 있으면 QR 발급 함수와 똑같이 공공 시설 ID로 인증해요.
// 목욕탕 정보는 누구나 읽을 수 있는 공개 데이터라서 관리자 권한 없이 요청한 사용자 권한으로 읽어요.
async function loadPlace(reader: PublicReader, source: Source, placeId: string): Promise<Place | null> {
  let publicId: string | null = source === 'public' ? placeId : null;
  if (source === 'curated') {
    const { data, error } = await reader.from('curated_bath_review_links')
      .select('bath_id').eq('curated_bath_id', placeId).maybeSingle();
    if (error) throw error;
    publicId = data?.bath_id ?? null;
  }
  if (publicId) {
    const { data, error } = await reader.from('baths')
      .select('id, name, phone, road_address, lot_address, address, district').eq('id', publicId).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      source: 'public',
      id: data.id,
      profile: {
        name: data.name,
        phones: normalizePlacePhones(data.phone),
        addresses: [data.road_address, data.lot_address, data.address].filter((value): value is string => Boolean(value)),
        district: data.district,
      },
    };
  }
  const { data, error } = await reader.from('curated_baths').select('id, name, address').eq('id', placeId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    source: 'curated',
    id: data.id,
    profile: { name: data.name, phones: [], addresses: data.address ? [data.address] : [], district: null },
  };
}

async function countSince(admin: Admin, sinceMs: number, userId?: string) {
  let query = admin.from('receipt_submissions').select('id', { count: 'exact', head: true })
    .gte('created_at', new Date(Date.now() - sinceMs).toISOString());
  if (userId) query = query.eq('user_id', userId);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

async function sha256Hex(bytes: Bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function toBase64(bytes: Bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

type OcrResult = { status: 'ok'; fields: ClovaField[] } | { status: 'unreadable' } | { status: 'failed' };

// CLOVA OCR General V2 호출. 응답의 글자 내용은 로그에 남기지 않아요(카드번호 일부 등 개인정보가 있을 수 있어요).
async function runOcr(invokeUrl: string, secret: string, bytes: Bytes): Promise<OcrResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OCR_TIMEOUT_MS);
  try {
    const response = await fetch(invokeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-OCR-SECRET': secret },
      body: JSON.stringify({
        version: 'V2',
        requestId: crypto.randomUUID(),
        timestamp: Date.now(),
        lang: 'ko',
        images: [{ format: 'jpg', name: 'receipt', data: toBase64(bytes) }],
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error('verify-receipt: CLOVA OCR HTTP', response.status);
      return { status: 'failed' };
    }
    const body = await response.json();
    const image = body?.images?.[0];
    if (image?.inferResult === 'ERROR') {
      console.error('verify-receipt: CLOVA OCR inferResult ERROR');
      return { status: 'failed' };
    }
    if (image?.inferResult !== 'SUCCESS' || !Array.isArray(image.fields)) return { status: 'unreadable' };
    return { status: 'ok', fields: image.fields };
  } catch (error) {
    console.error('verify-receipt: CLOVA OCR request failed', error instanceof Error ? error.name : 'unknown');
    return { status: 'failed' };
  } finally {
    clearTimeout(timer);
  }
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return reject('invalid_request', 405);
    const userId = ctx.userClaims?.id;
    if (!userId) return reject('unauthorized', 401);

    const secret = readSecret('CLOVA_OCR_SECRET');
    const invokeUrl = readSecret('CLOVA_OCR_INVOKE_URL');
    const invokeUrlIsHttps = Boolean(invokeUrl && /^https:\/\//i.test(invokeUrl));
    if (!secret || !invokeUrl || !invokeUrlIsHttps) {
      // 키 값은 남기지 않고, 무엇이 빠졌는지만 로그에 남겨요.
      console.error('verify-receipt: CLOVA secrets are not ready', {
        hasSecret: Boolean(secret), hasInvokeUrl: Boolean(invokeUrl), invokeUrlIsHttps,
      });
      return reject('not_configured', 500);
    }

    const input = readInput(await req.json().catch(() => null));
    // 본인 폴더에 올린 사진만 쓸 수 있어요.
    if (!input || !input.photoPath.startsWith(`${userId}/`)) return reject('invalid_request', 400);

    const admin = createAdminClient();
    if (!admin) {
      console.error('verify-receipt: SUPABASE_URL or service role key is missing');
      return reject('not_configured', 500);
    }
    let submissionId: string | null = null;
    // 실패했을 때 어느 단계였는지 로그와 응답에 남겨요.
    let stage = 'rate_limit';
    const finish = (id: string, status: 'rejected' | 'error', reason: Reason, extra: Record<string, unknown> = {}) =>
      admin.from('receipt_submissions')
        .update({ status, reject_reason: reason, processed_at: new Date().toISOString(), ...extra })
        .eq('id', id);

    try {
      // OCR은 호출마다 요금이 나와서 사용자별·전체 사용량을 제한해요.
      if (await countSince(admin, HOUR_MS, userId) >= USER_HOURLY_LIMIT
        || await countSince(admin, DAY_MS, userId) >= USER_DAILY_LIMIT) return reject('rate_limited');
      const globalLimit = Number(Deno.env.get('RECEIPT_DAILY_LIMIT') ?? '');
      if (Number.isInteger(globalLimit) && globalLimit > 0 && await countSince(admin, DAY_MS) >= globalLimit) {
        return reject('rate_limited');
      }

      stage = 'load_place';
      const place = await loadPlace(ctx.supabase, input.source, input.placeId);
      if (!place) return reject('invalid_request', 404);

      stage = 'download';
      const { data: blob, error: downloadError } = await admin.storage.from(BUCKET).download(input.photoPath);
      if (downloadError || !blob) return reject('invalid_request', 400);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (bytes.length < 3 || bytes.length > MAX_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
        return reject('invalid_request', 400);
      }
      const imageHash = await sha256Hex(bytes);

      stage = 'insert';
      const { data: submission, error: insertError } = await admin.from('receipt_submissions').insert({
        user_id: userId,
        bath_id: place.source === 'public' ? place.id : null,
        curated_bath_id: place.source === 'curated' ? place.id : null,
        photo_path: input.photoPath,
        image_sha256: imageHash,
      }).select('id').single();
      if (insertError?.code === '23505') return reject('duplicate'); // 같은 업로드를 다시 보낸 경우
      if (insertError || !submission) throw insertError ?? new Error('Receipt submission was not created');
      const id: string = submission.id;
      submissionId = id;

      // 이미 승인된 것과 똑같은 사진이면 OCR을 부르기 전에 거절해요.
      stage = 'duplicate_check';
      const { data: reused, error: reusedError } = await admin.from('receipt_submissions')
        .select('id').eq('image_sha256', imageHash).eq('status', 'approved').limit(1);
      if (reusedError) throw reusedError;
      if (reused?.length) {
        await finish(id, 'rejected', 'duplicate');
        return reject('duplicate');
      }

      stage = 'ocr';
      const ocr = await runOcr(invokeUrl, secret, bytes);
      if (ocr.status === 'failed') {
        await finish(id, 'error', 'ocr_failed');
        return reject('ocr_failed', 502);
      }
      const facts = analyzeReceipt(ocr.status === 'ok' ? linesFromFields(ocr.fields) : [], new Date());
      if (facts.compact.length < 8) {
        await finish(id, 'rejected', 'unreadable');
        return reject('unreadable');
      }

      const parsed = { paid_at: facts.paidAt?.toISOString() ?? null, approval_no: facts.receiptNo, amount: facts.amount };
      const signal = matchPlace(place.profile, facts);
      if (!signal) {
        await finish(id, 'rejected', 'place_mismatch', parsed);
        return reject('place_mismatch');
      }

      // 방문 인증 행 생성과 제출 승인은 DB 함수 하나에서 함께 처리해요(중복 영수증이면 null).
      stage = 'complete';
      const { data: visitId, error: completeError } = await admin.rpc('complete_receipt_verification', {
        p_submission_id: id,
        p_paid_at: parsed.paid_at,
        p_approval_no: parsed.approval_no,
        p_amount: parsed.amount,
        p_dedupe_key: dedupeKey(`${place.source}:${place.id}`, facts),
        p_match_signal: signal,
      });
      if (completeError) throw completeError;
      if (typeof visitId !== 'string') return reject('duplicate');

      return respond({ ok: true, visitId, place: { source: place.source, id: place.id }, paidAt: parsed.paid_at });
    } catch (error) {
      // DB 오류 메시지에는 승인번호 같은 값이 섞일 수 있어서 코드만 남겨요.
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : undefined;
      console.error('verify-receipt failed', stage, code ?? (error instanceof Error ? error.name : 'unknown error'));
      if (submissionId) {
        await admin.from('receipt_submissions')
          .update({ status: 'error', processed_at: new Date().toISOString() })
          .eq('id', submissionId).eq('status', 'processing');
      }
      // DB 오류 코드(예: 42501, PGRST205)는 민감한 값이 아니라서 앱에 함께 보내 원인을 찾기 쉽게 해요.
      const safeCode = code && /^(?:[0-9A-Z]{5}|PGRST\d{3})$/.test(code) ? code : undefined;
      return respond({ ok: false, reason: 'server_error', code: [stage, safeCode].filter(Boolean).join(' ') }, 500);
    }
  }),
};
