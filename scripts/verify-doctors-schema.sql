select c.relname as table_name, c.relrowsecurity as rls_enabled,
 has_table_privilege('service_role',c.oid,'SELECT') as service_read,
 (has_table_privilege('service_role',c.oid,'INSERT') or has_table_privilege('service_role',c.oid,'UPDATE') or has_table_privilege('service_role',c.oid,'DELETE')) as service_write,
 (has_table_privilege('anon',c.oid,'SELECT') or has_table_privilege('anon',c.oid,'INSERT') or has_table_privilege('anon',c.oid,'UPDATE') or has_table_privilege('anon',c.oid,'DELETE')) as anon_access,
 (has_table_privilege('authenticated',c.oid,'SELECT') or has_table_privilege('authenticated',c.oid,'INSERT') or has_table_privilege('authenticated',c.oid,'UPDATE') or has_table_privilege('authenticated',c.oid,'DELETE')) as authenticated_access
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('doctor_positions','qualifications','doctors','doctor_specialties','doctor_qualifications','doctor_careers','doctor_assets') order by c.relname;
select count(*) as doctor_count from public.doctors;
