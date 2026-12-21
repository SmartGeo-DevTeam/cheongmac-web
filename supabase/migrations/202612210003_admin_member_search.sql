begin;
-- Only the server secret role can invoke these RPCs. The application verifies Google proof first.
create or replace function public.admin_search_members(p_actor uuid, p_admins boolean, p_page integer, p_focus uuid, p_query text)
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
     and (coalesce(btrim(p_query), '') = '' or strpos(lower(coalesce(u.email, '')), lower(left(btrim(p_query),254))) > 0)
 ), bounds as (
   select count(*) as total, greatest(1, least(greatest(coalesce(p_page,1),1)::bigint, greatest(1,(count(*)+9)/10))) as requested,
     max(case when id=p_focus then (rn-1)/10+1 end) as focused from members
 ), selected as (select total, coalesce(focused,requested) as page from bounds)
 select jsonb_build_object('total',s.total,'page',s.page,'rows',coalesce((select jsonb_agg(to_jsonb(m)-'rn' order by m.rn) from members m where m.rn between (s.page-1)*10+1 and s.page*10),'[]'::jsonb)) into result from selected s;
 return result;
end $$;
revoke all on function public.admin_search_members(uuid,boolean,integer,uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.admin_search_members(uuid,boolean,integer,uuid,text) to service_role;
commit;
