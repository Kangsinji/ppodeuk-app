-- Rates published by Solo Sauna Lepo's Noryangjin location.
-- https://www.daangn.com/kr/local-profile/솔로사우나레포-노량진점-kmkc5iebuf76/
update public.curated_baths
set min_price = 45000,
    price = '예약제 · 1인 60분 45,000원부터 · 1인 90분 55,000원부터 · 가족룸 2인 100분 120,000원부터'
where id = 'ONGI-11'
  and min_price is null
  and (price is null or price = '미확인 (예약제)');
