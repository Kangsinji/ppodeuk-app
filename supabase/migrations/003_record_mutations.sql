-- Apply after 002_records.sql. The existing RLS policies restrict both operations to the record owner.
begin;

grant update (mood, memo, title, keywords, items, water_temp, minutes)
  on table public.records to authenticated;
grant delete on table public.records to authenticated;

commit;
