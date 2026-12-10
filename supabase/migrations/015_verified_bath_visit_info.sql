-- Source snapshots checked 2026-12-11. Dataset sources are embedded per venue.
begin;

alter table public.baths add column if not exists visit_info jsonb;
alter table public.curated_baths add column if not exists visit_info_sources jsonb;

update public.baths as bath
set visit_info = source.info
from jsonb_each($public_visits${
  "PB-3000000-202-1989-00457": {
    "name": "쉐레이 암반수사우나",
    "address": "진흥로 432",
    "checkedOn": "2026-12-11",
    "price": "대인 12,000원 / 초등학생 미만 6,000원",
    "hours": "05:00–20:00 · 입장 마감 19:00",
    "sources": [
      {
        "label": "쉐레이 업체 안내",
        "url": "https://www.daangn.com/kr/local-profile/%EC%89%90%EB%A0%88%EC%9D%B4%EC%95%94%EB%B0%98%EC%88%98%EC%82%AC%EC%9A%B0%EB%82%98-gtq4aoh1zmvr/"
      },
      {
        "label": "2026년 12월 방문 안내",
        "url": "https://www.discovergoodlife.com/article/travel/tour-korea/2026/12/01/20261201500075"
      }
    ],
    "holiday": "매주 화요일(2026.12.2 보도 기준)"
  },
  "PB-3010000-202-2010-00003": {
    "name": "(주)스파렉스",
    "address": "장충단로 247",
    "checkedOn": "2026-12-11",
    "price": "주간 대인 14,000 / 야간 대인 16,000 (찜질복 포함). 짐 보관 후 외출 20,000",
    "hours": "24시간",
    "sources": [
      {
        "label": "굿모닝시티점 이용 안내",
        "url": "https://onsenpick.com/korea/sparex-goodmorning-city/"
      }
    ],
    "holiday": "연중무휴"
  },
  "PB-3040000-202-1981-00077": {
    "name": "진아보석사우나",
    "address": "자양로15길 109",
    "checkedOn": "2026-12-11",
    "price": "목욕료 8,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=11030"
      }
    ]
  },
  "PB-3040000-202-2005-00001": {
    "name": "강변스파랜드 24시 불가마",
    "address": "구의강변로 45",
    "checkedOn": "2026-12-11",
    "hours": "24시간",
    "holiday": "연중무휴",
    "sources": [
      {
        "label": "서울관광재단",
        "url": "https://korean.visitseoul.net/entertainment/%EA%B0%95%EB%B3%80-%EC%8A%A4%ED%8C%8C%EB%9E%9C%EB%93%9C-KR/KOP009576"
      }
    ]
  },
  "PB-3040000-202-2005-00003": {
    "name": "우리유황온천",
    "address": "자양로5길 33",
    "checkedOn": "2026-12-11",
    "price": "성인 평일 13,000원 · 주말·공휴일 15,000원 / 소인(2~7세) 9,000원",
    "hours": "05:30–21:00",
    "sources": [
      {
        "label": "업체 게시 요금 확인",
        "url": "https://haessa.kr/places/17780383-9570-5b17-8bab-423f3d2ce24c"
      },
      {
        "label": "서울관광재단",
        "url": "https://korean.visitseoul.net/attractions/%EC%9A%B0%EB%A6%AC%EC%9C%A0%ED%99%A9%EC%98%A8%EC%B2%9C/KOP028035"
      }
    ],
    "holiday": "월~일 운영 · 임시 휴무는 업장 공지 참조"
  },
  "PB-3060000-202-1994-00275": {
    "name": "호계대중탕",
    "address": "봉화산로56길 153",
    "checkedOn": "2026-12-11",
    "price": "목욕료(성인) 8,500원",
    "hours": "매일 05:00-19:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=997"
      }
    ]
  },
  "PB-3070000-202-1969-00308": {
    "name": "서림탕",
    "address": "보국문로 151",
    "checkedOn": "2026-12-11",
    "price": "목욕비(성인) 8,500원 · 목욕비(소인) 6,000원",
    "hours": "5시~16시 (매주 화요일 휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16966"
      }
    ]
  },
  "PB-3080000-202-2001-00011": {
    "name": "아쿠아산소사우나",
    "address": "한천로 1131",
    "checkedOn": "2026-12-11",
    "price": "목욕료 10,000원",
    "hours": "05:00 ~ 09:00(여탕) 05:00 ` 10:00(남탕)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=112"
      }
    ]
  },
  "PB-3150000-202-1990-00004": {
    "name": "정수",
    "address": "화곡로44나길 65",
    "checkedOn": "2026-12-11",
    "price": "목욕료 8,000원 · 남탕세신료 15,000원 · 성인 목욕료 8,000원 · 어린이목욕료 4,000원 · 여탕 세신료 25,000원",
    "hours": "05:30~18:30 매주 목요일 정기휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=132"
      }
    ]
  },
  "PB-3150000-202-1999-00020": {
    "name": "대원",
    "address": "화곡로21길 78",
    "checkedOn": "2026-12-11",
    "price": "대인 9,000원 · 소인(6세이하) 5,000원",
    "hours": "영업시간: 매일 05:00-18:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=15685"
      }
    ]
  },
  "PB-3180000-202-2015-00004": {
    "name": "동남사우나",
    "address": "영등포로37길 4",
    "checkedOn": "2026-12-11",
    "price": "목욕 8,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=13228"
      }
    ]
  },
  "PB-3190000-202-2024-00002": {
    "name": "솔로사우나_레포 노량진점",
    "address": "노들로2길 7",
    "checkedOn": "2026-12-11",
    "price": "1인 60분 45,000원부터 · 1인 90분 55,000원부터 / 2인 가족탕 100분 120,000원부터",
    "hours": "09:00 시작 (예약제, 마감은 예약 시간표 확인)",
    "holiday": "매월 둘째·넷째 월요일",
    "sources": [
      {
        "label": "레포 노량진점 업체 안내",
        "url": "https://www.daangn.com/kr/local-profile/%EC%86%94%EB%A1%9C%EC%82%AC%EC%9A%B0%EB%82%98%EB%A0%88%ED%8F%AC-%EB%85%B8%EB%9F%89%EC%A7%84%EC%A0%90-kmkc5iebuf76/"
      }
    ]
  },
  "PB-3200000-202-1999-00474": {
    "name": "현대그린사우나",
    "address": "신림로29길 3-20",
    "checkedOn": "2026-12-11",
    "price": "목욕(대인) 10,000원 · 목욕(소인) 7,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16363"
      }
    ]
  },
  "PB-3200000-202-2015-00001": {
    "name": "공단사우나",
    "address": "시흥대로 578",
    "checkedOn": "2026-12-11",
    "price": "목욕료 7,000원",
    "hours": "영업시간 23:00에 영업 종료 23시 0분에 영업 종료 매일 06:00 - 23:00 - 저녁 9시까지 입실",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=168"
      }
    ]
  },
  "PB-3220000-202-2007-00007": {
    "name": "더프리마스파",
    "address": "도산대로102길 10",
    "checkedOn": "2026-12-11",
    "price": "입욕 주간 28,000 / 야간 35,000 / 입욕+피트니스 41,000",
    "hours": "24시간 표기, 여성 사우나는 자정 마감",
    "sources": [
      {
        "label": "네이버 플레이스",
        "url": "https://map.naver.com/p/entry/place/1432696933"
      },
      {
        "label": "프리마스파 요금 안내",
        "url": "https://gangnamfinds.com/ko/place/peurimaseupa"
      }
    ],
    "holiday": "연중무휴 (표기)"
  },
  "PB-3220000-202-2026-00001": {
    "name": "시수하우스",
    "address": "논현로155길 37",
    "checkedOn": "2026-12-11",
    "price": "예약제 · 베이직 스파 90분 79,000원 / 딥 스파 110분 89,000원 / 리커버리 90분 109,000원",
    "hours": "11:00–21:45 · 사전 예약",
    "sources": [
      {
        "label": "시수하우스 공식 예약 안내",
        "url": "https://reserve.sisu.house/payment-policy?lang=ko"
      },
      {
        "label": "운영시간 안내",
        "url": "https://haessa.kr/places/49e3c64b-21fa-5714-b141-c5995bc52aef"
      }
    ],
    "holiday": "매주 화요일"
  },
  "PB-3230000-202-2017-00001": {
    "name": "워터킹덤 워터파크 & 스파",
    "address": "송파대로 111",
    "checkedOn": "2026-12-11",
    "hours": "사우나 07:00~23:00 · 찜질방 07:00~22:00 · 워터파크 10:00~18:00",
    "holiday": "매월 마지막 수요일 전 시설 휴장 / 워터파크는 매주 화·수 휴장",
    "sources": [
      {
        "label": "서울관광재단",
        "url": "https://korean.visitseoul.net/jamsil/ParkHabio-WaterKingdom/KOP0jakmu"
      }
    ]
  },
  "PB-3250000-202-1970-00004": {
    "name": "영주목욕탕",
    "address": "동영로 77-1",
    "checkedOn": "2026-12-11",
    "price": "일반 8,000원 · 경로 7,500원 · 세신 15,000원",
    "hours": "05:00~18:00 (매주화요일휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=19456"
      }
    ]
  },
  "PB-3260000-202-1973-00491": {
    "name": "대영탕",
    "address": "구덕로132번길 9",
    "checkedOn": "2026-12-11",
    "price": "대인 8,000원 · 소인 6,000원",
    "hours": "5:00-18:00 화요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1388"
      }
    ]
  },
  "PB-3280000-202-1994-00044": {
    "name": "대륙탕",
    "address": "웃서발로 42",
    "checkedOn": "2026-12-11",
    "price": "목욕 대인 6,000원 · 목욕 소인 4,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=10030"
      }
    ]
  },
  "PB-3280000-202-2001-00005": {
    "name": "(주)태종대온천",
    "address": "태종로 808",
    "checkedOn": "2026-12-11",
    "hours": "24시간",
    "holiday": "연중무휴",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://access.visitkorea.or.kr/ms/detail_print.do?cotId=beea91a4-1bb5-4eb0-a466-72e8ed8a918e"
      }
    ]
  },
  "PB-3300000-202-1991-01498": {
    "name": "허심청",
    "address": "온천장로107번길 32",
    "checkedOn": "2026-12-11",
    "price": "대인 평일 15,000원 · 주말·공휴일 18,000원 / 초등학생 평일 11,000원 · 주말·공휴일 12,000원 / 미취학 7,000원",
    "hours": "온천 05:30~22:00 (입장 마감 21:30) / 찜질 06:30~21:00",
    "holiday": "연중무휴",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=86384"
      }
    ]
  },
  "PB-3320000-202-1986-00874": {
    "name": "아주탕",
    "address": "기찰로129번길 52",
    "checkedOn": "2026-12-11",
    "price": "대인 8,000원 · 소인 5,000원 · 대 7,500원 · 소 3,000원 · 초등학생이 5,000원",
    "hours": "매일05:00~18:30 정기휴무(매주화요일)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1287"
      }
    ]
  },
  "PB-3320000-202-2002-00004": {
    "name": "낙원탕",
    "address": "화명대로 86-8",
    "checkedOn": "2026-12-11",
    "price": "성인학생 9,000원 · 7세 미만 7,000원",
    "hours": "월~일 05:30~22:00 매달1,3번째 화요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1286"
      }
    ]
  },
  "PB-3330000-202-1992-00235": {
    "name": "정선탕",
    "address": "재반로64번길 28",
    "checkedOn": "2026-12-11",
    "price": "일목욕 7,000원",
    "hours": "금 05:00-22:00 토 05:00-22:00 일 05:00-22:00 월 05:00-22:00 화 정기휴무(매주화요일) 수 05:00-22:00 목 05:00-22:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1664"
      }
    ]
  },
  "PB-3330000-202-2006-00002": {
    "name": "해운대 온천센터",
    "address": "중동2로 16",
    "checkedOn": "2026-12-11",
    "hours": "목욕탕 04:00~23:55",
    "holiday": "매주 수요일 · 설·추석 연휴 · 점검일",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://access.visitkorea.or.kr/ms/detail.do?cotId=a53ff20e-ce45-480b-a7ea-ce1f483d2410"
      }
    ]
  },
  "PB-3330000-202-2009-00001": {
    "name": "신세계 센텀시티 스파랜드",
    "address": "센텀남대로 35",
    "checkedOn": "2026-12-11",
    "price": "성인 26,000원 · 학생 21,000원",
    "hours": "09:00~22:00 (입장 마감 21:00)",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=91626"
      }
    ]
  },
  "PB-3340000-202-1990-01231": {
    "name": "청수탕",
    "address": "다송로 13-2",
    "checkedOn": "2026-12-11",
    "price": "성인목욕비 8,000원 · 아동(7세이하) 목욕비 5,000원",
    "hours": "매주 수요일 휴무 월,화,목,금,토,일 05:00-20:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16590"
      }
    ]
  },
  "PB-3350000-202-1982-00935": {
    "name": "은하탕",
    "address": "서동중심로 13",
    "checkedOn": "2026-12-11",
    "price": "일반요금 8,000원 · 7세미만 6,000원",
    "hours": "영업시간 : 05:00 ~ 19:00(화요일 휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16508"
      }
    ]
  },
  "PB-3370000-202-2001-00486": {
    "name": "엘지탕",
    "address": "토곡로 17",
    "checkedOn": "2026-12-11",
    "price": "일반목욕비 8,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=19039"
      }
    ]
  },
  "PB-3380000-202-1985-00002": {
    "name": "청암탕",
    "address": "광남로48번길 8",
    "checkedOn": "2026-12-11",
    "price": "목욕료(성인) 7,000원 · 목욕료(소인) 4,000원",
    "hours": "5:00~20:00 매주 화요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1536"
      }
    ]
  },
  "PB-3380000-202-1989-00005": {
    "name": "망미탕",
    "address": "수미로41번길 17",
    "checkedOn": "2026-12-11",
    "price": "대인 8,000원 · 소인 6,000원",
    "hours": "05:00~18:00(화요일 휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=19444"
      }
    ]
  },
  "PB-3380000-202-1989-00009": {
    "name": "천지탕",
    "address": "수영로606번길 126",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 6,000원 · 목욕료(소인) 4,000원",
    "hours": "5:00~19:00 매주 화요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1535"
      }
    ]
  },
  "PB-3380000-202-2011-00002": {
    "name": "그린탕",
    "address": "광일로 49",
    "checkedOn": "2026-12-11",
    "price": "목욕료(성인) 8,000원 · 목욕료(유아7세이하) 5,000원 · 경로(65세이상) 6,500원",
    "hours": "04:30~20:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16427"
      }
    ]
  },
  "PB-3420000-202-2003-00010": {
    "name": "공산시티월드헬스사우나",
    "address": "동화천로77길 61",
    "checkedOn": "2026-12-11",
    "price": "사우나(소인) 4,000원 · 사우나(대인) 8,000원",
    "hours": "영업시간 : 05:00 ~ 22:00 (매일) 정기휴무 : 없음",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=20150"
      }
    ]
  },
  "PB-3440000-202-1975-00002": {
    "name": "천우탕",
    "address": "성당시장길 51",
    "checkedOn": "2026-12-11",
    "price": "목욕료 8,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=20570"
      }
    ]
  },
  "PB-3440000-202-1984-00004": {
    "name": "대흥목욕탕",
    "address": "두류공원로12길 30",
    "checkedOn": "2026-12-11",
    "price": "목욕료 8,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=20568"
      }
    ]
  },
  "PB-3460000-202-1997-00041": {
    "name": "신광탕",
    "address": "용학로30길 56",
    "checkedOn": "2026-12-11",
    "price": "일반대중탕(남여) 5,000원 · 일반대중탕(유아) 4,000원",
    "hours": "월~일 5:00~19:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1962"
      }
    ]
  },
  "PB-3460000-202-1999-00004": {
    "name": "원목욕탕",
    "address": "용학로 238",
    "checkedOn": "2026-12-11",
    "price": "남성 7,000원 · 여성 6,500원 · 아동(6세이하) 3,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=17147"
      }
    ]
  },
  "PB-3460000-202-1999-00005": {
    "name": "녹원사우나",
    "address": "무학로35길 29",
    "checkedOn": "2026-12-11",
    "price": "남성 7,500원 · 여성 7,000원 · 아동(5세미만) 5,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=17148"
      }
    ]
  },
  "PB-3460000-202-1999-00010": {
    "name": "청림탕",
    "address": "범어천로 135-7",
    "checkedOn": "2026-12-11",
    "price": "남성 7,000원 · 여성 7,000원 · 소인(7세미만) 5,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=17150"
      }
    ]
  },
  "PB-3460000-202-2014-00001": {
    "name": "황금목욕탕",
    "address": "청수로40길 90",
    "checkedOn": "2026-12-11",
    "price": "남성 7,000원 · 여성 7,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=17153"
      }
    ]
  },
  "PB-3470000-202-1997-00005": {
    "name": "태흥목욕탕",
    "address": "와룡로 233",
    "checkedOn": "2026-12-11",
    "price": "성인 목욕료 7,000원 · 아동 4,000원",
    "hours": "05:30~20:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1723"
      }
    ]
  },
  "PB-3470000-202-2006-00002": {
    "name": "록천목욕탕",
    "address": "월배로24길 66",
    "checkedOn": "2026-12-11",
    "price": "목욕료(남여) 6,000원 · 아동 3,000원",
    "hours": "05:00~20:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1722"
      }
    ]
  },
  "PB-3480000-202-2013-00001": {
    "name": "선샤인스포츠",
    "address": "대실역북로2길 8-6",
    "checkedOn": "2026-12-11",
    "price": "남 11,000원 · 여 10,000원 · 미취학아동 8,500원",
    "hours": "일 사우나05:30-21:00 헬스장 휴무 월 사우나05:30-22:00 헬스장06:00-21:30 화 사우나05:30-22:00 헬스장06:00-21:30 수 사우나05:30-22:00 헬스장06:00-21:30 목 사우나05:30-22:00 헬스장06:00-21:30 금 사우나05:30-22:00 헬스장06:00-21:30 토 사우나05:30-21:00 헬스장07:00-20:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=1830"
      }
    ]
  },
  "PB-3491000-202-2018-00002": {
    "name": "씨메르(CIMER) 사우나",
    "address": "영종해안남로321번길 186",
    "checkedOn": "2026-12-11",
    "hours": "찜질스파 10:00~21:00 (입장 마감 19:30)",
    "sources": [
      {
        "label": "파라다이스시티",
        "url": "https://www.p-city.com/front/faq?mCode=000005"
      }
    ]
  },
  "PB-3520000-202-2022-00001": {
    "name": "송해온",
    "address": "인천타워대로197번길 16",
    "checkedOn": "2026-12-11",
    "price": "성인 12,000원 · 소인(36개월~미취학) 5,000원 / 찜질복 2,000원 (소인 무료)",
    "hours": "사우나 06:00~22:00 · 찜질방 06:00~21:30",
    "holiday": "연중무휴 (시설 정비 별도 공지)",
    "sources": [
      {
        "label": "송해온",
        "url": "https://www.songhaeon.co.kr/"
      }
    ]
  },
  "PB-3530000-202-2001-00005": {
    "name": "서일대중사우나",
    "address": "용천로3번길 18",
    "checkedOn": "2026-12-11",
    "price": "목욕(대인) 9,000원",
    "hours": "- 05:30 ~ 19:00 (매주 월요일 정기휴무) - 여성 이용시간(06:00-19:00)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16238"
      }
    ]
  },
  "PB-3550000-202-2024-00001": {
    "name": "(주)와이제이개발 키위스파랜드",
    "address": "아나지로 306",
    "checkedOn": "2026-12-11",
    "hours": "24시간",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=56d5ea42-d622-4960-a68a-3589b8dacc53"
      }
    ]
  },
  "PB-3570000-202-2005-00002": {
    "name": "강화해수랜드",
    "address": "해안남로 13-12",
    "checkedOn": "2026-12-11",
    "hours": "24시간 (주간 05:00~20:30 · 야간 20:30~다음 날 05:00)",
    "holiday": "연중무휴",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=191215"
      }
    ]
  },
  "PB-3640000-202-1982-00001": {
    "name": "수정목욕탕",
    "address": "비래서로62번길 103",
    "checkedOn": "2026-12-11",
    "price": "목욕료 6,000원",
    "hours": "05:00 ~ 18:00 매주 수요일 정기휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2524"
      }
    ]
  },
  "PB-3690000-202-1998-00006": {
    "name": "뉴강남탕",
    "address": "당산4길 15",
    "checkedOn": "2026-12-11",
    "price": "대인 7,500원 · 소인 4,500원",
    "hours": "정기휴무(매주 수요일) 05:30 ~ 17:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2987"
      }
    ]
  },
  "PB-3730000-202-2008-00001": {
    "name": "범서온천지지워터피아",
    "address": "두동로 704",
    "checkedOn": "2026-12-11",
    "hours": "사우나 06:00~20:30 (입장 마감 20:00)",
    "sources": [
      {
        "label": "제휴 시설 이용 안내",
        "url": "https://www.wbc4u.com/center/detail?SSB_CD=SBAT17050011"
      }
    ]
  },
  "PB-3750000-202-1989-00003": {
    "name": "장안목욕탕",
    "address": "수원천로414번길 5",
    "checkedOn": "2026-12-11",
    "price": "일반(한증막 포함) 10,000원",
    "hours": "06:30~19:00 매주화요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16198"
      }
    ]
  },
  "PB-3750000-202-1994-00002": {
    "name": "성일사우나",
    "address": "경수대로973번길 13-20",
    "checkedOn": "2026-12-11",
    "price": "대인 9,000원 · 소인 7,000원",
    "hours": "5:30~19:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=3399"
      }
    ]
  },
  "PB-3750000-202-2008-00001": {
    "name": "동남사우나",
    "address": "영화로25번길 22",
    "checkedOn": "2026-12-11",
    "price": "목욕비 10,000원",
    "hours": "05:00~22:00 연중무휴",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=14020"
      }
    ]
  },
  "PB-3760000-202-1989-00002": {
    "name": "미영사우나",
    "address": "정조로 432",
    "checkedOn": "2026-12-11",
    "price": "목욕료 9,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=11033"
      }
    ]
  },
  "PB-3760000-202-2004-00004": {
    "name": "당수여성사우나",
    "address": "당진로15번길 56",
    "checkedOn": "2026-12-11",
    "price": "목욕료 8,000원",
    "hours": "06:00~18:00 (화요일 휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=3363"
      }
    ]
  },
  "PB-3760000-202-2008-00001": {
    "name": "주향불한증사우나",
    "address": "세지로 73",
    "checkedOn": "2026-12-11",
    "price": "성인1회(찜질복 대여료 포함) 11,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=14334"
      }
    ]
  },
  "PB-3770000-202-1996-00002": {
    "name": "원사우나",
    "address": "팔달문로139번길 11-4",
    "checkedOn": "2026-12-11",
    "price": "대인 9,000원 · 소인 7,000원",
    "hours": "05:00~18:00 매주 화요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16204"
      }
    ]
  },
  "PB-3770000-202-1997-00002": {
    "name": "우만목욕탕",
    "address": "팔달문로163번길 49",
    "checkedOn": "2026-12-11",
    "price": "대인 9,000원 · 소인 7,000원",
    "hours": "05:00~18:00 매주 화요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16202"
      }
    ]
  },
  "PB-3770000-202-2005-00003": {
    "name": "세븐힐여성전용사우나",
    "address": "중부대로 47",
    "checkedOn": "2026-12-11",
    "price": "일반 9,000원 · 소인 7,000원",
    "hours": "06:30~19:00 매주 수요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16205"
      }
    ]
  },
  "PB-3770000-202-2008-00002": {
    "name": "휴사우나",
    "address": "장다리로 276",
    "checkedOn": "2026-12-11",
    "price": "대인 9,000원 · 소인 7,000원 · 경로(만70세 이상) 8,000원",
    "hours": "05:30~20:00 매주 화요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16203"
      }
    ]
  },
  "PB-3790000-202-2001-00001": {
    "name": "태평탕",
    "address": "수정로73번길 16-22",
    "checkedOn": "2026-12-11",
    "price": "목욕비(성인) 9,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16771"
      }
    ]
  },
  "PB-3820000-202-1984-00002": {
    "name": "삼진탕",
    "address": "태평로 198",
    "checkedOn": "2026-12-11",
    "price": "목욕비 6,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=11034"
      }
    ]
  },
  "PB-3820000-202-1995-00004": {
    "name": "화인사우나",
    "address": "비우로 110",
    "checkedOn": "2026-12-11",
    "price": "목욕(대인) 6,000원 · 목욕(소인 4세미만) 5,000원",
    "hours": "일~화, 목~토 05:00~19:30 매주 수요일 정기휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=20599"
      }
    ]
  },
  "PB-3820000-202-2003-00003": {
    "name": "동호사우나",
    "address": "태평로 196",
    "checkedOn": "2026-12-11",
    "price": "목욕비 6,000원",
    "hours": "월~금 05:00 ~ 17:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=19504"
      }
    ]
  },
  "PB-3950000-202-2004-00001": {
    "name": "월드사우나",
    "address": "고양대로1315번길 86-18",
    "checkedOn": "2026-12-11",
    "price": "대인 10,000원 · 소인 7,000원",
    "hours": "5:30~18:00 영업 연중무휴",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=3063"
      }
    ]
  },
  "PB-3950000-202-2017-00003": {
    "name": "아쿠아필드 고양점",
    "address": "고양대로 1955",
    "checkedOn": "2026-12-11",
    "price": "찜질스파 대인 26,000원 · 소인 21,000원",
    "hours": "찜질스파 10:00~22:00",
    "sources": [
      {
        "label": "아쿠아필드",
        "url": "https://aquafield.co.kr/usage.html"
      }
    ]
  },
  "PB-4010000-202-2019-00002": {
    "name": "해수랜드",
    "address": "옥구상가1길 37",
    "checkedOn": "2026-12-11",
    "price": "사우나 8,000원 · 사우나(대인) 8,000원 · 사우나(소인) 7,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=3447"
      }
    ]
  },
  "PB-4040000-202-2016-00001": {
    "name": "아쿠아필드 하남",
    "address": "미사대로 750",
    "checkedOn": "2026-12-11",
    "price": "찜질스파 대인 26,000원 · 소인 21,000원",
    "hours": "찜질스파 10:00~22:00",
    "sources": [
      {
        "label": "아쿠아필드",
        "url": "https://aquafield.co.kr/usage.html"
      }
    ]
  },
  "PB-4050000-202-2026-00001": {
    "name": "사우나 고온",
    "address": "고기로 687-14",
    "checkedOn": "2026-12-11",
    "price": "테라스 프라이빗 전기 사우나(기본 3인·최대 4인) 198,000~248,000 / 코트야드 장작 사우나(최대 4인) 318,000~368,000. 4인 이용 시 추가 요금. 최저가는 3인 기준 1인 환산",
    "hours": "11:00–21:00 예약제 · 1회 2시간 30분",
    "sources": [
      {
        "label": "사우나 고온 공식 예약 판매",
        "url": "https://feverup.com/m/637976"
      },
      {
        "label": "운영시간 안내",
        "url": "https://onsenpick.com/korea/sauna-go-on/"
      }
    ],
    "holiday": "예약 달력의 운영일 기준"
  },
  "PB-4060000-202-2004-00001": {
    "name": "골드스파사우나",
    "address": "한마음1길 38",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인/주간) 10,000원 · 찜질요금(대인/주간) 12,000원",
    "hours": "24시간 영업 / 연중 무휴",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=19166"
      }
    ]
  },
  "PB-4060000-202-2019-00001": {
    "name": "네이처스파",
    "address": "교하로 677-20",
    "checkedOn": "2026-12-11",
    "price": "사우나 대인 13,000원 · 소인 9,000원 / 사우나+찜질 대인 18,000원 · 소인 12,000원 (최근 지도 안내 기준)",
    "hours": "상시 개방 (관광공사)",
    "sources": [
      {
        "label": "영업시간 · 한국관광공사",
        "url": "https://access.visitkorea.or.kr/ms/detail.do?cotId=8f1a15ab-cd3c-418e-b9e7-7caf8fa2c205"
      },
      {
        "label": "요금 · 지도 안내",
        "url": "https://onsenpick.com/korea/nature-spa/"
      }
    ],
    "holiday": "연중무휴"
  },
  "PB-4070000-202-2006-00001": {
    "name": "이천테르메덴목욕장",
    "address": "사실로 984",
    "checkedOn": "2026-12-11",
    "price": "온천 대욕장 18,000원 (2026.12.01~2027.03.01)",
    "hours": "대욕장 월~목 09:00~20:00 · 금~일·공휴일 09:00~22:00 (2026.12.01~2027.03.01)",
    "sources": [
      {
        "label": "테르메덴",
        "url": "https://termeden.com/poolspa_infomation_use.html"
      },
      {
        "label": "동계 안내 확인",
        "url": "https://trend.realestate-insight.com/icheon-termeden/"
      }
    ],
    "expiresAt": "2027-03-02T00:00:00+09:00"
  },
  "PB-4080000-202-2020-00002": {
    "name": "아쿠아필드",
    "address": "서동대로 3930",
    "checkedOn": "2026-12-11",
    "price": "찜질스파 대인 26,000원 · 소인 21,000원",
    "hours": "찜질스파 10:00~22:00",
    "sources": [
      {
        "label": "아쿠아필드",
        "url": "https://aquafield.co.kr/usage.html"
      }
    ]
  },
  "PB-4231000-202-2003-00005": {
    "name": "척산온천장",
    "address": "관광로 288",
    "checkedOn": "2026-12-11",
    "price": "온천욕 6세 이상 10,000원 · 6세 미만 7,000원",
    "hours": "06:00~20:00 (주말 마감은 시설에 문의)",
    "holiday": "연중무휴",
    "sources": [
      {
        "label": "속초모아",
        "url": "https://sokchomoa.com/places/cheoksan-oncheonjang"
      }
    ]
  },
  "PB-4231000-202-2003-00006": {
    "name": "척산온천휴양촌",
    "address": "관광로 327",
    "checkedOn": "2026-12-11",
    "price": "사우나+찜질방 대인 20,000원 · 소인(1~6세) 15,000원 / 사우나 단독 요금은 인상 안내가 있어 공식 요금표 확인",
    "hours": "사우나 05:30~20:00 (노천탕 19:00까지)",
    "sources": [
      {
        "label": "척산온천휴양촌 요금표",
        "url": "https://www.choksan.co.kr/default/reserve/cost_info.php"
      },
      {
        "label": "척산온천휴양촌 운영시간",
        "url": "https://www.choksan.co.kr/default/facility/facility02.php?ss=1"
      }
    ]
  },
  "PB-4351000-202-1993-00001": {
    "name": "오색그린야드호텔 대중온천탕,불가마",
    "address": "대청봉길 34",
    "checkedOn": "2026-12-11",
    "price": "복합온천 대인 18,000원 · 소인 13,000원 · 미취학 10,000원 / 복합온천+암반파동욕장 대인 28,000원",
    "hours": "일~목 06:00~22:00 · 금·토·연휴 06:00~23:00",
    "sources": [
      {
        "label": "오색그린야드호텔",
        "url": "https://www.greenyardhotel.com/spa/spa01.asp?mua=3&mub=1"
      }
    ]
  },
  "PB-4351000-202-2019-00001": {
    "name": "설해온천사우나",
    "address": "공항로 230",
    "checkedOn": "2026-12-11",
    "price": "온천사우나 대인 30,000원 · 소인 20,000원",
    "hours": "06:30~22:00 (입장 마감 21:30) / 화요일 09:00~12:00 정기 점검, 공휴일이면 수요일 점검",
    "sources": [
      {
        "label": "설해원",
        "url": "https://www.seolhaeone.com/mobile/hotspring/info.do"
      }
    ]
  },
  "PB-4400000-202-2013-00001": {
    "name": "해브9",
    "address": "금봉로 365",
    "checkedOn": "2026-12-11",
    "price": "사우나 단독 대인 15,000원 · 소인 10,000원 / 사우나+찜질방 대인 25,000원 · 소인 17,000원",
    "hours": "사우나 07:00~20:00 (주말 연장 운영은 당일 공식 시간표 확인)",
    "sources": [
      {
        "label": "포레스트 리솜",
        "url": "https://www.resom.co.kr/forest/theme/onmi_guide.asp"
      }
    ]
  },
  "PB-4520000-202-1978-00001": {
    "name": "파라다이스스파도고",
    "address": "도고온천로 176-1",
    "checkedOn": "2026-12-11",
    "price": "온천대욕장 13,000원 (2027.03.01까지 공시)",
    "hours": "온천대욕장 평일 08:00~20:00 · 주말 08:00~22:00 (12.17까지), 08:00~21:00 (2026.12.18~2027.03.01) / 매표 마감은 폐장 1시간 전",
    "holiday": "연중무휴 (보수 휴장 별도)",
    "sources": [
      {
        "label": "파라다이스 스파도고",
        "url": "https://www.paradisespa.co.kr/Guidance/ServiceTime.do?MM=201"
      }
    ],
    "expiresAt": "2027-03-02T00:00:00+09:00"
  },
  "PB-4520000-202-1992-00002": {
    "name": "(주)온양관광호텔대중탕",
    "address": "온천대로 1459",
    "checkedOn": "2026-12-11",
    "price": "대인 12,000원 · 소인 9,000원 · 경로(65세 이상) 10,000원",
    "hours": "일~금 06:00~20:00 (입장 마감 19:00) · 토 06:00~22:00 (입장 마감 21:00)",
    "holiday": "매월 셋째 화요일",
    "sources": [
      {
        "label": "온양관광호텔 안내 정리",
        "url": "https://onsenpick.com/korea/onyang-tourist-hotel-hot-spring/"
      }
    ]
  },
  "PB-4520000-202-2001-00002": {
    "name": "아산스파비스내목욕장",
    "address": "아산온천로157번길 67",
    "checkedOn": "2026-12-11",
    "price": "온천 대욕장·사우나 12,000원 (2026년 9~12월 공시)",
    "sources": [
      {
        "label": "아산스파비스",
        "url": "https://www.spavis.co.kr/reservation.guide.asp"
      }
    ],
    "expiresAt": "2027-01-01T00:00:00+09:00"
  },
  "PB-4520000-202-2012-00001": {
    "name": "온양온천랜드",
    "address": "삼동로28번길 46",
    "checkedOn": "2026-12-11",
    "price": "온천탕 대인 10,000원 · 소인 7,000원 / 찜질방 추가 평일 3,000원 · 주말 5,000원",
    "hours": "온천탕·찜질방 24시간 / 어린이온천 10:00~18:00",
    "sources": [
      {
        "label": "충청남도 문화관광",
        "url": "https://tour.chungnam.go.kr/prog/trsrcn/kor/sub02_01_02/view.do?trsrcnNo=874"
      },
      {
        "label": "한국관광공사 관광정보 요금표",
        "url": "https://www.koreatriptips.com/tourist-attractions/3046172.html"
      }
    ]
  },
  "PB-4610000-202-2005-00002": {
    "name": "스플라스리솜",
    "address": "온천단지3로 45-7",
    "checkedOn": "2026-12-11",
    "price": "온천사우나 대인 15,000원 · 소인 10,000원",
    "hours": "온천사우나 07:00~19:00 (시즌별 변동)",
    "sources": [
      {
        "label": "스플라스 리솜 요금",
        "url": "https://resom.co.kr/spa/water/usage_fee.asp"
      },
      {
        "label": "스플라스 리솜 운영시간",
        "url": "https://www.resom.co.kr/spa/water/guide.asp"
      }
    ]
  },
  "PB-4671000-202-1997-00002": {
    "name": "두꺼비대중탕",
    "address": "동팔마길 31",
    "checkedOn": "2026-12-11",
    "price": "성인 8,000원 · 소인(7세미만) 6,000원 · 소인(7세 미만) 5,000원",
    "hours": "월~일(매주 화요일 휴무) 03:00~17:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5176"
      }
    ]
  },
  "PB-4751000-202-2000-00001": {
    "name": "창명사우나",
    "address": "동동천변길 4",
    "checkedOn": "2026-12-11",
    "price": "소인 5,000원 · 대인 8,000원",
    "hours": "06:00~18:00 7~8월 휴무 설명절, 추석 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5382"
      }
    ]
  },
  "PB-5030000-202-1985-00003": {
    "name": "평화목욕탕",
    "address": "해병로307번길 31",
    "checkedOn": "2026-12-11",
    "price": "성인 5,000원 · 아동 4,000원",
    "hours": "6시~19시",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6318"
      }
    ]
  },
  "PB-5030000-202-1999-00002": {
    "name": "수양탕",
    "address": "양포항길 57",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 6,000원 · 목욕료(소인) 5,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=11036"
      }
    ]
  },
  "PB-5030000-202-2004-00007": {
    "name": "인덕오아시스온천",
    "address": "냉천로 82",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 7,000원 · 목욕료(소인) 5,000원",
    "hours": "금 05:30-22:00 토 05:30-22:00 일 05:30-22:00 월 05:30-22:00 화 05:30-22:00 수 05:30-22:00 목 05:30-22:00 매달1,3번째일요일정기휴무 -헬스휴무12/11,25/정기휴무12/5,12/19",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6317"
      }
    ]
  },
  "PB-5040000-202-1983-00003": {
    "name": "비너스사우나",
    "address": "양학천로 19-14",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 7,000원 · 목욕료(소인) 5,000원",
    "hours": "매일 06:00-20:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6421"
      }
    ]
  },
  "PB-5040000-202-2000-00004": {
    "name": "파라다이스유황천",
    "address": "초곡길 81",
    "checkedOn": "2026-12-11",
    "price": "성인목욕 7,000원 · 어린이목욕료 5,000원",
    "hours": "24시간영업 연중무휴 연중무휴 매일 00:00-24:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6422"
      }
    ]
  },
  "PB-5050000-202-1969-00002": {
    "name": "건천탕",
    "address": "건천2길 6",
    "checkedOn": "2026-12-11",
    "price": "대인 4,000원 · 소인 3,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=11037"
      }
    ]
  },
  "PB-5050000-202-1981-00002": {
    "name": "대성탕",
    "address": "공영주택길 18",
    "checkedOn": "2026-12-11",
    "price": "대인 6,000원 · 미취학아동 5,000원",
    "hours": "매주 수요일 휴무. 영업시간 05:00~오후6시30분",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=21040"
      }
    ]
  },
  "PB-5050000-202-1984-00002": {
    "name": "왕림탕",
    "address": "봉황로110번길 5-2",
    "checkedOn": "2026-12-11",
    "price": "대인 4,800원 · 소인 3,000원 · 20장 75,000원 · 30장 110,000원",
    "hours": "매일 05:00~20:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5952"
      }
    ]
  },
  "PB-5050000-202-2008-00003": {
    "name": "건강나라 사우나",
    "address": "단석로 2016-3",
    "checkedOn": "2026-12-11",
    "price": "목욕(대인) 5,000원 · 목욕(소인) 5,000원 · 성인찜질 10,000원 · 소인찜질 7,000원 · 회원찜질 3,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5950"
      }
    ]
  },
  "PB-5080000-202-2003-00012": {
    "name": "한신사우나",
    "address": "박정희로 483",
    "checkedOn": "2026-12-11",
    "price": "목욕요금(성인) 6,000원 · 목욕요금(아동) 3,000원 · 성인 5,000원 · 아동 3,000원",
    "hours": "5:30 ~ 18:00 후뮤일 : 매주 수요일",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5990"
      }
    ]
  },
  "PB-5080000-202-2003-00037": {
    "name": "궁전목욕탕",
    "address": "송정대로 102",
    "checkedOn": "2026-12-11",
    "price": "목욕요금(성인) 6,000원 · 목욕요금(아동) 2,000원 · 성인 5,000원 · 아동 2,000원",
    "hours": "금 05:00-20:00 토 05:00-20:00 일 05:00-20:00 월 05:00-20:00 화 05:00-20:00 수 05:00-20:00 목 정기휴무(매주목요일)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5989"
      }
    ]
  },
  "PB-5100000-202-1987-00002": {
    "name": "신녕장목욕탕",
    "address": "장수로 1663-1",
    "checkedOn": "2026-12-11",
    "price": "목욕료 7,500원 · 목욕료(미취학) 5,000원",
    "hours": "05:00-20:00 휴 무 일: 매월 1,3 째주 화요일",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6231"
      }
    ]
  },
  "PB-5120000-202-2001-00001": {
    "name": "문경종합온천",
    "address": "온천2길 24",
    "checkedOn": "2026-12-11",
    "price": "일반 9,000원 · 소인(4~7세) 7,000원 · 30인 이상 단체 8,000원",
    "hours": "06:00~20:00 (입장 마감 19:30)",
    "holiday": "연중무휴",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://access.visitkorea.or.kr/ms/detail.do?cotId=f13a0481-433d-49d4-8a29-a9612744be70"
      },
      {
        "label": "문경종합온천 요금 안내 정리",
        "url": "https://onsenpick.com/korea/mungyeong-hot-spring/"
      }
    ]
  },
  "PB-5180000-202-1998-00002": {
    "name": "야성목욕탕",
    "address": "남석2길 7",
    "checkedOn": "2026-12-11",
    "price": "목욕 6,000원",
    "hours": "05:30~20:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6172"
      }
    ]
  },
  "PB-5210000-202-2003-00001": {
    "name": "드림목욕탕",
    "address": "시장길 40",
    "checkedOn": "2026-12-11",
    "price": "사우나 6,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6142"
      }
    ]
  },
  "PB-5240000-202-1983-00001": {
    "name": "서울목욕탕",
    "address": "의양로 27",
    "checkedOn": "2026-12-11",
    "price": "목욕 6,000원",
    "hours": "목 05:00-20:00 금 05:00-20:00 토 05:00-20:00 일 05:00-20:00 월 05:00-20:00 화 05:00-20:00 수 정기휴무(매주수요일)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6081"
      }
    ]
  },
  "PB-5250000-202-1995-00001": {
    "name": "호텔덕구온천종합온천장",
    "address": "덕구온천로 924",
    "checkedOn": "2026-12-11",
    "price": "대온천장 대인 11,000원 · 소인 8,000원",
    "hours": "대온천장 06:00~22:00",
    "sources": [
      {
        "label": "덕구온천 요금 및 시간",
        "url": "https://www.dukgu.com/spa/rooms/"
      }
    ]
  },
  "PB-5310000-202-1993-00003": {
    "name": "녹수탕",
    "address": "상대로143번길 20",
    "checkedOn": "2026-12-11",
    "price": "목욕료 4,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=15387"
      }
    ]
  },
  "PB-5310000-202-1996-00007": {
    "name": "동궁탕",
    "address": "모덕로282번길 5-3",
    "checkedOn": "2026-12-11",
    "price": "목욕료 6,000원",
    "hours": "5:00~21:00 정기휴무(수요일)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6737"
      }
    ]
  },
  "PB-5310000-202-1996-00010": {
    "name": "우경목욕탕",
    "address": "도동로232번길 15",
    "checkedOn": "2026-12-11",
    "price": "목욕료 4,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=15396"
      }
    ]
  },
  "PB-5310000-202-1997-00004": {
    "name": "세심천탕",
    "address": "모덕로163번길 5",
    "checkedOn": "2026-12-11",
    "price": "목욕료 6,000원",
    "hours": "5:00~20:00 정기휴무(수요일)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6738"
      }
    ]
  },
  "PB-5350000-202-2000-00059": {
    "name": "백천탕",
    "address": "호계로438번길 25",
    "checkedOn": "2026-12-11",
    "price": "목욕 6,000원",
    "hours": "영업시간 05:00-19:30 매주 수요일 정기휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=20711"
      }
    ]
  },
  "PB-5350000-202-2003-00011": {
    "name": "청수탕",
    "address": "번화1로84번길 24",
    "checkedOn": "2026-12-11",
    "price": "성인 6,500원 · 유아 4,500원",
    "hours": "영업시간 05:00-22:00 연중무휴",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6563"
      }
    ]
  },
  "PB-5350000-202-2018-00003": {
    "name": "금호탕",
    "address": "분성로501번길 34",
    "checkedOn": "2026-12-11",
    "price": "목욕 7,000원 · 목욕(경로) 6,500원",
    "hours": "영업시간 04:00-19:00 매월 2, 4째주 목요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=21143"
      }
    ]
  },
  "PB-5390000-202-2015-00001": {
    "name": "대의사우나",
    "address": "대의로 67",
    "checkedOn": "2026-12-11",
    "price": "목욕비 4,000원 · 목욕비(65세이상) 3,000원",
    "hours": "영업시간: 05:00~ 17:00 , 매주 수요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=20251"
      }
    ]
  },
  "PB-5400000-202-1974-00001": {
    "name": "한흥탕",
    "address": "구성길 8-18",
    "checkedOn": "2026-12-11",
    "price": "목욕비 6,000원 · 목욕료 6,000원",
    "hours": "매일 05:30~21:00 휴무: 매 월 첫째 주 화요일 (단, 그 날이 장날일 경우 영업)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6876"
      }
    ]
  },
  "PB-5470000-202-1972-00001": {
    "name": "동아목욕탕",
    "address": "지산로 1482",
    "checkedOn": "2026-12-11",
    "price": "대인 4,000원 · 소인 2,000원",
    "hours": "금 05:00-20:00 토 05:00-20:00 일 05:00-20:00 월 정기휴무(매주월요일) 화 05:00-20:00 수 05:00-20:00 목 05:00-20:00 -설당일/추석당일은오전05시~오전10시까지영업합니다",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6529"
      }
    ]
  },
  "PB-5470000-202-1995-00001": {
    "name": "본사우나",
    "address": "가조가야로 1125",
    "checkedOn": "2026-12-11",
    "price": "대인 3,000원 · 소인 2,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=11038"
      }
    ]
  },
  "PB-5480000-202-1973-00002": {
    "name": "수성탕",
    "address": "삼가1로 84",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 6,000원 · 목욕료[소인(1~7세)] 4,000원 · 월목욕(1일 1회) 90,000원",
    "hours": "05:00 ~ 19:00 / 매주 화요일 정기휴일 / 공휴일 영업",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=15048"
      }
    ]
  },
  "PB-5480000-202-1973-00003": {
    "name": "행복한목욕탕",
    "address": "충효로 51-1",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 6,000원 · 소인(미취학아동) 4,000원 · 1개월 목욕(1일 1회 입장) 70,000원 · 회원권 20매 120,000원",
    "hours": "매일 오전 5시 ~ 오후 7시까지 매주 월요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6901"
      }
    ]
  },
  "PB-5480000-202-1977-00001": {
    "name": "중앙탕",
    "address": "삼가중앙2길 11",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 6,000원 · 목욕료(소인) 4,000원 · 월목욕(1일 1회) 90,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=17169"
      }
    ]
  },
  "PB-5480000-202-1985-00001": {
    "name": "동명탕",
    "address": "초계2길 7-4",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 7,000원 · 목욕료[소인(미취학아동)] 4,000원 · 월목욕(1일 1회) 90,000원 · 10회 이용권 65,000원",
    "hours": "05:00 ~ 19:00 / 매주 화요일 정기휴일 / 공휴일 영업",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=15047"
      }
    ]
  },
  "PB-5480000-202-1987-00002": {
    "name": "만수탕",
    "address": "중앙로 76-9",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 6,000원 · 목욕료[소인(미취학아동)] 4,000원 · 회원권 10매 55,000원 · 월목욕 75,000원",
    "hours": "매일 오전 5시 ~ 매일 오후 9시 ※ 매주 목요일 정기휴일",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=13305"
      }
    ]
  },
  "PB-5480000-202-1990-00001": {
    "name": "수림탕",
    "address": "초계중앙로 28-3",
    "checkedOn": "2026-12-11",
    "price": "목욕료(대인) 7,000원 · 소인(미취학 아동) 4,000원 · 월목욕(1일 1회) 90,000원 · 카드(10매) 55,000원",
    "hours": "매일 05:00~19:00 / 매주 월요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6900"
      }
    ]
  },
  "PB-5600000-202-1995-00004": {
    "name": "일동제일유황온천",
    "address": "화동로 1210",
    "checkedOn": "2026-12-11",
    "price": "대인 10,000원 · 소인(3~13세)·경로(65세 이상) 9,000원 / 09:00까지 조조 9,000원(공휴일 제외)",
    "hours": "06:00~18:30",
    "holiday": "연중무휴",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=96630"
      }
    ]
  },
  "PB-5600000-202-2010-00002": {
    "name": "스프링폴",
    "address": "청신로 571",
    "checkedOn": "2026-12-11",
    "price": "온천 일반 17,000원",
    "hours": "온천스파 08:00~18:00 (입장 마감 17:00)",
    "sources": [
      {
        "label": "포천시 문화관광",
        "url": "https://www.pocheon.go.kr/ktour/viewTursmResrceWeb.do?key=9685&resrceNo=203&sa2=CT011001"
      },
      {
        "label": "온천사우나 예약 안내",
        "url": "https://experiences.myrealtrip.com/products/6114854"
      }
    ]
  },
  "PB-5610000-202-2015-00002": {
    "name": "동아사우나",
    "address": "매여울로40번길 45",
    "checkedOn": "2026-12-11",
    "price": "일반 입욕비 10,000원",
    "hours": "매일 05:30~19:00 * 계절별 조율",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=3393"
      }
    ]
  },
  "PB-5670123-202-1963-00001": {
    "name": "마금산원탕보양온천",
    "address": "천주로 1167",
    "checkedOn": "2026-12-11",
    "hours": "대중온천 05:00~21:00",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=104811"
      }
    ]
  },
  "PB-5670184-202-2007-00002": {
    "name": "발리불소천",
    "address": "석전동16길 28",
    "checkedOn": "2026-12-11",
    "price": "목욕(대인) 7,000원 · 목욕(소인) 5,000원 · 월목욕 100,000원",
    "hours": "07:30~21:00 매주 토요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=6785"
      }
    ]
  },
  "PB-5680000-202-1988-00001": {
    "name": "당진목욕탕",
    "address": "당진시장북길 37-7",
    "checkedOn": "2026-12-11",
    "price": "성인목욕료 7,000원 · 아동목욕료 5,000원",
    "hours": "매일 04:00~22:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5078"
      }
    ]
  },
  "PB-5740000-202-2000-00001": {
    "name": "율암온천",
    "address": "온천로 434-14",
    "checkedOn": "2026-12-11",
    "hours": "06:00~21:00",
    "sources": [
      {
        "label": "화성시 문화관광",
        "url": "https://tour.hscity.go.kr/NEW/2exp/spa3.jsp"
      }
    ]
  },
  "PB-5785000-202-1970-00003": {
    "name": "수정사우나",
    "address": "공화북4길 9",
    "checkedOn": "2026-12-11",
    "price": "목욕비 8,000원",
    "hours": "5시 - 18시 30분",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5706"
      }
    ]
  },
  "PB-5785000-202-1988-00003": {
    "name": "봉강탕",
    "address": "봉강1길 15",
    "checkedOn": "2026-12-11",
    "price": "목욕비(성인) 8,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=14177"
      }
    ]
  },
  "PB-5785000-202-1994-00002": {
    "name": "장수한방사우나",
    "address": "허문정2길 12",
    "checkedOn": "2026-12-11",
    "price": "대인 6,000원 · 소인 5,000원 · 7세이하 3,500원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=17490"
      }
    ]
  },
  "PB-5785000-202-2019-00003": {
    "name": "동광탕",
    "address": "동문로 101",
    "checkedOn": "2026-12-11",
    "price": "목욕비 8,000원",
    "hours": "5시 - 17시",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5705"
      }
    ]
  },
  "PB-5795000-202-1989-00001": {
    "name": "나주온천",
    "address": "성북1길 18-1",
    "checkedOn": "2026-12-11",
    "price": "대인 7,000원 · 소인(미취학) 5,000원",
    "hours": "매일04:30~18:00 명절 휴무 7월말~8월초 내부수리(10일 휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5571"
      }
    ]
  },
  "PB-5800000-202-2003-00007": {
    "name": "유성사우나",
    "address": "호북길 8",
    "checkedOn": "2026-12-11",
    "price": "목욕 8,000원",
    "hours": "04:30~18;00 (둘째, 넷째주 화요일 휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5524"
      }
    ]
  },
  "PB-5800000-202-2003-00026": {
    "name": "백운쇼핑목욕탕",
    "address": "폭포사랑길 99",
    "checkedOn": "2026-12-11",
    "price": "목욕 5,000원",
    "hours": "05:30~21:00 (첫째주 화요일 휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5523"
      }
    ]
  },
  "PB-5805000-202-1986-00002": {
    "name": "호수탕",
    "address": "구성로194번길 7-1",
    "checkedOn": "2026-12-11",
    "price": "성인 4,000원",
    "hours": "월-토 04:30~16:00 / 일요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=13184"
      }
    ]
  },
  "PB-5805000-202-1991-00002": {
    "name": "명문탕",
    "address": "지원로 5",
    "checkedOn": "2026-12-11",
    "price": "목욕 6,000원",
    "hours": "5:00-22:00 연중무휴",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2247"
      }
    ]
  },
  "PB-5810000-202-1994-00037": {
    "name": "대흥민속",
    "address": "운천로 34",
    "checkedOn": "2026-12-11",
    "price": "성인 7,000원 · 아동 3,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=14042"
      }
    ]
  },
  "PB-5810000-202-2003-00016": {
    "name": "럭키탕",
    "address": "화운로 104",
    "checkedOn": "2026-12-11",
    "price": "성인 5,500원 · 아동 3,500원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=14040"
      }
    ]
  },
  "PB-5815000-202-1983-00003": {
    "name": "대창탕",
    "address": "월광길 43",
    "checkedOn": "2026-12-11",
    "price": "목욕료(성인) 4,000원",
    "hours": "05:00~18:30",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2329"
      }
    ]
  },
  "PB-5815000-202-1990-00005": {
    "name": "윤보석 사우나",
    "address": "봉선중앙로124번길 24",
    "checkedOn": "2026-12-11",
    "price": "대인 목욕료 7,000원",
    "hours": "05:30~18:00 / 화요일 휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=15328"
      }
    ]
  },
  "PB-5815000-202-1995-00009": {
    "name": "정우사우나",
    "address": "금화로422번길 41",
    "checkedOn": "2026-12-11",
    "price": "목욕료 7,000원",
    "hours": "04:30-18:00 정기휴무(매월 둘째,넷째 수요일)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2330"
      }
    ]
  },
  "PB-5820000-202-1988-00002": {
    "name": "부강온천",
    "address": "서방로 81",
    "checkedOn": "2026-12-11",
    "price": "목욕비 4,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=14000"
      }
    ]
  },
  "PB-5820000-202-1990-00009": {
    "name": "황금사우나",
    "address": "연양로 36",
    "checkedOn": "2026-12-11",
    "price": "목욕료 6,000원",
    "hours": "05:30~19:00 (매달 3번째 화요일 정기휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2369"
      }
    ]
  },
  "PB-5820000-202-1995-00005": {
    "name": "현대사우나",
    "address": "동문대로86번길 69-2",
    "checkedOn": "2026-12-11",
    "price": "목욕료 6,000원",
    "hours": "05:20~16:30 (매달 3번째 화요일 정기휴무)",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2368"
      }
    ]
  },
  "PB-5820000-202-1996-00002": {
    "name": "모닝",
    "address": "서방로81번길 38",
    "checkedOn": "2026-12-11",
    "price": "목욕비 4,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=14001"
      }
    ]
  },
  "PB-5820000-202-2007-00002": {
    "name": "일곡녹차사우나",
    "address": "일곡마을로 10-1",
    "checkedOn": "2026-12-11",
    "price": "목욕료 5,000원",
    "hours": "05:00~19:00",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2367"
      }
    ]
  },
  "PB-5825000-202-2000-00003": {
    "name": "하남민속대중탕",
    "address": "월곡산정로 96-21",
    "checkedOn": "2026-12-11",
    "price": "목욕료 6,000원 · 목욕권(10회) 55,000원 · 목욕료 10회권 55,000원 · 목욕료 1회권 6,000원",
    "hours": "05:00~18:00 첫째 화 정기휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2428"
      }
    ]
  },
  "PB-5825000-202-2006-00002": {
    "name": "은성목욕탕",
    "address": "월곡로 39",
    "checkedOn": "2026-12-11",
    "price": "목욕료 6,000원 · 목욕권(10회) 55,000원 · 목욕료 10회권 55,000원 · 목욕료 1회권 6,000원",
    "hours": "월~일 05:30~18:00 둘째,넷째 화 정기휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=2427"
      }
    ]
  },
  "PB-5845000-202-1988-00001": {
    "name": "로얄탕",
    "address": "터미널길 33-1",
    "checkedOn": "2026-12-11",
    "price": "목욕료(성인) 7,000원 · 목욕료(초등) 6,000원",
    "hours": "04:00~19:00 매주 목요알 정기휴무",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=5495"
      }
    ]
  },
  "PB-5855000-202-1998-00001": {
    "name": "샘 온천",
    "address": "광덕로 193-1",
    "checkedOn": "2026-12-11",
    "price": "목욕 8,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=16281"
      }
    ]
  },
  "PB-6510000-202-1984-00001": {
    "name": "유니나",
    "address": "은남4길 4",
    "checkedOn": "2026-12-11",
    "price": "목욕이용료 7,000원 · 목욕이용료(미취학) 4,000원",
    "sources": [
      {
        "label": "행정안전부 착한가격업소",
        "url": "https://www.goodprice.go.kr/bssh/bsshInfo.do?bsshSn=15753"
      }
    ]
  },
  "PB-6510000-202-2004-00001": {
    "name": "(주)정암레저용두암해수랜드",
    "address": "서해안로 630",
    "checkedOn": "2026-12-11",
    "price": "대중탕 대인 9,000원 · 소인 6,000원 / 사우나 대인 12,000원 · 소인 7,000원",
    "hours": "05:00~22:00",
    "holiday": "연중무휴",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=71451"
      }
    ]
  },
  "PB-6520000-202-2005-10001": {
    "name": "제주산방산탄산온천",
    "address": "사계북로41번길 192",
    "checkedOn": "2026-12-11",
    "price": "실내온천 대인 14,000원 · 소인 7,000원 / 노천탕 5,000원 · 찜질방 2,000원 추가",
    "hours": "실내온천 06:00~23:00 · 노천탕 10:00~22:00 · 찜질방 06:00~22:00",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=78286"
      }
    ]
  }
}$public_visits$::jsonb) as source(id, info)
where bath.id = source.id
  and bath.name = source.info ->> 'name'
  and strpos(coalesce(nullif(bath.road_address, ''), bath.address, ''), source.info ->> 'address') > 0
  and coalesce(bath.visit_info ->> 'checkedOn', '') < source.info ->> 'checkedOn';

update public.curated_baths as bath
set price = source.info ->> 'price',
    hours = source.info ->> 'hours',
    off_days = source.info ->> 'off_days',
    min_price = (source.info ->> 'min_price')::integer,
    note = source.info ->> 'note',
    survey_date = source.info ->> 'survey_date',
    visit_info_sources = source.info -> 'sources'
from jsonb_each($curated_visits${
  "ONGI-01": {
    "name": "이천 테르메덴",
    "address": "경기도 이천시 모가면 사실로 984",
    "price": "2026.12.1~2027.3.1 하이시즌 · 온천 대욕장 18,000원 / 풀앤스파 종일 대인 55,000원·소인 45,000원 / 오후권(14시 이후) 29,000원 / 야간권(17시 이후) 25,000원",
    "hours": "동계 풀앤스파 월~목 실내 09:00–19:00·실외 09:00–18:00 / 금~일·공휴일 실내 09:00–21:00·실외 09:00–20:00",
    "off_days": "2026.12.1~2027.3.1 하이시즌 정기 휴장 안내 없음",
    "min_price": 18000,
    "note": "풀 안에서는 수영복 필수(수영모 불필요), 액세서리 자제. 노천탕·실외 이벤트탕은 날씨에 따라 탄력 운영",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "테르메덴",
        "url": "https://termeden.com/poolspa_infomation_use.html"
      },
      {
        "label": "동계 이용 안내",
        "url": "https://trend.realestate-insight.com/icheon-termeden/"
      }
    ]
  },
  "ONGI-02": {
    "name": "포천 신북온천리조트",
    "address": "경기도 포천시 신북면 청신로 571",
    "price": "동계(2026.11.3~2027.3.8) 자유이용 주중 30,000·주말 36,000 (온라인 22,000·27,000) / 온천만 17,000 (온라인 15,000, 평일 조조 10,000)",
    "hours": "08:00–18:00 · 현장 발권은 마감 1시간 전까지",
    "off_days": "매주 화·수요일",
    "min_price": 17000,
    "note": "바데풀은 수영복·수영모·아쿠아슈즈 모두 착용해야 입장. 노천은 숲이 보이는 바깥 이벤트탕 형태",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "포천시 문화관광",
        "url": "https://www.pocheon.go.kr/ktour/viewTursmResrceWeb.do?key=9685&resrceNo=203&sa2=CT011001"
      },
      {
        "label": "동계 이용 안내",
        "url": "https://trend.realestate-insight.com/pocheon-sinbuk-spa/"
      }
    ]
  },
  "ONGI-03": {
    "name": "포천 일동제일유황온천",
    "address": "경기도 포천시 일동면 화동로 1210",
    "price": "대인 10,000원 / 소인(3~13세)·경로(65세 이상) 및 20인 이상 단체 9,000원 / 09:00 이전 입장 9,000원(공휴일 제외)",
    "hours": "06:00–18:30",
    "off_days": "연중무휴",
    "min_price": 10000,
    "note": "1996년 개장, 지하 800m 유황온천수. 남·여탕 각 400평. 온천수영장·폭포탕 있음.",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "한국관광공사",
        "url": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=96630"
      }
    ]
  },
  "ONGI-04": {
    "name": "파주 네이처스파",
    "address": "경기도 파주시 교하로 677-20",
    "price": "사우나 대인 13,000원 · 소인 9,000원 / 사우나+찜질 대인 18,000원 · 소인 12,000원 (최근 지도 안내 기준)",
    "hours": "상시 개방 (관광공사)",
    "off_days": "연중무휴",
    "min_price": 13000,
    "note": "노천탕은 지하 1,300m 천연 암반수(온천 표기 없음). 찜질복 입고 야외 테라스 이용 가능. 찜질 공간이 작은 편이라 주말 혼잡(후기)",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "영업시간 · 한국관광공사",
        "url": "https://access.visitkorea.or.kr/ms/detail.do?cotId=8f1a15ab-cd3c-418e-b9e7-7caf8fa2c205"
      },
      {
        "label": "요금 · 지도 안내",
        "url": "https://onsenpick.com/korea/nature-spa/"
      }
    ]
  },
  "ONGI-05": {
    "name": "스파렉스 굿모닝시티점",
    "address": "서울 중구 장충단로 247 굿모닝시티 지하 3–4층",
    "price": "주간 대인 14,000 / 야간 대인 16,000 (찜질복 포함). 짐 보관 후 외출 20,000",
    "hours": "24시간",
    "off_days": "연중무휴",
    "min_price": 14000,
    "note": "한옥 테마 인테리어. 공용·남녀별 휴게 공간, 헬스장. 01–03시 청소로 세신 불가. 과음 시 입장 제한",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "굿모닝시티점 이용 안내",
        "url": "https://onsenpick.com/korea/sparex-goodmorning-city/"
      }
    ]
  },
  "ONGI-06": {
    "name": "용산 드래곤힐스파",
    "address": "서울 용산구 한강대로21나길 40",
    "price": null,
    "hours": null,
    "off_days": null,
    "min_price": null,
    "note": "현재 입장 가능 여부를 확인하기 어려워요. 이 장소는 방문 전에 시설에 문의해 주세요.",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "시설 운영 안내",
        "url": "https://luwei.kr/ko/places/dragon-hill-spa-yongsan"
      },
      {
        "label": "인허가 정보",
        "url": "https://open.114.ai.kr/s/7w4tcu6lfq3y"
      }
    ]
  },
  "ONGI-07": {
    "name": "스타필드 하남 아쿠아필드",
    "address": "경기도 하남시 미사대로 750 스타필드 하남 3층",
    "price": "찜질스파 대인 26,000원·소인 21,000원 / 워터파크 대인 48,000원·소인 38,000원 / 멀티패스 대인 58,000원·소인 48,000원",
    "hours": "찜질스파 10:00–22:00",
    "off_days": "연중무휴",
    "min_price": 26000,
    "note": "8가지 테마 찜질 스파, 한강뷰 족욕. 야외 인피니티풀·노천탕은 워터파크 구역(수영복). 대인=중학생 이상, 10세 이하 보호자 동반, 음식물 반입 금지",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "아쿠아필드 공식 이용 안내",
        "url": "https://aquafield.co.kr/usage.html"
      }
    ]
  },
  "ONGI-08": {
    "name": "프리마스파 청담",
    "address": "서울 강남구 도산대로102길 10 (호텔 프리마)",
    "price": "입욕 주간 28,000 / 야간 35,000 / 입욕+피트니스 41,000",
    "hours": "24시간 표기, 여성 사우나는 자정 마감",
    "off_days": "연중무휴 (표기)",
    "min_price": 28000,
    "note": "노천(히노끼·온탕·냉탕)은 현재 남성 사우나만 개방. 건식 90도 중후반, 쑥탕. 게르마늄 수면실·개별 룸·영화감상실. 샴푸·바디워시·타월·드라이기 비치",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "네이버 플레이스",
        "url": "https://map.naver.com/p/entry/place/1432696933"
      },
      {
        "label": "프리마스파 요금 안내",
        "url": "https://gangnamfinds.com/ko/place/peurimaseupa"
      }
    ]
  },
  "ONGI-09": {
    "name": "구기동 쉐레이암반수사우나",
    "address": "서울 종로구 진흥로 432",
    "price": "대인 12,000원 / 초등학생 미만 6,000원",
    "hours": "05:00–20:00 · 입장 마감 19:00",
    "off_days": "매주 화요일(2026.12.2 보도 기준)",
    "min_price": 12000,
    "note": "1989년 개업, 북한산 등산로 입구. 냉탕은 매일 교체하는 지하 암반수, 열탕·온탕도 암반수 사용. 온돌 베드",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "쉐레이 업체 안내",
        "url": "https://www.daangn.com/kr/local-profile/%EC%89%90%EB%A0%88%EC%9D%B4%EC%95%94%EB%B0%98%EC%88%98%EC%82%AC%EC%9A%B0%EB%82%98-gtq4aoh1zmvr/"
      },
      {
        "label": "2026년 12월 방문 안내",
        "url": "https://www.discovergoodlife.com/article/travel/tour-korea/2026/12/01/20261201500075"
      }
    ]
  },
  "ONGI-10": {
    "name": "자양동 우리유황온천",
    "address": "서울 광진구 자양로5길 33",
    "price": "성인 평일 13,000원 · 주말·공휴일 15,000원 / 소인(2~7세) 9,000원",
    "hours": "05:30–21:00",
    "off_days": "월~일 운영 · 임시 휴무는 업장 공지 참조",
    "min_price": 13000,
    "note": "지하 1,040m 유황온천수, 서울에서 정식 온천 허가를 받은 곳 중 하나(2005 개장). 대온천탕·열탕·바가지탕, 냉탕 2개. 같은 건물 족욕카페 '본초쌍화'(족욕 1인 7,000원, 후기). 아파트 단지 내",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "업체 게시 요금 확인",
        "url": "https://haessa.kr/places/17780383-9570-5b17-8bab-423f3d2ce24c"
      },
      {
        "label": "서울관광재단",
        "url": "https://korean.visitseoul.net/attractions/%EC%9A%B0%EB%A6%AC%EC%9C%A0%ED%99%A9%EC%98%A8%EC%B2%9C/KOP028035"
      }
    ]
  },
  "ONGI-11": {
    "name": "솔로사우나 레포 노량진점",
    "address": "서울 동작구 노들로2길 7 노량진드림스퀘어 A동 206호",
    "price": "예약제 · 1인 60분 45,000원부터 · 1인 90분 55,000원부터 · 가족룸 2인 100분 120,000원부터",
    "hours": "09:00 개장 · 예약 시간표에서 이용 가능 시간 확인",
    "off_days": "매월 둘째·넷째 월요일",
    "min_price": 45000,
    "note": "개인실 1~4인. 여성 전용 4실·남성 전용 1실·가족실 1실. 욕조 물은 예약 시 냉·온 선택, 하르비아 스토브(기본 90도, 조절 가능). 어메니티·사우나복 제공",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "레포 노량진점 업체 안내",
        "url": "https://www.daangn.com/kr/local-profile/%EC%86%94%EB%A1%9C%EC%82%AC%EC%9A%B0%EB%82%98%EB%A0%88%ED%8F%AC-%EB%85%B8%EB%9F%89%EC%A7%84%EC%A0%90-kmkc5iebuf76/"
      }
    ]
  },
  "ONGI-12": {
    "name": "논현 시수하우스",
    "address": "서울 강남구 논현로155길 37 1층",
    "price": "예약제 · 베이직 스파 90분 79,000원 / 딥 스파 110분 89,000원 / 리커버리 90분 109,000원",
    "hours": "11:00–21:45 · 사전 예약",
    "off_days": "매주 화요일",
    "min_price": 79000,
    "note": "예약제. 프라이빗 핀란드식(로울루) 사우나 6실, 동선 분리. 1인 리추얼 중심. 냉탕 대신 콜드 샤워·얼음물",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "시수하우스 공식 예약 안내",
        "url": "https://reserve.sisu.house/payment-policy?lang=ko"
      },
      {
        "label": "운영시간 안내",
        "url": "https://haessa.kr/places/49e3c64b-21fa-5714-b141-c5995bc52aef"
      }
    ]
  },
  "ONGI-13": {
    "name": "용인 사우나 고온",
    "address": "경기 용인시 수지구 고기로 687-14",
    "price": "테라스 프라이빗 전기 사우나(기본 3인·최대 4인) 198,000~248,000 / 코트야드 장작 사우나(최대 4인) 318,000~368,000. 4인 이용 시 추가 요금. 최저가는 3인 기준 1인 환산",
    "hours": "11:00–21:00 예약제 · 1회 2시간 30분",
    "off_days": "예약 달력의 운영일 기준",
    "min_price": 66000,
    "note": "이용 시간 동안 일행 전용 공간. 사우나·노천 이용 시 수영복 필수. 공용 콜드 플런지·야외 수공간·외기욕장. 피버(Fever)에서 예약",
    "survey_date": "2026-12-11",
    "sources": [
      {
        "label": "사우나 고온 공식 예약 판매",
        "url": "https://feverup.com/m/637976"
      },
      {
        "label": "운영시간 안내",
        "url": "https://onsenpick.com/korea/sauna-go-on/"
      }
    ]
  }
}$curated_visits$::jsonb) as source(id, info)
where bath.id = source.id
  and bath.name = source.info ->> 'name'
  and bath.address = source.info ->> 'address'
  and coalesce(bath.survey_date, '') < source.info ->> 'survey_date';

commit;
