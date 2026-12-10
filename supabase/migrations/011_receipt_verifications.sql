begin;

-- 영수증 방문 인증. QR 인증 테이블과 함수는 바꾸지 않고 새로 추가만 해요.
-- 앱은 본인 제출 기록을 읽기만 하고, 쓰기는 Edge Function(verify-receipt, service_role)만 해요.
create table public.receipt_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bath_id text references public.baths(id),
  curated_bath_id text references public.curated_baths(id),
  photo_path text not null unique,
  image_sha256 text not null check (image_sha256 ~ '^[0-9a-f]{64}$'),
  status text not null default 'processing'
    check (status in ('processing', 'approved', 'rejected', 'error')),
  reject_reason text check (reject_reason in ('duplicate', 'unreadable', 'place_mismatch', 'ocr_failed')),
  match_signal text check (match_signal in ('phone', 'address', 'name_district', 'name_local_phone')),
  -- OCR 전체 글자는 저장하지 않고, 비교와 중복 방지에 필요한 값만 남겨요.
  paid_at timestamptz,
  approval_no text,
  amount integer check (amount > 0),
  dedupe_key text unique,
  visit_verification_id uuid unique references public.visit_verifications(id) on delete set null,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  constraint receipt_submissions_one_place check (num_nonnulls(bath_id, curated_bath_id) = 1)
);

-- 같은 사진은 한 번만 승인돼요.
create unique index receipt_submissions_approved_image_idx
  on public.receipt_submissions (image_sha256) where status = 'approved';
-- 사용량 제한(사용자별·전체) 조회용
create index receipt_submissions_user_created_idx on public.receipt_submissions (user_id, created_at desc);
create index receipt_submissions_created_idx on public.receipt_submissions (created_at desc);

alter table public.receipt_submissions enable row level security;
revoke all on public.receipt_submissions from public, anon, authenticated;
grant select (id, bath_id, curated_bath_id, status, reject_reason, paid_at, created_at, processed_at, visit_verification_id)
  on public.receipt_submissions to authenticated;
grant all on public.receipt_submissions to service_role;

create policy "Read own receipt submissions" on public.receipt_submissions
  for select to authenticated using (user_id = (select auth.uid()));

-- 영수증 사진은 비공개 버킷에 {사용자 ID}/{파일}.jpg 형태로 올려요. 덮어쓰기는 허용하지 않아요.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipt-photos', 'receipt-photos', false, 5242880, array['image/jpeg']);

create policy "Upload own receipt photos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'receipt-photos'
    and name ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,80}\.jpg$'
    and split_part(name, '/', 1) = (select auth.uid())::text
  );
create policy "Read own receipt photos" on storage.objects
  for select to authenticated using (
    bucket_id = 'receipt-photos' and split_part(name, '/', 1) = (select auth.uid())::text
  );

-- OCR 확인을 통과한 제출을 승인하고 방문 인증 행을 만들어요.
-- 만든 visit_verifications 행은 QR 인증과 같은 모양이라 기존 후기 작성 흐름을 그대로 써요.
-- qr_token은 기본값(무작위)이 들어가고 user_id가 이미 채워져 있어서 QR로는 사용할 수 없어요.
create function public.complete_receipt_verification(
  p_submission_id uuid, p_paid_at timestamptz, p_approval_no text, p_amount integer,
  p_dedupe_key text, p_match_signal text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  submission public.receipt_submissions%rowtype;
  visit_id uuid;
  -- 후기 방문일은 verified_at으로 정해져요. 영수증 결제 일시를 쓰고, 못 읽었거나 미래면 지금 시각을 써요.
  visited_at timestamptz := case
    when p_paid_at is null or p_paid_at > clock_timestamp() then clock_timestamp() else p_paid_at end;
begin
  select * into submission from public.receipt_submissions where id = p_submission_id for update;
  if not found or submission.status <> 'processing' then
    raise exception using errcode = '22023', message = 'Receipt submission is not pending';
  end if;

  begin
    insert into public.visit_verifications (bath_id, curated_bath_id, expires_at, user_id, verified_at)
    values (submission.bath_id, submission.curated_bath_id, clock_timestamp(), submission.user_id, visited_at)
    returning id into visit_id;

    update public.receipt_submissions
       set status = 'approved', reject_reason = null, match_signal = p_match_signal,
           paid_at = p_paid_at, approval_no = p_approval_no, amount = p_amount,
           dedupe_key = p_dedupe_key, visit_verification_id = visit_id, processed_at = clock_timestamp()
     where id = submission.id;
  exception when unique_violation then
    -- 같은 영수증(승인번호 등)이나 같은 사진이 이미 승인돼 있어요. 위에서 만든 방문 인증 행은 함께 취소돼요.
    update public.receipt_submissions
       set status = 'rejected', reject_reason = 'duplicate', match_signal = p_match_signal,
           paid_at = p_paid_at, approval_no = p_approval_no, amount = p_amount, processed_at = clock_timestamp()
     where id = submission.id;
    return null;
  end;
  return visit_id;
end;
$$;

revoke all on function public.complete_receipt_verification(uuid, timestamptz, text, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.complete_receipt_verification(uuid, timestamptz, text, integer, text, text)
  to service_role;

commit;
