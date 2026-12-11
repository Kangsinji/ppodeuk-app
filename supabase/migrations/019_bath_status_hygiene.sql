begin;

-- 목욕탕 상세의 영업 상태·위생 등급용 칼럼. 모두 공공데이터에서 채워요.
-- 값은 scripts/update_bath_status.py, scripts/match_hygiene.py가 만든 SQL로 넣어요.
alter table public.baths
  add column if not exists closed_on date,
  add column if not exists status_checked_on date,
  add column if not exists hygiene_grade text,
  add column if not exists hygiene_year integer,
  add column if not exists hygiene_source text,
  add column if not exists hygiene_source_url text;

comment on column public.baths.status is '영업중 / 휴업 / 폐업 (행정안전부 목욕장업 인허가 데이터)';
comment on column public.baths.closed_on is '폐업일자 (인허가 데이터)';
comment on column public.baths.status_checked_on is '영업 상태를 확인한 인허가 데이터의 기준일';
comment on column public.baths.hygiene_grade is '공중위생서비스평가 등급: 최우수(녹색) / 우수(황색) / 일반관리(백색)';
comment on column public.baths.hygiene_year is '위생 등급 기준 연도: 지자체 파일의 평가연도 칼럼, 없으면 데이터 기준일자의 연도';
comment on column public.baths.hygiene_source is '위생 등급 출처 (예: 서울 강남구 공중위생서비스평가)';
comment on column public.baths.hygiene_source_url is '위생 등급 출처 주소 (https)';

-- dev DB에서 글자가 깨진 상태값 1건이 발견됐어요(여주참숯, 2026-12-11). 시드 CSV에는 '영업중'이에요.
-- 아래 규칙을 걸기 전에 깨진 글자(U+FFFD)가 섞인 '…업중' 값을 '영업중'으로 고쳐요.
update public.baths
   set status = '영업중'
 where status is distinct from '영업중'
   and status like '%업중'
   and position(chr(65533) in status) > 0;

alter table public.baths
  add constraint baths_status_values check (status is null or status in ('영업중', '휴업', '폐업')),
  add constraint baths_closed_on_only_closed check (closed_on is null or status = '폐업'),
  add constraint baths_hygiene_grade_values check (hygiene_grade is null or hygiene_grade in ('최우수', '우수', '일반관리')),
  add constraint baths_hygiene_year_range check (hygiene_year is null or hygiene_year between 2000 and 2100),
  add constraint baths_hygiene_source_url_https check (hygiene_source_url is null or hygiene_source_url like 'https://%'),
  add constraint baths_hygiene_complete check (
    (hygiene_grade is null and hygiene_year is null) or (hygiene_grade is not null and hygiene_year is not null)
  );

commit;
