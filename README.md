# 뽀득 (ppodeuk-app)

목욕 진심러의 기록 앱. 디자인 프로토타입 20개 화면을 Expo(React Native)로 옮긴 프론트엔드 시작 프로젝트예요.

- Expo SDK 58 · Expo Router · TypeScript
- 기준 문서: 개발 전달 문서 https://claude.ai/artifact/B6NhFarFkiGqCjDQiFeMak
- 디자인 원본: 디자인 캔버스 https://claude.ai/artifact/9KzeAfCt5QYyG4EZmdWfdc

## 휴대폰에서 바로 보기 (Expo Go)

1. 컴퓨터에 Node.js LTS를 설치해요. (https://nodejs.org)
2. 휴대폰에 **Expo Go** 앱을 설치해요. (앱스토어 / 플레이스토어)
3. VS Code로 이 폴더를 열고, 터미널(Ctrl + `)에서:

```
npm install
npx expo start
```

4. 터미널에 QR 코드가 나오면
   - iPhone: 기본 카메라로 QR을 찍어요.
   - Android: Expo Go 앱의 "Scan QR code"로 찍어요.
5. **컴퓨터와 휴대폰이 같은 와이파이**여야 해요. 회사·학교 와이파이에서 연결이 안 되면 `npx expo start --tunnel` 로 실행해요.

처음 열 때는 한글 글꼴(약 24MB)을 받느라 조금 걸려요. 그다음부터는 빨라요.

> Expo Go는 최신 SDK만 지원해요. Expo Go에서 "SDK 버전이 맞지 않는다"고 나오면 `npx expo install expo@latest --fix` 후 다시 실행하세요.

## 화면 둘러보기

앱은 01 온보딩에서 시작해요. 하단 메뉴 **마이 → 전체 화면 목록 (개발용)** 에서 20개 화면으로 바로 갈 수 있고, **마이 → 사장님 모드로 보기** 로 사장님 화면에 들어가요.

| 번호 | 화면 | 파일 |
| --- | --- | --- |
| 01 | 취향 온보딩 | `src/app/index.tsx` |
| 02 | 홈 | `src/app/home.tsx` |
| 02-B | 전국 목욕탕 검색 (실제 데이터) | `src/app/search.tsx` |
| 03 | 목욕탕 상세 | `src/app/detail.tsx` |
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
| 17 | 사장님 홈 | `src/app/owner/index.tsx` |
| 18 | 가게 정보 수정 | `src/app/owner/edit.tsx` |
| 19 | 쿠폰 설정 | `src/app/owner/coupon.tsx` |

## 폴더 구조

```
src/
  app/          화면 (파일 하나 = 화면 하나, Expo Router)
  components/   공통 UI
    ui.tsx        글자(T), 버튼, 칩, 카드, 타일 무늬, 화면 틀
    Blob.tsx      뽀득이 캐릭터, 기분 표정(MoodFace)
    BottomNav.tsx 하단 메뉴 (탐색 / 아카이브 / ＋기록 / 매거진 / 마이)
    MoodPicker.tsx 기분 5단계 선택, 세그먼트 버튼
    Basket.tsx    목욕바구니 일러스트
    OwnerNav.tsx  사장님 모드 하단 탭
  theme/        색·글꼴·모서리 값 (디자인 기준과 같음)
  data/
    baths.json    영업 중 목욕탕 5,765곳 + 에디터 조사 13곳 (가까운 역 포함)
    baths.ts      검색용 데이터 도구
    records.ts    아카이브 예시 기록
```

## 디자인을 바꿀 때

- **색·글꼴:** `src/theme/index.ts` 한 곳만 바꾸면 앱 전체에 반영돼요.
- **기분 표정:** 표정 디자인은 아직 수정 중이에요. 확정되면 `src/components/Blob.tsx`의 `MoodFace`만 바꾸면 기록·캘린더 화면에 모두 반영돼요.
- **캐릭터·아이콘:** 지금은 코드로 그린 방울(react-native-svg)이에요. 3D 이미지가 나오면 `assets/`에 넣고 `Blob`을 이미지로 바꾸면 돼요.

## 지금 상태 (프론트엔드 시작점)

- 화면, 이동, 화면 안의 동작(칩 선택, 필터, 쿠폰 코드 입력 등)은 다 작동해요.
- 검색(02-B)만 실제 데이터로 돌아가고, 나머지 화면의 목욕탕·기록·숫자는 예시예요.
- 로그인, 서버, 저장은 아직 없어요. 새로 열면 처음 상태로 돌아가요.
- 백엔드에서 붙일 것: 계정, 기록 저장, 방문 인증(QR·위치), 쿠폰 코드 서버 검증, 사장님 정보 수정·제보 승인, 검색 API. 자세한 데이터 구조는 개발 전달 문서의 "데이터 구조"를 참고하세요.

## 명령어

```
npm install          # 처음 한 번
npx expo start       # 개발 서버 + QR
npm run typecheck    # 타입 검사
```

데이터 출처: 행정안전부 목욕장업 인허가(공공데이터포털), 국가철도공단 전국도시철도역사정보표준데이터.
