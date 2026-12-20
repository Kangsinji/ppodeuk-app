import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase, supabaseReady } from '@/lib/supabase';
import { currentAccount } from '@/lib/account';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { prepareReviewPhoto } from '@/lib/reviewPhoto';
import { isVisitUuid, type ReviewPlace } from '@/services/visitReviewService';

// 영수증 방문 인증: 사진을 비공개 Storage에 올리고 Edge Function(verify-receipt)에 확인을 요청해요.
// CLOVA OCR 키는 서버에만 있고 앱은 사진 경로만 보내요.
const RECEIPT_BUCKET = 'receipt-photos';
const FALLBACK = '영수증 인증을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.';

const REASONS: Record<string, string> = {
  unreadable: '영수증 글자를 읽지 못했어요. 밝은 곳에서 영수증 전체가 보이게 다시 찍어 주세요.',
  place_mismatch: '이 목욕탕의 영수증인지 확인하지 못했어요. 상호명·전화번호·주소가 보이게 찍어 주세요.',
  duplicate: '이미 방문 인증에 사용된 영수증이에요.',
  rate_limited: '영수증 인증을 여러 번 시도했어요. 잠시 후 다시 시도해 주세요.',
  ocr_failed: '영수증을 읽는 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
  invalid_request: '영수증 사진을 확인하지 못했어요. 사진을 다시 선택해 주세요.',
  not_configured: '영수증 인증이 아직 준비되지 않았어요. 운영자에게 알려 주세요.',
  unauthorized: '계정을 확인하지 못했어요. 프로필에서 로그인한 뒤 다시 시도해 주세요.',
};

export type ReceiptVerification = { visitId: string; place: ReviewPlace; paidAt: string | null };

type Failure = { reason?: string; code?: string };

async function readFailure(error: unknown): Promise<Failure> {
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    const body = await response.json().catch(() => null);
    if (body && typeof body.reason === 'string') {
      return { reason: body.reason, code: typeof body.code === 'string' ? body.code : undefined };
    }
    return { reason: `http_${response.status}` };
  }
  return { reason: error instanceof Error ? error.name : undefined };
}

// 알려진 사유는 안내 문구로, 모르는 사유는 원인을 찾을 수 있게 코드를 붙여 보여줘요.
function failureMessage({ reason, code }: Failure) {
  const known = reason ? REASONS[reason] : undefined;
  if (known) return known;
  const detail = [reason, code].filter(Boolean).join(' ');
  return detail ? `${FALLBACK} (${detail})` : FALLBACK;
}

function readPlace(value: unknown): ReviewPlace | null {
  if (!value || typeof value !== 'object') return null;
  const { source, id } = value as Record<string, unknown>;
  return (source === 'public' || source === 'curated') && typeof id === 'string' && id ? { source, id } : null;
}

export async function verifyVisitReceipt(place: ReviewPlace, base64: string): Promise<ReceiptVerification> {
  if (exhibitionMode) throw new Error('전시 체험에서는 QR로 인증해 주세요.');
  if (!supabaseReady) throw new Error('Supabase 연결 설정을 확인해 주세요.');
  const client = supabase;
  const bytes = prepareReviewPhoto(base64);

  const user = await currentAccount(client).catch(() => null);
  if (!user) throw new Error(REASONS.unauthorized);
  if (user.is_anonymous) throw new Error('게스트는 체험용 영수증을 촬영해 주세요.');
  if (client !== supabase) throw new Error('이용 모드가 바뀌었어요. 다시 시도해 주세요.');

  const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const { error: uploadError } = await client.storage.from(RECEIPT_BUCKET)
    .upload(path, bytes.buffer, { contentType: 'image/jpeg', upsert: false });
  if (uploadError) throw new Error('영수증 사진을 올리지 못했어요. 연결을 확인하고 다시 시도해 주세요.');

  const { data, error } = await client.functions.invoke('verify-receipt', {
    body: { source: place.source, placeId: place.id, photoPath: path },
  });
  if (error) throw new Error(failureMessage(await readFailure(error)));
  if (!data?.ok) {
    throw new Error(failureMessage({
      reason: typeof data?.reason === 'string' ? data.reason : 'invalid_response',
      code: typeof data?.code === 'string' ? data.code : undefined,
    }));
  }

  const verifiedPlace = readPlace(data.place);
  if (!isVisitUuid(data.visitId) || !verifiedPlace) throw new Error(failureMessage({ reason: 'invalid_response' }));
  return { visitId: data.visitId, place: verifiedPlace, paidAt: typeof data.paidAt === 'string' ? data.paidAt : null };
}
