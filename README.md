# 뽀득 (PPODEUK)

Expo SDK 58, Expo Router, TypeScript로 만든 목욕탕 탐색 및 목욕 기록 앱입니다. 화면 디자인 원본은 `prototype/`에 있습니다.

## Expo Go 실행

1. `.env.example`을 참고해 개인 `.env.local`에 기존 Supabase URL과 공개 키를 설정합니다.
2. 프로젝트에서 `npm ci`를 실행합니다.
3. `npx expo start`를 실행하고, 동일한 네트워크에 연결된 iOS 또는 Android 기기에서 Expo SDK 58을 지원하는 Expo Go로 QR을 엽니다.

`npm run typecheck`와 `npm run lint`를 실행해 변경을 확인합니다.

## 화면

앱은 환영 화면에서 로그인 또는 게스트 시작을 제공합니다. 로그인한 사용자의 취향은 Supabase 사용자 메타데이터에 저장됩니다. 계정 없는 게스트의 취향은 기기에 저장됩니다. **마이 → 전체 화면 목록**에서 개발용 경로를 확인할 수 있습니다.

| 번호 | 화면 | 파일 |
| --- | --- | --- |
| 01 | 취향 온보딩 | `src/app/onboarding.tsx` |
| 02 | 홈 | `src/app/home.tsx` |
| 02-B | 전국 목욕탕 검색 (Supabase) | `src/app/search.tsx` |
| 03 | 목욕탕 상세 | `src/app/bath-detail.tsx` |
| 04 | 바구니 체크리스트 | `src/app/checklist.tsx` |
| 05 | 방문 인증 | `src/app/verify.tsx` |
| 05 | 영수증으로 방문 인증 | `src/app/verify-receipt.tsx` |
| 06 | 기록 시작 | `src/app/record-start.tsx` |
| 07 | 입장권 발급 | `src/app/ticket.tsx` |
| 08 | 목욕탕 기록 | `src/app/record.tsx` |
| 09 | 반신욕 · 집 목욕 기록 | `src/app/half-bath.tsx` |
| 10 | 아카이브 캘린더 | `src/app/calendar.tsx` |
| 11 | 아카이브 목록 | `src/app/archive.tsx` |
| 12 | 입장권 쿠폰 (확인 코드 4821) | `src/app/coupon.tsx` |
| 13 | 진심러 프로필 | `src/app/profile.tsx` |
| 14 | 목욕 매거진 | `src/app/magazine.tsx` |
| 15 | 매거진 글 | `src/app/article.tsx` |
| 16 | 연말 결산 | `src/app/year-end.tsx` |
| 17 | 사장님 홈 | `src/app/owner.tsx` |
| 18 | 가게 정보 수정 | `src/app/owner/edit.tsx` |
| 19 | 쿠폰 설정 | `src/app/owner/coupon.tsx` |

## 데이터와 기록

- 홈·검색·상세는 `src/services/bathService.ts`를 통해 기존 Supabase 시설 테이블을 읽습니다. 기존 JSON은 원본과 호환성 분석 자료로 보존합니다.
- 실제 시설 상세는 `/bath-detail?id=…`를 사용합니다. 과거 공공시설 링크의 배열 인덱스는 검증된 시드 ID로 변환합니다. 큐레이션은 별도 ID를 사용합니다.
- Supabase 기록을 저장하려면 `public.records` 및 본인 행만 허용하는 RLS 정책이 필요합니다. `supabase/01_records.sql`은 팀원 원본이고, `supabase/migrations/002_records.sql`은 검토용 통합 마이그레이션입니다. 기존 운영 스키마와 정책을 확인한 후 승인된 환경에서만 적용합니다. 사용자별 기록 저장·조회는 해당 정책이 있는 환경에서 검증해야 합니다.
- 통합 마이그레이션의 `records.bath_id`가 있으면 새 목욕탕 기록에 공공시설 ID가 저장됩니다. 팀원 스키마만 적용된 환경은 시설명을 이용한 기존 저장을 계속 지원합니다.
- 게스트의 서버 기록에는 Supabase 익명 로그인이 필요합니다. 게스트 기록을 보존한 채 새 이메일을 연결할 수 있습니다. 기존 이메일 계정의 기록과 게스트 기록을 합치는 기능은 지원하지 않습니다. Supabase 설정이 없는 개발 환경에서는 기록을 기기에만 저장합니다.

### 졸업전시 아이폰

1. PPODEUK-dev의 Authentication → Sign In / Providers에서 Allow anonymous sign-ins를 허용합니다.
2. 일반 앱 화면에는 졸업전시 체험 진입 버튼이 없습니다.
3. `assets/exhibition-visit-qr.svg`를 인쇄합니다. 다시 생성하려면 프로젝트에서 `node scripts/generate-exhibition-qr.cjs`를 실행합니다.
4. 아이폰에서 게스트로 시작한 후 실제 목욕탕 상세의 후기 작성 버튼으로 들어가 전시 QR을 스캔합니다. 중앙 + 메뉴의 QR 방문 인증으로 목욕탕을 선택하면 전시용 입장권과 기록 화면을 체험할 수 있습니다.
5. 다음 관람객에게 건네기 전에 마이 → 게스트 로그아웃 → 체험 종료하기를 누릅니다. 최초 인트로가 나타나면 정리가 끝난 상태입니다. 오류가 나면 같은 화면에서 초기화를 다시 시도할 수 있습니다.

게스트 초기화에는 PPODEUK-dev의 `007_visit_review_experience.sql`까지 적용된 상태에서 `008_guest_experience_reset.sql`을 추가로 적용해야 합니다. `008`은 본인 게스트 데이터 정리 RPC와 기존 `review-photos` 버킷의 미게시 사진 삭제 정책을 추가합니다. 사진은 Storage API로 삭제하고, 이미 등록된 실제 후기와 연결된 사진·방문 인증은 보존합니다.

전시 앱은 일반 앱과 별도의 게스트 세션을 사용합니다. 전시 후기, 목욕 기록, 취향과 바구니는 이 기기에 저장되고, 임시 방문 인증과 입장권은 현재 실행 중에만 유지됩니다. 전시 QR로 실제 방문 기록, 공개 후기 또는 쿠폰을 발급할 수 없습니다. 일반 앱의 실제 방문 QR은 서버에서 검증하며, 개발 DB에 기존 `004_visit_reviews.sql`과 `005_curated_visit_reviews.sql`이 적용되어 있어야 합니다.

통합 검증 시 연결된 프로젝트의 공개 API에서 `records`를 조회할 수 없었고 익명 로그인이 비활성 상태였습니다. 서버 기록을 테스트하기 전에 테이블·정책과 인증 설정을 확인해야 합니다.

## 목욕바구니

마이의 내 목욕바구니와 목욕탕 상세의 바구니 챙기기는 이 기기에 저장한 준비물 목록을 함께 사용합니다. 챙겼는지 표시하는 체크는 방문 준비 중에만 유지됩니다.

## 영수증 방문 인증

방문 인증 화면에서 **영수증 촬영**을 고르면 `/verify-receipt`에서 영수증을 찍거나 앨범에서 고릅니다. 결제 날짜와 상관없이 그 목욕탕 영수증이면 인증되고, 통과하면 QR 인증과 같은 방문 인증 ID로 후기 작성(`/review-write`)으로 이어집니다. QR 인증 코드와 기존 테이블·함수는 바꾸지 않습니다.

- 흐름: 앱 → 비공개 버킷 `receipt-photos/{사용자 ID}/…jpg` 업로드 → Edge Function `verify-receipt` → CLOVA OCR General → 목욕탕 정보와 비교 → `visit_verifications` 행 생성
- **CLOVA OCR Secret Key와 Invoke URL은 Supabase Edge Function Secret에만 저장합니다.** `.env.local`의 `EXPO_PUBLIC_…` 값은 앱에 그대로 포함되므로 절대 넣지 않습니다.
- 통과 조건(하나라도 맞으면 통과): 전화번호 일치 / 도로명+건물번호 또는 동+지번 일치 / 이름+시군구 일치 / 이름+지역번호 없는 전화번호 일치
- 같은 영수증(승인번호+결제일+금액)과 같은 사진은 한 번만 승인합니다.
- 후기 방문일은 영수증 결제일입니다. 날짜를 읽지 못하면 인증한 날입니다.
- 시도 횟수: 사용자당 1시간 5회·하루 10회, 전체 하루 `RECEIPT_DAILY_LIMIT`회(설정한 경우)
- OCR 전체 글자는 저장하지 않습니다. 영수증 사진 보관 기간은 아직 정하지 않았습니다.
- 전시 모드에서는 영수증 인증을 쓰지 않습니다.
- 알려진 한계: OCR 방식이라 목욕탕 정보를 적은 종이를 찍어도 통과할 수 있습니다. 승인번호·사업자번호 필수화 등으로 강화할 수 있습니다.
- PPODEUK-dev는 `service_role`에 테이블 권한이 자동으로 주어지지 않습니다. 그래서 함수는 공개 목욕탕 정보를 요청한 사용자 권한으로 읽고, `receipt_submissions`와 승인 함수에는 마이그레이션에서 `service_role` 권한을 직접 줍니다. 새 Edge Function도 같은 점을 확인해야 합니다.

### 영수증 인증 설정 (Supabase 프로젝트 관리자)

1. 대시보드 **SQL Editor**에서 `supabase/migrations/011_receipt_verifications.sql`을 실행합니다. 001~007(방문 인증·후기)이 먼저 적용돼 있어야 합니다. 008~010과는 서로 의존하지 않습니다.
2. Edge Function Secret을 등록합니다. 대시보드 **Edge Functions → Secrets**에서 `CLOVA_OCR_SECRET`, `CLOVA_OCR_INVOKE_URL`(CLOVA 콘솔의 General 도메인 Invoke URL 전체), 선택으로 `RECEIPT_DAILY_LIMIT`을 추가합니다. CLI를 쓰면 `npx supabase secrets set NAME=값`입니다.
3. 함수를 배포합니다: `npx supabase login` → `npx supabase functions deploy verify-receipt --remote <프로젝트 ref>` (Windows PowerShell에서 `npx`가 막히면 `npx.cmd`로 실행)
4. 분석 로직 테스트: `node --test supabase/functions/verify-receipt/receipt_test.ts` (Deno가 있으면 `deno test supabase/functions/verify-receipt/`)

로컬에서 함수를 실행할 때는 `supabase/functions/.env.example`을 같은 폴더의 `.env`로 복사해 값을 넣습니다. 이 파일은 git에 올라가지 않습니다.

## 지도 좌표 보완

- `scripts/export-bath-geocoding-input.sql`로 좌표가 없는 시설의 인허가 ID와 기존 주소를 조회합니다. `scripts/review-curated-coordinate-candidates.sql`로 에디터 조사 시설과 인허가 후보의 주소, 좌표 보유 여부를 대조합니다. 두 파일은 SQL Editor에서 조회용으로 실행할 수 있습니다.
- 영구 저장용 좌표는 이용 조건이 확인된 원천 파일에서 확보합니다. [행정안전부 목욕장업 CSV](https://www.data.go.kr/data/15045082/fileData.do)의 원본 X/Y는 EPSG:5174입니다. 인허가 ID·시설명·주소를 대조한 뒤 EPSG:4326으로 변환하고 출처를 기록합니다. 건물 주소가 같은 에디터 조사 시설은 상호와 실제 입구도 확인합니다.
- `geocode-baths.mjs`의 카카오 조회는 단건 일치 여부만 출력합니다. 키는 현재 터미널의 `KAKAO_LOCAL_REST_API_KEY`에만 임시 설정하고 작업 후 제거합니다. `node scripts/geocode-baths.mjs <검토보고서.json> --lookup curated:ONGI-02` 형태로 실행합니다. 기존 출력 SQL의 오프라인 검토는 `node scripts/geocode-baths.mjs <입력.json> --audit <기존.sql> <새-보고서.json>`입니다.
- 카카오 응답 좌표를 Supabase에 적용하거나 커밋하지 않습니다. 이전 도구가 생성한 좌표 UPDATE SQL, API 응답, 검토용 임시 JSON도 저장소 밖에 둡니다. 앱 실행에 카카오 키를 추가할 필요는 없습니다.

## 예시 및 개발 중

`/detail`의 고정 상세, 방문 인증, 입장권, 쿠폰 및 사장님 화면은 시연용입니다. 실제 QR·위치 인증과 티켓 발급, 서버 쿠폰 검증, 시설 소유 권한·수정, 매거진 글쓰기·북마크, 연말 결산 집계와 공유는 개발 중입니다.
