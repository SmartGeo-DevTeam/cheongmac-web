begin;
lock table public.home_hero_slides in access exclusive mode;
alter table public.home_hero_slides alter column sort_order drop not null;
update public.home_hero_slides set sort_order=null where not is_active;
with ranked as (select id,row_number() over(order by sort_order,id)::integer as n from public.home_hero_slides where is_active) update public.home_hero_slides p set sort_order=r.n from ranked r where p.id=r.id and p.sort_order is distinct from r.n;
alter table public.home_hero_slides add constraint home_slide_order_unique unique(sort_order) deferrable initially deferred;
alter table public.home_hero_slides add constraint home_slide_active_order_check check ((is_active and sort_order is not null) or (not is_active and sort_order is null));
create function public.admin_mutate_home_slide(p_actor uuid,p_id text,p_version timestamptz,p_operation text,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare previous public.home_hero_slides; current_row public.home_hero_slides; verb text; target integer; total integer; next_active boolean; snapshot jsonb; shifted record;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden'; end if;
 lock table public.home_hero_slides in share row exclusive mode;
 if p_id is not null then select * into previous from public.home_hero_slides where id=p_id and updated_at=p_version; if not found then raise exception 'Conflict'; end if; end if;
 select count(*) into total from public.home_hero_slides where is_active;
 select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) into snapshot from public.home_hero_slides r;
 if p_operation='save' then
 next_active := (p_data->>'is_active')::boolean;
 if next_active then
 target := (p_data->>'sort_order')::integer;
 if target is null or target < 1 or target > total + (case when coalesce(previous.is_active,false) then 0 else 1 end) then raise exception 'Invalid order'; end if;
 if not coalesce(previous.is_active,false) then update public.home_hero_slides set sort_order=sort_order+1 where sort_order>=target;
 elsif target<previous.sort_order then update public.home_hero_slides set sort_order=sort_order+1 where sort_order>=target and sort_order<previous.sort_order;
 elsif target>previous.sort_order then update public.home_hero_slides set sort_order=sort_order-1 where sort_order>previous.sort_order and sort_order<=target; end if;
 else
 target := null;
 if previous.is_active then update public.home_hero_slides set sort_order=sort_order-1 where sort_order>previous.sort_order; end if;
 end if;
 end if;
 if p_operation='delete' and p_id is not null then delete from public.home_hero_slides where id=p_id; update public.home_hero_slides set sort_order=sort_order-1 where sort_order>previous.sort_order; verb:='DELETE';
 elsif p_operation='save' then
 if p_id is null then insert into public.home_hero_slides(title,title_highlight,description_lines,desktop_asset_path,mobile_asset_path,action_type,action_label,link_url,sort_order,is_active) values(p_data->>'title',p_data->>'title_highlight',array(select jsonb_array_elements_text(p_data->'description_lines')),p_data->>'desktop_asset_path',p_data->>'mobile_asset_path',p_data->>'action_type',p_data->>'action_label',p_data->>'link_url',target,next_active) returning * into current_row; verb:='INSERT';
 else update public.home_hero_slides set title=p_data->>'title',title_highlight=p_data->>'title_highlight',description_lines=array(select jsonb_array_elements_text(p_data->'description_lines')),desktop_asset_path=p_data->>'desktop_asset_path',mobile_asset_path=p_data->>'mobile_asset_path',action_type=p_data->>'action_type',action_label=p_data->>'action_label',link_url=p_data->>'link_url',sort_order=target,is_active=next_active where id=p_id returning * into current_row; verb:='UPDATE'; end if;
 else raise exception 'Invalid operation'; end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'home_hero_slides',coalesce(current_row.id,previous.id),verb,case when verb<>'INSERT' then to_jsonb(previous) end,case when verb<>'DELETE' then to_jsonb(current_row) end);
 for shifted in select b.value as before_data,to_jsonb(r) as after_data,r.id from jsonb_array_elements(snapshot) b join public.home_hero_slides r on r.id=b.value->>'id' where r.id is distinct from coalesce(current_row.id,previous.id) and r.sort_order is distinct from (b.value->>'sort_order')::integer loop
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'home_hero_slides',shifted.id,'UPDATE',shifted.before_data,shifted.after_data);
 end loop;
end $$;
revoke insert,update,delete on public.home_hero_slides from service_role;
revoke all on function public.admin_mutate_home_slide(uuid,text,timestamptz,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_mutate_home_slide(uuid,text,timestamptz,text,jsonb) to service_role;
commit;