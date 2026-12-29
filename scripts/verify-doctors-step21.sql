with funcs as (
 select unnest(array[
  'public.admin_save_doctor_lookup_v3(uuid,text,uuid,timestamptz,text,text)'::regprocedure,
  'public.admin_save_doctor_lookup_v2(uuid,text,uuid,timestamptz,text,boolean,text)'::regprocedure,
  'public.admin_save_doctor_lookup(uuid,text,uuid,timestamptz,text,boolean)'::regprocedure,
  'public.admin_delete_doctor_common(uuid,text,uuid,timestamptz)'::regprocedure,
  'public.admin_save_doctor(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text)'::regprocedure
 ]) as fn
)
select
 not exists(select 1 from information_schema.columns where table_schema='public'
  and table_name in ('doctor_positions','qualifications') and column_name='is_active') as flags_removed,
 (select count(*) from (select color from public.qualifications union all select color from public.doctor_positions) c
  where color is null or color !~ '^#[0-9a-fA-F]{6}$') as invalid_colors,
 (select count(*) from public.doctors d left join public.doctor_positions p on p.id=d.position_id
  where d.position_id is not null and p.id is null) as invalid_positions,
 bool_and(has_function_privilege('service_role',fn,'EXECUTE')) as service_all,
 bool_or(has_function_privilege('anon',fn,'EXECUTE')) as anon_any,
 bool_or(has_function_privilege('authenticated',fn,'EXECUTE')) as authenticated_any
from funcs;
