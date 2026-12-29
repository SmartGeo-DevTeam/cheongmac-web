with funcs as (
 select unnest(array[
 'public.admin_save_doctor_lookup_v3(uuid,text,uuid,timestamptz,text,text)'::regprocedure,
 'public.admin_delete_doctor_common(uuid,text,uuid,timestamptz)'::regprocedure,
 'public.admin_write_presentation(uuid,uuid,timestamptz,jsonb,uuid[],boolean)'::regprocedure
 ]) as fn
)
select
 (select count(*) from public.doctor_presentations) as activities,
 (select count(*) from public.doctor_presentation_links) as links,
 (select count(*) from public.doctor_presentations p where not exists(select 1 from public.doctor_presentation_links l where l.presentation_id=p.id)) as unassigned,
 (select count(*) from public.doctor_activity_types) as types,
 (select count(*) from public.doctor_activity_places) as places,
 (select count(*) from public.doctor_activity_places where name='벡스코 제1전시장 2층 211~213호') as bexco,
 (select count(*) from public.doctor_presentations p left join public.doctor_activity_places v on v.id=p.activity_place_id
 left join public.doctor_activity_types t on t.id=p.activity_type_id
 where (p.activity_place_id is not null and v.id is null) or (p.activity_type_id is not null and t.id is null)) as invalid_refs,
 not exists(select 1 from information_schema.columns where table_schema='public' and table_name='doctor_presentations' and column_name in ('category','location','notes')) as removed,
 bool_and(has_function_privilege('service_role',fn,'EXECUTE')) as service_all,
 bool_or(has_function_privilege('anon',fn,'EXECUTE')) as anon_any,
 bool_or(has_function_privilege('authenticated',fn,'EXECUTE')) as authenticated_any
from funcs;
