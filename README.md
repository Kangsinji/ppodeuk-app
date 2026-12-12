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

## 목욕탕 상세 공개 정보 (영업 상태·업력·위생 등급)

인허가 목욕탕 상세(`src/app/bath-detail.tsx`)는 공공데이터만 사용하며, 정보가 없는 항목은 "확인 중"이라고 쓰지 않고 줄을 숨깁니다. 출처는 정보 카드 바로 아래에 항목별로 표시합니다.

| 항목 | 표시 | 데이터 |
|---|---|---|
| 영업 상태 | 영업중·휴업·폐업 배지와 정보 줄. 휴업·폐업은 안내 상자 표시 | `baths.status`, `closed_on`, `status_checked_on` (행정안전부 목욕장업 인허가) |
| 업력 | "2001년부터 · 26년째 (인허가 기준)" | `baths.licensed_year`. 그해를 1년째로 셉니다. 영업자가 바뀌어 새로 허가받으면 실제 역사보다 짧게 보일 수 있습니다. |
| 위생 등급 | "최우수 (녹색 등급) · 2025년 기준" | `baths.hygiene_*` (지자체 공중위생서비스평가 공공데이터). 기준 연도부터 3년이 지나면 숨깁니다. |

- 외부 바로가기(`src/services/bathLinks.ts`): **카카오맵**은 먼저 카카오맵 앱을 공식 URL Scheme(`kakaomap://search?q=상호&p=위도,경도`, 좌표 주변 검색)으로 열어 보고, 앱이 없어 실패하면 웹으로 엽니다. 웹은 좌표가 있으면 `map.kakao.com/link/map/상호,위도,경도`, 없으면 `link/search/상호 지역`입니다. 카카오 웹 페이지는 "앱으로 보기" 창을 띄우는데, 이건 카카오 페이지의 동작이라 앱에서 없앨 수 없습니다. **네이버 지도**는 `map.naver.com/p/search/상호 지역`, **전화**는 인허가 전화번호로 `tel:` 링크를 엽니다. API 키가 필요 없고 다른 서비스의 정보는 저장하지 않습니다. 링크를 만들 수 없는 버튼(전화번호 없음 등)과 폐업한 곳의 바로가기는 숨깁니다. 카카오 로컬 API 결과는 저장하지 말고 실시간으로만 쓰라는 정책이 있어서, 장소 ID를 저장하려면 카카오에 먼저 확인합니다.
- 폐업한 곳은 검색·개수·지도(`bathService.ts`의 `bathQuery`)에서 제외합니다. 즐겨찾기나 내 후기에서 들어올 수 있도록 상세 화면은 열리지만, 위치 방문 인증과 새 후기 작성 버튼은 숨기고 기존 후기는 보여 줍니다.
- `022_bath_status_hygiene.sql`을 적용해야 새 칼럼이 생깁니다. 적용 전에는 새 항목이 보이지 않을 뿐 기존 화면은 그대로 동작합니다. 이 마이그레이션은 dev DB에서 글자가 깨진 상태값 1건(`여주참숯`)을 `영업중`으로 고친 후 값 규칙을 추가합니다.

### 영업 상태 갱신

1. 공공데이터포털에서 행정안전부 목욕장업 인허가 전국 CSV를 내려받아 `data/raw/`에 둡니다. 원본은 용량이 커서 git에 올리지 않습니다.
2. 프로젝트 폴더에서 실행합니다. `--checked-on`에는 데이터 기준일을 적습니다.
   ```bash
   python scripts/update_bath_status.py data/raw/목욕장업.csv --checked-on 2026-12-10
   ```
3. 앱 목욕탕 ID(`PB-` + 관리번호)로 맞춥니다. 관리번호가 절반 이상 맞지 않으면 다른 파일로 보고 SQL을 만들지 않습니다.
4. `supabase/updates/bath_status_<기준일>.sql`과 확인용 CSV가 생깁니다. 확인용 CSV에는 판단을 보류한 상태(취소/말소… 중 상세 상태 없음, 전출 등), 앱에 없는 영업 중인 곳, 상호가 바뀐 곳이 있습니다. 앱에 없는 곳은 추가하지 않습니다.
5. 팀과 공유한 후 Supabase SQL Editor에서 SQL을 실행합니다.

### 위생 등급 매칭

1. 지자체 공중위생서비스평가 결과 CSV를 `data/hygiene/`에 두고, `data/hygiene/sources.csv`에 파일마다 `file,area,source,year,url,grade`를 한 줄씩 적습니다. `area`는 `서울 강남구`처럼 시도와 시군구를 적으며, 그 지역 안의 목욕탕하고만 비교합니다. `year`에는 공공데이터포털의 '데이터 기준일자' 연도를 적습니다. 평가 연도가 없는 파일이 많아서 짐작하지 않고, 앱에는 "○○년 기준"(그때 공개 자료에 그 등급이었음)으로 표시합니다. 파일 안에 평가연도·평가연월 칼럼이 있으면 그 값을 씁니다. 목욕장업 행이 없는 파일(미용·이용업만 있는 파일)은 넣지 않습니다. `grade`는 보통 비워 두고, '최우수업소 명단'처럼 파일에 등급 칼럼이 없을 때만 그 등급을 적습니다.
   - 2026-12 조사 기준, 공공데이터포털에서 목욕장업 등급을 찾을 수 있는 곳은 11개 지역(대구 북구·서구·달서구, 인천 남동구, 부산 연제구·강서구, 울산, 광주 남구, 강원 원주시·영월군, 서울 금천구)입니다. 전국 통합 자료는 없고, 다른 지자체 파일은 미용·이용업만 있거나 음식점 위생등급이라 쓰지 않았습니다.
   - 구청·시청 홈페이지와 새올 전자민원(`eminwon.<시군구>.go.kr`) 고시·공고에 공표한 결과도 씁니다. 이때 `url`에는 공표한 페이지 주소를 적고, **영업자 이름·전화번호 같은 개인정보 칼럼은 빼고** 업소명·주소·등급·평가연도만 저장합니다.
   - 2026-12-12 기준 187개 파일, 3,331곳(영업 중 5,765곳 중)입니다. 대부분 2024·2026년 평가이고, 2023년보다 오래된 자료는 넣지 않습니다(앱은 3년이 지난 등급을 숨깁니다).
   - 결과를 찾지 못한 곳(2024년 이후 목욕장업 결과가 온라인에 없거나 업소 수만 공개): 서울 마포·영등포·은평·구로·노원·중랑, 경기 고양·성남·광주·여주·가평·연천·과천, 인천 서해·검단·연수·부평·강화·계양·옹진, 부산 기장, 대구 남구·중구, 충북 청주·충주·음성·단양·보은·괴산, 충남 논산·서산·청양·태안·서천·금산, 대전 동구·대덕, 전북 정읍·김제·남원·고창 등, 전남 나주·담양·무안 등, 경북 영덕·영양·봉화·울릉, 경남 고성·의령.
   - 최우수(녹색) 업소만 공표한 곳(예: 서울 서초·광진·동작·강동, 대구 달서·수성·동구, 경북 경주·문경)은 나머지 업소에 등급이 없습니다. 같은 지역의 2024년 전체 목록이 있으면 함께 넣고, 업소마다 가장 최근 연도의 등급을 씁니다.
   - 이용 조건 확인 필요: "자유이용 불가"·"자유이용 허락표시 적용 안함"은 부산 해운대구, 대구 달서구(2026 공지), 경기 부천, 충남 당진(2026)입니다. 공공누리 제4유형(출처표시·상업적 이용금지·변경금지)은 전북 군산·전주·익산, 광주 북구·동구, 서울 중구·관악·성북·동작·도봉·금천, 경기 의정부·의왕, 충북 제천·진천·옥천, 대전 서구·유성, 강원 양양, 경북 영천입니다. 서울 강남구는 "ALL RIGHTS RESERVED"입니다. 앱은 업소명과 등급이라는 사실만 쓰고 출처를 표시하지만, 상업적으로 출시할 때는 다시 확인하고 필요하면 `sources.csv`에서 해당 줄을 빼고 SQL을 다시 만듭니다.
   - 공고에 주소가 없으면 같은 지자체의 공식 업소 현황이나 앱의 인허가 데이터에서 같은 상호의 주소를 붙이고 `source`에 적었습니다(창원, 순천 2026, 당진, 곡성, 태백 등). 성주군 공고는 한글 '배포용' 문서라서 보호를 풀고 업소명·등급만 옮겼습니다.
2. 프로젝트 폴더에서 `python scripts/match_hygiene.py`를 실행합니다.
3. 주소(도로명+건물번호 또는 동+지번)와 상호가 모두 맞는 곳이 한 곳일 때만 자동으로 확정합니다. 주소만 맞음, 상호만 맞음, 후보 여러 곳, 후보 없음은 `data/hygiene/review.csv`에만 남기고 앱에는 표시하지 않습니다.
4. 사람이 확인한 결과는 `data/hygiene/overrides.csv`에 `name,address,bath_id`로 적습니다. `name`과 `address`는 `review.csv`의 값을 그대로 복사하고, 맞추지 않을 업소는 `bath_id`를 `-`로 적습니다. 다시 실행하면 반영됩니다.
5. `supabase/updates/hygiene_<날짜>.sql`을 팀과 공유한 후 SQL Editor에서 실행합니다.

스크립트 테스트: `python -m unittest discover -s scripts -p "test_*.py"`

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

- 에디터 조사 13곳(ONGI-01~13)의 위치 인증·지도 좌표는 `src/services/visitProximity.ts`의 `curatedVisitPoints`에 있습니다. 도로명 주소(도로명+건물번호)가 같은 인허가 목욕탕의 `baths` 좌표를 옮긴 값이고, 주석에 대조한 인허가 ID를 적었습니다(2026-12-12). 목욕탕 상세의 "위치로 방문 인증" 버튼은 이 좌표가 있는 에디터 목욕탕에도 보입니다.
- `scripts/export-bath-geocoding-input.sql`로 좌표가 없는 시설의 인허가 ID와 기존 주소를 조회합니다. `scripts/review-curated-coordinate-candidates.sql`로 에디터 조사 시설과 인허가 후보의 주소, 좌표 보유 여부를 대조합니다. 두 파일은 SQL Editor에서 조회용으로 실행할 수 있습니다.
- 영구 저장용 좌표는 이용 조건이 확인된 원천 파일에서 확보합니다. [행정안전부 목욕장업 CSV](https://www.data.go.kr/data/15045082/fileData.do)의 원본 X/Y는 EPSG:5174입니다. 인허가 ID·시설명·주소를 대조한 뒤 EPSG:4326으로 변환하고 출처를 기록합니다. 건물 주소가 같은 에디터 조사 시설은 상호와 실제 입구도 확인합니다.
- `geocode-baths.mjs`의 카카오 조회는 단건 일치 여부만 출력합니다. 키는 현재 터미널의 `KAKAO_LOCAL_REST_API_KEY`에만 임시 설정하고 작업 후 제거합니다. `node scripts/geocode-baths.mjs <검토보고서.json> --lookup curated:ONGI-02` 형태로 실행합니다. 기존 출력 SQL의 오프라인 검토는 `node scripts/geocode-baths.mjs <입력.json> --audit <기존.sql> <새-보고서.json>`입니다.
- 카카오 응답 좌표를 Supabase에 적용하거나 커밋하지 않습니다. 이전 도구가 생성한 좌표 UPDATE SQL, API 응답, 검토용 임시 JSON도 저장소 밖에 둡니다. 앱 실행에 카카오 키를 추가할 필요는 없습니다.

## 예시 및 개발 중

`/detail`의 고정 상세, 방문 인증, 입장권, 쿠폰 및 사장님 화면은 시연용입니다. 실제 QR·위치 인증과 티켓 발급, 서버 쿠폰 검증, 시설 소유 권한·수정, 매거진 글쓰기·북마크, 연말 결산 집계와 공유는 개발 중입니다.
