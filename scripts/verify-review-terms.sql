with f as (select unnest(array['public.admin_review_term(uuid,text,text,uuid,timestamptz,boolean)'::regprocedure,'public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[])'::regprocedure]) fn),
t as (select oid,relrowsecurity from pg_class where oid in ('public.review_terms'::regclass,'public.patient_review_terms'::regclass))
select (select count(*) from public.patient_reviews) reviews,
(select count(*) from public.review_terms where kind='diagnosis') diagnoses,
(select count(*) from public.review_terms where kind='treatment') treatments,
(select count(*) from public.patient_review_terms) links,
(select bool_and(relrowsecurity) from t) rls_all,
bool_and(has_function_privilege('service_role',fn,'execute')) service_all,
bool_or(has_function_privilege('anon',fn,'execute') or has_function_privilege('authenticated',fn,'execute')) client_rpc_any,
(select bool_or(has_table_privilege('anon',oid,'select,insert,update,delete') or has_table_privilege('authenticated',oid,'select,insert,update,delete')) from t) client_table_any from f;
