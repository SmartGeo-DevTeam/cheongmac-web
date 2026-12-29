-- Read-only. Counts reflect the current data, before test edits.
with rpc as (
 select unnest(array[
 'public.admin_write_presentation(uuid,uuid,timestamptz,jsonb,uuid[],boolean)'::regprocedure,
 'public.admin_save_doctor_with_relations(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text,jsonb)'::regprocedure,
 'public.admin_delete_doctor_common(uuid,text,uuid,timestamptz)'::regprocedure,
 'public.admin_save_doctor_lookup_v2(uuid,text,uuid,timestamptz,text,boolean,text)'::regprocedure,
 'public.admin_save_doctor_relations(uuid,uuid,timestamptz,uuid[],uuid[],jsonb)'::regprocedure
 ]) as func
)
select
 (select count(*) from public.doctor_presentations) as presentations,
 (select count(*) from public.doctor_presentation_links) as links,
 (select count(*) from public.doctor_presentations p where not exists
 (select 1 from public.doctor_presentation_links l where l.presentation_id=p.id)) as unassigned,
 (select count(*) from public.doctor_presentations where image_path is not null) as images,
 not exists(select 1 from information_schema.columns where table_schema='public' and table_name='qualifications' and column_name='is_active') as qualification_flag_removed,
 bool_and(has_function_privilege('service_role',func,'EXECUTE')) as service_all,
 bool_or(has_function_privilege('anon',func,'EXECUTE')) as anon_any,
 bool_or(has_function_privilege('authenticated',func,'EXECUTE')) as authenticated_any
from rpc;
