select 'baths' as table_name, count(*) as row_count from public.baths
union all
select 'bath_stations' as table_name, count(*) as row_count from public.bath_stations
union all
select 'curated_baths' as table_name, count(*) as row_count from public.curated_baths
union all
select 'subway_stations' as table_name, count(*) as row_count from public.subway_stations;
