select schemaname,tablename,rowsecurity from pg_tables where schemaname='public' and tablename in ('admin_users','admin_audit_logs');
select tablename,policyname,roles,cmd,qual from pg_policies where schemaname='public' and tablename in ('admin_users','admin_audit_logs');
select r, has_table_privilege(r,'public.admin_users','SELECT') as admin_read, has_table_privilege(r,'public.admin_users','INSERT') as admin_insert, has_table_privilege(r,'public.admin_users','UPDATE') as admin_update, has_table_privilege(r,'public.admin_users','DELETE') as admin_delete, has_table_privilege(r,'public.admin_audit_logs','SELECT') as audit_read from unnest(array['anon','authenticated','service_role']) r;
select count(*) as active_super_admins from public.admin_users where role='super_admin' and is_active;
select action,count(*) from public.admin_audit_logs group by action;
