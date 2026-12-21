-- Read-only inspection; no account data or credentials returned.
begin read only;
select relname, relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relname in ('admin_users','admin_audit_logs');
select tablename, policyname, roles, cmd, qual, with_check from pg_policies where schemaname='public' and tablename in ('admin_users','admin_audit_logs');
select r.role, t.tbl, p.priv, has_table_privilege(r.role,t.tbl,p.priv) as granted from (values ('anon'),('authenticated'),('service_role')) r(role) cross join (values ('public.admin_users'),('public.admin_audit_logs')) t(tbl) cross join (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE')) p(priv) order by 1,2,3;
select tgname, tgenabled from pg_trigger where tgrelid='public.admin_users'::regclass and not tgisinternal;
select count(*) filter (where role='super_admin' and is_active) as active_super_admins from public.admin_users;
select count(*) as audit_rows from public.admin_audit_logs;
rollback;
