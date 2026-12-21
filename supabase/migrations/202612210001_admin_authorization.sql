begin;
create type public.admin_role as enum ('super_admin', 'admin');
create table public.admin_users (
 user_id uuid primary key references auth.users(id) on delete restrict,
 role public.admin_role not null,
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.admin_audit_logs (
 id bigint generated always as identity primary key,
 actor_user_id uuid,
 target_user_id uuid not null,
 action text not null check (action in ('INSERT','UPDATE','DELETE')),
 before_data jsonb,
 after_data jsonb,
 created_at timestamptz not null default now()
);
create index admin_audit_target_idx on public.admin_audit_logs(target_user_id, created_at desc);
create schema if not exists admin_private;
revoke all on schema admin_private from public, anon, authenticated, service_role;
create table admin_private.guard (id integer primary key check(id=1), revision bigint not null default 0);
insert into admin_private.guard(id) values (1);
-- Serialize all role changes, including concurrent attempts to remove the last super admin.
create function admin_private.guard_admin_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 update admin_private.guard set revision = revision + 1 where id=1;
 if TG_OP = 'UPDATE' then
   if NEW.user_id <> OLD.user_id then raise exception 'Administrator identity is immutable'; end if;
   NEW.created_at := OLD.created_at;
   NEW.updated_at := now();
 end if;
 if TG_OP <> 'INSERT' then
   if OLD.role = 'super_admin' and OLD.is_active then
     if TG_OP = 'DELETE' then
       raise exception 'Deactivate administrators instead of deleting them';
     elsif NEW.role <> 'super_admin' or not NEW.is_active then
       if not exists (select 1 from public.admin_users where role='super_admin' and is_active and user_id <> OLD.user_id) then
         raise exception 'Cannot remove the last active super administrator';
       end if;
     end if;
   end if;
 end if;
 if TG_OP = 'DELETE' then raise exception 'Deactivate administrators instead of deleting them'; end if;
 return NEW;
end $$;
create trigger admin_guard before insert or update or delete on public.admin_users
for each row execute function admin_private.guard_admin_change();
create function admin_private.audit_admin_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 if TG_OP = 'INSERT' then
   insert into public.admin_audit_logs(actor_user_id,target_user_id,action,after_data) values(auth.uid(),NEW.user_id,TG_OP,to_jsonb(NEW));
 elsif TG_OP = 'UPDATE' then
   insert into public.admin_audit_logs(actor_user_id,target_user_id,action,before_data,after_data) values(auth.uid(),NEW.user_id,TG_OP,to_jsonb(OLD),to_jsonb(NEW));
 else
   insert into public.admin_audit_logs(actor_user_id,target_user_id,action,before_data) values(auth.uid(),OLD.user_id,TG_OP,to_jsonb(OLD));
 end if;
 return null;
end $$;
create trigger admin_audit after insert or update or delete on public.admin_users
for each row execute function admin_private.audit_admin_change();
revoke all on all functions in schema admin_private from public, anon, authenticated, service_role;
alter table public.admin_users enable row level security;
alter table public.admin_audit_logs enable row level security;
revoke all on public.admin_users, public.admin_audit_logs from public, anon, authenticated, service_role;
revoke all on sequence public.admin_audit_logs_id_seq from public, anon, authenticated, service_role;
grant select on public.admin_users to authenticated;
create policy admin_read_self on public.admin_users for select to authenticated using (user_id = (select auth.uid()) and is_active);
-- No client write policies, no audit read policies, no public privileged RPC in STEP 04.
-- This function returns role information only; it is NOT proof of Google session provenance.
create function public.current_admin_role() returns public.admin_role
language sql stable security invoker set search_path = '' as $$
 select role from public.admin_users where user_id = (select auth.uid()) and is_active
$$;
revoke all on function public.current_admin_role() from public, anon, authenticated, service_role;
grant execute on function public.current_admin_role() to authenticated;
commit;
