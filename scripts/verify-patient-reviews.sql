with f as (select 'public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[])'::regprocedure as fn),
t as (select oid,relrowsecurity from pg_class where oid in ('public.patient_reviews'::regclass,'public.patient_review_doctors'::regclass))
select (select count(*) from public.patient_reviews) reviews,
 (select count(*) from public.patient_review_doctors) links,
 (select bool_and(relrowsecurity) from t) rls_all,
 has_function_privilege('service_role',fn,'execute') service_rpc,
 has_function_privilege('anon',fn,'execute') anon_rpc,
 has_function_privilege('authenticated',fn,'execute') authenticated_rpc,
 (select bool_or(has_table_privilege('anon',oid,'select,insert,update,delete') or has_table_privilege('authenticated',oid,'select,insert,update,delete')) from t) client_table_any
from f;
