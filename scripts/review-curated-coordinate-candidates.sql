-- Read-only review of editorial/public license candidates from the local seeds.
-- A building-address match alone does not establish that two facilities are the same.
with candidates(curated_id, bath_id, curated_address, road_address) as (
  values
    ('ONGI-01', 'PB-4070000-202-2006-00001', '경기도 이천시 모가면 사실로 984', '경기도 이천시 모가면 사실로 984'),
    ('ONGI-02', 'PB-5600000-202-2010-00002', '경기도 포천시 신북면 청신로 571', '경기도 포천시 신북면 청신로 571'),
    ('ONGI-03', 'PB-5600000-202-1995-00004', '경기도 포천시 일동면 화동로 1210', '경기도 포천시 일동면 화동로 1210'),
    ('ONGI-04', 'PB-4060000-202-2019-00001', '경기도 파주시 교하로 677-20', '경기도 파주시 교하로 677-20, 가동 (동패동)'),
    ('ONGI-05', 'PB-3010000-202-2010-00003', '서울 중구 장충단로 247 굿모닝시티 지하 3–4층', '서울특별시 중구 장충단로 247 (을지로6가, 굿모닝시티 지하3층 B301호)'),
    ('ONGI-06', 'PB-3020000-202-2006-00005', '서울 용산구 한강대로21나길 40', '서울특별시 용산구 한강대로21나길 40 (한강로3가)'),
    ('ONGI-07', 'PB-4040000-202-2016-00001', '경기도 하남시 미사대로 750 스타필드 하남 3층', '경기도 하남시 미사대로 750, 2,3층 (신장동, 스타필드 하남 쇼핑센터)'),
    ('ONGI-08', 'PB-3220000-202-2007-00007', '서울 강남구 도산대로102길 10 (호텔 프리마)', '서울특별시 강남구 도산대로102길 10 (청담동)'),
    ('ONGI-09', 'PB-3000000-202-1989-00457', '서울 종로구 진흥로 432', '서울특별시 종로구 진흥로 432 (구기동)'),
    ('ONGI-10', 'PB-3040000-202-2005-00003', '서울 광진구 자양로5길 33', '서울특별시 광진구 자양로5길 33 (자양동,와이엠프라젠스파 지하2층)'),
    ('ONGI-11', 'PB-3190000-202-2024-00002', '서울 동작구 노들로2길 7 노량진드림스퀘어 A동 206호', '서울특별시 동작구 노들로2길 7, 노량진 드림스퀘어 복합빌딩 A동 2층 206호 (노량진동)'),
    ('ONGI-12', 'PB-3220000-202-2026-00001', '서울 강남구 논현로155길 37 1층', '서울특별시 강남구 논현로155길 37, 2층,3층 (신사동)'),
    ('ONGI-13', 'PB-4050000-202-2026-00001', '경기 용인시 수지구 고기로 687-14', '경기도 용인시 수지구 고기로 687-14 (고기동)')
)
select c.id as curated_id, c.name as curated_name, c.address as curated_address,
       b.id as public_id, b.name as licensed_name, b.road_address, b.status,
       b.source as public_coordinate_source,
       (c.latitude between 32.8 and 39 and c.longitude between 124 and 132.5) is true
         as curated_has_coordinates,
       (b.latitude between 32.8 and 39 and b.longitude between 124 and 132.5) is true
         as public_has_coordinates,
       (c.address = x.curated_address and b.road_address = x.road_address) is true
         as matches_local_addresses,
       l.bath_id as existing_review_link
from candidates x
left join public.curated_baths c on c.id = x.curated_id
left join public.baths b on b.id = x.bath_id
left join public.curated_bath_review_links l on l.curated_bath_id = x.curated_id
order by x.curated_id;
