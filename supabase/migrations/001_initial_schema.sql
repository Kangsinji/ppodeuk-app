-- Run once on a new development database. Existing tables are not dropped.

begin;

create table public.baths (
  id text primary key,
  name text not null,
  status text,
  province text,
  province_full text,
  district text,
  category text,
  licensed_year integer,
  area_pyeong text,
  bathroom_count text,
  sauna_status text,
  address text,
  road_address text,
  lot_address text,
  phone text,
  latitude double precision,
  longitude double precision,
  cold_bath text,
  scrub_service text,
  towel_provided text,
  early_open text,
  regular_holiday text,
  price text,
  verified_at text,
  source text
);

alter table public.baths enable row level security;

revoke all on public.baths from public, anon, authenticated;

grant select on public.baths to anon, authenticated;

create policy "public_read" on public.baths for select to anon, authenticated using (true);

create table public.bath_stations (
  bath_id text primary key references public.baths(id),
  station_name text,
  line_name text,
  distance_m integer
);

alter table public.bath_stations enable row level security;

revoke all on public.bath_stations from public, anon, authenticated;

grant select on public.bath_stations to anon, authenticated;

create policy "public_read" on public.bath_stations for select to anon, authenticated using (true);

create table public.curated_baths (
  id text primary key,
  name text not null,
  category text,
  area text,
  mood text,
  min_price integer,
  price text,
  hours text,
  off_days text,
  facilities jsonb,
  note text,
  address text,
  trust text,
  survey_date text
);

alter table public.curated_baths enable row level security;

revoke all on public.curated_baths from public, anon, authenticated;

grant select on public.curated_baths to anon, authenticated;

create policy "public_read" on public.curated_baths for select to anon, authenticated using (true);

create table public.subway_stations (
  id integer primary key,
  station_code text,
  station_name text,
  line_code text,
  line_name text,
  english_name text,
  hanja_name text,
  transfer_type text,
  transfer_line_code text,
  transfer_line_name text,
  latitude double precision,
  longitude double precision,
  operator text,
  address text,
  phone text,
  source_date text
);

alter table public.subway_stations enable row level security;

revoke all on public.subway_stations from public, anon, authenticated;

grant select on public.subway_stations to anon, authenticated;

create policy "public_read" on public.subway_stations for select to anon, authenticated using (true);

create index baths_province_idx on public.baths(province);

create index baths_category_idx on public.baths(category);

commit;
