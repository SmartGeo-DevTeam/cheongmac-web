begin;
alter table public.admin_users
 add column if not exists display_name text check (char_length(display_name) between 1 and 60),
 add column if not exists requested_at timestamptz;

-- Only the verified Google session's user id is passed by the server.
create or replace function public.admin_request_access(p_actor uuid,p_submit boolean)
returns text language plpgsql security definer set search_path='' as $$
declare current_row public.admin_users;
begin
 if p_submit then update admin_private.guard set revision=revision+1 where id=1; end if;
 if not exists(select 1 from auth.identities where user_id=p_actor and provider='google') then
   raise exception 'Forbidden' using errcode='42501';
 end if;
 select * into current_row from public.admin_users where user_id=p_actor;
 if current_row.is_active or current_row.role='super_admin' then return 'blocked'; end if;
 if current_row.requested_at is not null then return 'pending'; end if;
 if p_submit is not true then return 'available'; end if;
 perform set_config('request.jwt.claim.sub',p_actor::text,true);
 insert into public.admin_users(user_id,role,is_active,requested_at)
 values(p_actor,'admin',false,clock_timestamp())
 on conflict(user_id) do update set requested_at=excluded.requested_at
 where not public.admin_users.is_active and public.admin_users.role='admin' and public.admin_users.requested_at is null;
 if not found then raise exception 'Conflict'; end if;
 return 'pending';
end $$;

create or replace function public.admin_edit_account_name(p_actor uuid,p_target uuid,p_name text,p_version timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role='super_admin') then
   raise exception 'Forbidden' using errcode='42501';
 end if;
 if p_name is null or length(btrim(p_name))>60 or p_name ~ '[[:cntrl:]]' then raise exception 'Invalid name'; end if;
 perform set_config('request.jwt.claim.sub',p_actor::text,true);
 update public.admin_users set display_name=nullif(btrim(p_name),'')
 where user_id=p_target and updated_at=p_version and (is_active or requested_at is not null);
 if not found then raise exception 'Conflict' using errcode='40001'; end if;
end $$;
create or replace function public.admin_change_member_role(p_actor uuid, p_target uuid, p_grant boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
 -- Same serialization row used by existing admin_guard trigger.
 update admin_private.guard set revision=revision+1 where id=1;
 if p_actor is null or p_target is null or p_grant is null or p_actor=p_target or not exists (select 1 from public.admin_users where user_id=p_actor and role='super_admin' and is_active) then raise exception 'Forbidden'; end if;
 if exists(select 1 from public.admin_users where user_id=p_target and role='super_admin') then raise exception 'Protected role'; end if;
 -- Preserve existing audit trigger actor attribution within this transaction.
 perform set_config('request.jwt.claim.sub',p_actor::text,true);
 if p_grant then
   if not exists(select 1 from auth.identities where user_id=p_target and provider='google') then raise exception 'Google identity required'; end if;
   update public.admin_users set is_active=true, requested_at=null
   where user_id=p_target and role='admin' and not is_active and requested_at is not null;
   if not found then raise exception 'Pending request required'; end if;
 else
   update public.admin_users set is_active=false,requested_at=null where user_id=p_target and role='admin' and is_active;
   if not found then raise exception 'Not an active administrator'; end if;
 end if;
end $$;
create or replace function public.admin_search_members(p_actor uuid, p_admins boolean, p_page integer, p_focus uuid, p_query text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
 if not exists (select 1 from public.admin_users where user_id=p_actor and role='super_admin' and is_active) then raise exception 'Forbidden'; end if;
 with members as materialized (
   select u.id, u.email, case when a.is_active then a.role end as role, a.display_name, a.updated_at, a.requested_at, u.created_at, u.last_sign_in_at,
     exists(select 1 from auth.identities i where i.user_id=u.id and i.provider='google') as google,
     row_number() over(order by a.requested_at desc nulls last, u.created_at desc, u.id) as rn
   from auth.users u join public.admin_users a on a.user_id=u.id
   where p_admins is true and (a.is_active or a.requested_at is not null)
     and (coalesce(btrim(p_query), '') = '' or strpos(lower(coalesce(u.email, '')||' '||coalesce(a.display_name,'')), lower(left(btrim(p_query),254))) > 0)
 ), bounds as (
   select count(*) as total, greatest(1, least(greatest(coalesce(p_page,1),1)::bigint, greatest(1,(count(*)+9)/10))) as requested,
     max(case when id=p_focus then (rn-1)/10+1 end) as focused from members
 ), selected as (select total, coalesce(focused,requested) as page from bounds)
 select jsonb_build_object('total',s.total,'page',s.page,'rows',coalesce((select jsonb_agg(to_jsonb(m)-'rn' order by m.rn) from members m where m.rn between (s.page-1)*10+1 and s.page*10),'[]'::jsonb)) into result from selected s;
 return result;
end $$;

revoke all on function public.admin_list_members(uuid,boolean,integer,uuid) from public,anon,authenticated,service_role;
revoke all on function public.admin_request_access(uuid,boolean), public.admin_edit_account_name(uuid,uuid,text,timestamptz), public.admin_change_member_role(uuid,uuid,boolean), public.admin_search_members(uuid,boolean,integer,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_request_access(uuid,boolean), public.admin_edit_account_name(uuid,uuid,text,timestamptz), public.admin_change_member_role(uuid,uuid,boolean), public.admin_search_members(uuid,boolean,integer,uuid,text) to service_role;
notify pgrst,'reload schema';
commit;
select count(*) filter(where is_active) as active_admins, count(*) filter(where not is_active and requested_at is not null) as pending_requests from public.admin_users;
