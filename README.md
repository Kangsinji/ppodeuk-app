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

통합 검증 시 연결된 프로젝트의 공개 API에서 `records`를 조회할 수 없었고 익명 로그인이 비활성 상태였습니다. 서버 기록을 테스트하기 전에 테이블·정책과 인증 설정을 확인해야 합니다.

## 목욕바구니

마이의 내 목욕바구니와 목욕탕 상세의 바구니 챙기기는 이 기기에 저장한 준비물 목록을 함께 사용합니다. 챙겼는지 표시하는 체크는 방문 준비 중에만 유지됩니다.

## 예시 및 개발 중

`/detail`의 고정 상세, 방문 인증, 입장권, 쿠폰 및 사장님 화면은 시연용입니다. 실제 QR·위치 인증과 티켓 발급, 서버 쿠폰 검증, 시설 소유 권한·수정, 매거진 글쓰기·북마크, 연말 결산 집계와 공유는 개발 중입니다.
