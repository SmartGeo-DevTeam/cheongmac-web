begin;
-- Only the server secret role can invoke these RPCs. The application verifies Google proof first.
create or replace function public.admin_list_members(p_actor uuid, p_admins boolean, p_page integer, p_focus uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
 if not exists (select 1 from public.admin_users where user_id=p_actor and role='super_admin' and is_active) then raise exception 'Forbidden'; end if;
 with members as materialized (
   select u.id, u.email, a.role, u.created_at, u.last_sign_in_at,
     exists(select 1 from auth.identities i where i.user_id=u.id and i.provider='google') as google,
     row_number() over(order by u.created_at desc, u.id) as rn
   from auth.users u left join public.admin_users a on a.user_id=u.id and a.is_active
   where (a.user_id is not null)=p_admins
 ), bounds as (
   select count(*) as total, greatest(1, least(greatest(coalesce(p_page,1),1)::bigint, greatest(1,(count(*)+9)/10))) as requested,
     max(case when id=p_focus then (rn-1)/10+1 end) as focused from members
 ), selected as (select total, coalesce(focused,requested) as page from bounds)
 select jsonb_build_object('total',s.total,'page',s.page,'rows',coalesce((select jsonb_agg(to_jsonb(m)-'rn' order by m.rn) from members m where m.rn between (s.page-1)*10+1 and s.page*10),'[]'::jsonb)) into result from selected s;
 return result;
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
   insert into public.admin_users(user_id,role,is_active) values(p_target,'admin',true)
   on conflict(user_id) do update set is_active=true where public.admin_users.role='admin' and not public.admin_users.is_active;
   if not found then raise exception 'Already active'; end if;
 else
   update public.admin_users set is_active=false where user_id=p_target and role='admin' and is_active;
   if not found then raise exception 'Not an active administrator'; end if;
 end if;
end $$;
revoke all on function public.admin_list_members(uuid,boolean,integer,uuid), public.admin_change_member_role(uuid,uuid,boolean) from public, anon, authenticated, service_role;
grant execute on function public.admin_list_members(uuid,boolean,integer,uuid), public.admin_change_member_role(uuid,uuid,boolean) to service_role;
commit;
