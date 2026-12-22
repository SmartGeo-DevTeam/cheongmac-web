begin;
create or replace function public.admin_search_audit_history_v3(p_actor uuid, p_page integer, p_email text, p_from date, p_to date, p_target text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
 if not exists(select 1 from public.admin_users where user_id=p_actor and role='super_admin' and is_active) then raise exception 'forbidden' using errcode='42501'; end if;
 if p_page is null or p_page < 1 or p_page > 1000000 then raise exception 'invalid page'; end if;
 if (p_from is null) <> (p_to is null) or p_from > p_to or length(coalesce(p_email,'')) > 254 or length(coalesce(p_target,'')) > 128 then raise exception 'invalid filter'; end if;
 with combined as (
 select 'members'::text as source,id,actor_user_id,'admin_users'::text as entity,target_user_id::text as entity_id,action,before_data,after_data,created_at from public.admin_audit_logs
 union all
 select 'content',id,actor_user_id,entity,entity_id,action,before_data,after_data,created_at from public.admin_content_audit_logs
 ), filtered as (
 select c.*,u.email as actor_email from combined c left join auth.users u on u.id=c.actor_user_id
 where (coalesce(p_email,'')='' or lower(coalesce(u.email,''))=lower(p_email))
 and (coalesce(p_target,'')='' or c.entity=p_target)
 and (p_from is null or c.created_at >= (p_from::timestamp at time zone 'Asia/Seoul'))
 and (p_to is null or c.created_at < ((p_to+1)::timestamp at time zone 'Asia/Seoul'))
 ), totals as (select count(*) as total from filtered), bounds as (select total,least(p_page,greatest(1,ceil(total/10.0)::integer)) as page from totals),
 page_rows as (select * from filtered order by created_at desc,source,id desc limit 10 offset (select (page-1)*10 from bounds))
 select jsonb_build_object('actors',coalesce((select jsonb_agg(e.email order by e.email) from (select distinct lower(u.email) as email from combined c join auth.users u on u.id=c.actor_user_id where u.email is not null and u.email <> '') e),'[]'::jsonb),'targets',coalesce((select jsonb_agg(t.entity order by t.entity) from (select distinct entity from combined where entity is not null and entity <> '') t),'[]'::jsonb),'total',b.total,'page',b.page,'rows',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc,r.source,r.id desc) from page_rows r),'[]'::jsonb)) into result from bounds b;
 return result;
end; $$;
revoke all on function public.admin_search_audit_history_v3(uuid,integer,text,date,date,text) from public,anon,authenticated;
grant execute on function public.admin_search_audit_history_v3(uuid,integer,text,date,date,text) to service_role;
commit;
