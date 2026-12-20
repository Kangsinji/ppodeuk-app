begin;

alter table public.curated_baths
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

-- Editorial links already identify the corresponding licensed facility.
update public.curated_baths as curated
set latitude = bath.latitude, longitude = bath.longitude
from public.curated_bath_review_links as link
join public.baths as bath on bath.id = link.bath_id
where curated.id = link.curated_bath_id
  and (curated.latitude is null or curated.longitude is null)
  and bath.latitude between -90 and 90 and bath.longitude between -180 and 180
  and (bath.latitude <> 0 or bath.longitude <> 0);

create index if not exists baths_map_coordinate_idx on public.baths (latitude, longitude)
  where latitude is not null and longitude is not null;

commit;
