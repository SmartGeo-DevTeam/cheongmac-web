-- Single result set; read-only inspection.
select 'RLS' as section, jsonb_agg(to_jsonb(q)) as result from (select relname, relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relname in ('admin_users','admin_audit_logs')) q
union all select 'Policies', jsonb_agg(to_jsonb(q)) from (select tablename, policyname, roles, cmd, qual, with_check from pg_policies where schemaname='public' and tablename in ('admin_users','admin_audit_logs')) q
union all select 'Grants', jsonb_agg(to_jsonb(q)) from (select r.role,t.tbl,p.priv,has_table_privilege(r.role,t.tbl,p.priv) as granted from (values ('anon'),('authenticated'),('service_role')) r(role) cross join (values ('public.admin_users'),('public.admin_audit_logs')) t(tbl) cross join (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE')) p(priv)) q
union all select 'Triggers', jsonb_agg(to_jsonb(q)) from (select tgname,tgenabled from pg_trigger where tgrelid='public.admin_users'::regclass and not tgisinternal) q
union all select 'Active super admins',to_jsonb(count(*)) from public.admin_users where role='super_admin' and is_active
union all select 'Audit rows',to_jsonb(count(*)) from public.admin_audit_logs;
