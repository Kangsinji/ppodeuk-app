# 뽀득 개발 전달 패키지

기능·데이터·정책의 기준은 **개발 전달 문서**(https://claude.ai/artifact/B6NhFarFkiGqCjDQiFeMak)예요.
이 폴더는 그 문서를 확인하기 위한 데이터와 참고용 코드예요.

- 모바일 프로토타입: https://claude.ai/artifact/Fj3uoN1iYHaEWMo93VnVhm
- 디자인 캔버스: https://claude.ai/artifact/9KzeAfCt5QYyG4EZmdWfdc (기획팀이 공유를 켜야 열림)

## 폴더

| 경로 | 내용 |
| --- | --- |
| `data/ONGI_facility_data_original.xlsx` | 팀이 만든 시설 데이터 원본 (영업 5,766곳, 폐업 12,168곳, 큐레이션 13곳) |
| `data/ONGI_facility_data_with_stations.xlsx` | 원본에 "가까운 지하철역" 칸을 채운 버전 (1,958곳) |
| `data/subway_stations_20260630.xlsx` | 국가철도공단 전국 도시철도역사정보 (1,099개 역) |
| `data/stations_by_id.json` | 목욕탕 ID → [역 이름, 노선, 직선거리 m] |
| `data/baths.json` | 앱 검색용 데이터 (영업 중 5,765곳 + 큐레이션 13곳) |
| `scripts/match.py` | 지하철역 매칭: 원본 엑셀 + 역 파일 → 역 반영 엑셀, stations_by_id.json |
| `scripts/data.py` | 역 반영 엑셀 + stations_by_id.json → baths.json |
| `prototype/src/*.dc.html` | 화면 20개 소스 (템플릿 + 화면 로직) |
| `prototype/build.py`, `shell.html` | 화면을 한 장짜리 페이지로 묶는 빌드 |
| `prototype/index.html` | 빌드 결과물 |

## 실행

Python 3와 `openpyxl`이 필요해요. 모든 명령은 이 폴더(README가 있는 곳)에서 실행해요.

```
pip install openpyxl
python scripts/match.py      # 지하철역 매칭
python scripts/data.py       # 검색용 JSON 생성
python prototype/build.py    # 프로토타입 빌드
cp data/baths.json prototype/
cd prototype && python -m http.server 8000
```

브라우저에서 `http://localhost:8000/#Home` 을 열면 돼요. 검색 데이터는 `fetch`로 불러오기 때문에 파일을 더블클릭해 열면 검색이 작동하지 않아요.

## baths.json 형식

`baths` 배열의 한 항목:
`[이름, 시도(줄임), 시군구, 업종 번호, 인허가 연도, 주소, 전화, 발한실(1/0), [가까운 역, 노선, 거리 m] 또는 null]`

업종 번호는 `types` 배열의 순서예요 (0 동네 목욕탕, 1 사우나, 2 사우나·찜질방, 3 헬스장 사우나, 4 한증막, 5 호텔 사우나).

## 주의

- 프로토타입 코드는 동작을 보여주기 위한 참고용이에요. 로그인·서버·저장이 없고, 검색 외 화면의 목욕탕과 숫자는 예시예요.
- 도보 시간은 직선거리 × 1.25 ÷ 분당 67m로 계산한 어림값이에요. 실제 앱에서는 지도 API 경로로 바꿔 주세요.
- 출처: 행정안전부 목욕장업 인허가(공공데이터포털), 국가철도공단 전국도시철도역사정보표준데이터.
