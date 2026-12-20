-- Verified operating details for curated places, researched 2026-12-11.
begin;

-- https://ycjournal.co.kr/news_view.php?social_link_idx=746 ; https://leisure-web.yanolja.com/leisure/10389388
update public.curated_baths
set min_price = case when min_price is not distinct from 25000 then 18000 else min_price end,
    price = case when price is not distinct from '풀앤스파 종일권 55,000 / 오후권(14시~) 29,000 / 야간권(17시~) 25,000 — 2025.12~2026.3 하이시즌 기준. 골드시즌 종일 54,000·오후 28,000. 찜질스파 별도 요금. 2026-27 겨울 요금 미확인' then '2026.12.1~2027.3.1 하이시즌 · 온천 대욕장 18,000원 / 풀앤스파 종일 대인 55,000원·소인 45,000원 / 오후권(14시 이후) 29,000원 / 야간권(17시 이후) 25,000원' else price end,
    hours = case when hours is not distinct from '(지난 하이시즌) 평일 실내 09–19시·실외 09–18시, 주말·공휴일 실내 21시·실외 20시까지 / 온천 구역 09–20시(골드시즌)' then '동계 풀앤스파 월~목 실내 09:00–19:00·실외 09:00–18:00 / 금~일·공휴일 실내 09:00–21:00·실외 09:00–20:00' else hours end,
    off_days = case when nullif(btrim(off_days), '') is null then '2026.12.1~2027.3.1 하이시즌 정기 휴장 안내 없음' else off_days end
where id = 'ONGI-01';

-- https://www.pocheon.go.kr/ktour/viewTursmResrceWeb.do?key=9685&resrceNo=203&sa2=CT011001 ; https://trend.realestate-insight.com/pocheon-shinbuk-spa/
update public.curated_baths
set hours = case when hours is not distinct from '08:00–18:00 (관광공사 정보), 입장권은 폐장 1시간 전 마감' then '08:00–18:00 · 현장 발권은 마감 1시간 전까지' else hours end,
    off_days = case when off_days is not distinct from '관광공사: 매주 화·수 (시즌별 재확인 필요)' then '매주 화·수요일' else off_days end
where id = 'ONGI-02';

-- https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=96630
update public.curated_baths
set price = case when price is not distinct from '대인 10,000 / 소인 9,000 / 단체(20인 이상) 9,000' then '대인 10,000원 / 소인(3~13세)·경로(65세 이상) 및 20인 이상 단체 9,000원 / 09:00 이전 입장 9,000원(공휴일 제외)' else price end
where id = 'ONGI-03';

-- https://dragonhillspa.net/ ; https://open.114.ai.kr/s/7w4tcu6lfq3y
update public.curated_baths
set min_price = case when min_price is not distinct from 12000 then null else min_price end,
    price = case when price is not distinct from '(옛 자료 참고) 평일 주간 12,000 / 야간 15,000 / 주말·공휴일 15,000, 찜질복 포함 — 2026 현재 요금 미확인' then null else price end,
    hours = case when hours is not distinct from '24시간 (주간 05–20시 / 야간 20–05시)' then null else hours end,
    off_days = case when off_days is not distinct from '연중무휴' then null else off_days end,
    note = case when note is not distinct from '참숯가마, 소나무장작 불한증막, 황토 불한증막(여성 전용), 석빙고, 히노끼방, 해수탕, 수영장, 영화관. 음식물 반입·음주자 입실 금지. 청소년 22–05시 보호자 동반' then '인허가 자료와 최근 운영 안내가 달라 실제 입장 가능 여부는 방문 전에 시설에 문의해 주세요.' else note end
where id = 'ONGI-06';

-- https://aquafield.co.kr/usage.html
update public.curated_baths
set price = case when price is not distinct from '찜질스파 대인 25,000~26,000 (관광공사 표기 간 불일치) / 멀티패스(찜질스파+워터파크) 55,000~56,000. 온라인 판매가는 2만 원 안팎' then '찜질스파 대인 26,000원·소인 21,000원 / 워터파크 대인 48,000원·소인 38,000원 / 멀티패스 대인 58,000원·소인 48,000원' else price end
where id = 'ONGI-07';

-- https://www.daangn.com/kr/local-profile/쉐레이암반수사우나-gtq4aoh1zmvr/ ; https://www.discovergoodlife.com/article/travel/tour-korea/2026/12/01/20261201500075
update public.curated_baths
set min_price = case when min_price is not distinct from null then 12000 else min_price end,
    price = case when nullif(btrim(price), '') is null then '대인 12,000원 / 초등학생 미만 6,000원' else price end,
    hours = case when hours is not distinct from '미확인 (기사: 이른 아침 방문 추천)' then '05:00–20:00 · 입장 마감 19:00' else hours end,
    off_days = case when nullif(btrim(off_days), '') is null then '매주 화요일(2026.12.2 보도 기준)' else off_days end
where id = 'ONGI-09';

-- https://korean.visitseoul.net/attractions/우리유황온천/KOP028035
update public.curated_baths
set min_price = case when min_price is not distinct from 11000 then 13000 else min_price end,
    price = case when price is not distinct from '성인 11,000 / 찜질복 대여 +2,000 (공식 홈페이지 게시 요금, 기사 인용)' then '성인 평일 13,000원(서울관광 공식 안내 기준)' else price end,
    hours = case when nullif(btrim(hours), '') is null then '05:30–21:00' else hours end,
    off_days = case when nullif(btrim(off_days), '') is null then '월~일 운영 · 임시 휴무는 업장 공지 참조' else off_days end
where id = 'ONGI-10';

-- https://www.daangn.com/kr/local-profile/솔로사우나레포-노량진점-kmkc5iebuf76/
update public.curated_baths
set hours = case when nullif(btrim(hours), '') is null then '09:00 개장 · 예약 시간표에서 이용 가능 시간 확인' else hours end,
    off_days = case when nullif(btrim(off_days), '') is null then '매월 둘째·넷째 월요일' else off_days end
where id = 'ONGI-11';

-- https://reserve.sisu.house/payment-policy?lang=ko ; https://haessa.kr/places/49e3c64b-21fa-5714-b141-c5995bc52aef
update public.curated_baths
set price = case when price is not distinct from '스파 프로그램 90분 79,000 / 리커버리(케어 20분 + 사우나 70분) 109,000' then '예약제 · 베이직 스파 90분 79,000원 / 딥 스파 110분 89,000원 / 리커버리 90분 109,000원' else price end,
    hours = case when hours is not distinct from '15:00–22:00' then '11:00–21:45 · 사전 예약' else hours end,
    off_days = case when off_days is not distinct from '월요일' then '매주 화요일' else off_days end
where id = 'ONGI-12';

-- https://feverup.com/m/637976 ; https://onsenpick.com/korea/sauna-go-on/
update public.curated_baths
set hours = case when nullif(btrim(hours), '') is null then '11:00–21:00 예약제 · 1회 2시간 30분' else hours end,
    off_days = case when nullif(btrim(off_days), '') is null then '예약 달력의 운영일 기준' else off_days end
where id = 'ONGI-13';

commit;
