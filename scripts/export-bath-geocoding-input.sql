-- Run in Supabase SQL Editor after migration 018. Copy the value of input_json.
with candidates as (
  select 'public' as source, id::text as id,
    case when nullif(btrim(road_address), '') is not null then road_address
         else coalesce(nullif(btrim(address), ''), lot_address) end as address,
    name, address as db_address, road_address, lot_address
  from public.baths
  where latitude is null or longitude is null or (latitude = 0 and longitude = 0)

  union all

  select 'curated', id::text, address, name, address, null::text, null::text
  from public.curated_baths
  where latitude is null or longitude is null or (latitude = 0 and longitude = 0)
)
select coalesce(json_agg(candidates order by source, id), '[]'::json)::text as input_json
from candidates
where nullif(btrim(address), '') is not null;
