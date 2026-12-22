begin;
create or replace function public.admin_list_audit_history(p_actor uuid, p_page integer default 1)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
 if not exists(select 1 from public.admin_users where user_id=p_actor and role='super_admin' and is_active) then raise exception 'forbidden' using errcode='42501'; end if;
 if p_page is null or p_page < 1 or p_page > 1000000 then raise exception 'invalid page'; end if;
 with combined as (
 select 'members'::text as source,id,actor_user_id,'admin_users'::text as entity,target_user_id::text as entity_id,action,before_data,after_data,created_at from public.admin_audit_logs
 union all
 select 'content',id,actor_user_id,entity,entity_id,action,before_data,after_data,created_at from public.admin_content_audit_logs
 ), page_rows as (select * from combined order by created_at desc,source,id desc limit 20 offset ((p_page-1)*20))
 select jsonb_build_object('total',(select count(*) from combined),'rows',coalesce((select jsonb_agg(to_jsonb(r)||jsonb_build_object('actor_email',u.email) order by r.created_at desc,r.source,r.id desc) from page_rows r left join auth.users u on u.id=r.actor_user_id),'[]'::jsonb)) into result;
 return result;
end; $$;
revoke all on function public.admin_list_audit_history(uuid,integer) from public,anon,authenticated;
grant execute on function public.admin_list_audit_history(uuid,integer) to service_role;
commit;
