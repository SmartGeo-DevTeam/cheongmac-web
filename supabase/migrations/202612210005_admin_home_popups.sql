begin;
create table public.admin_content_audit_logs (id bigint generated always as identity primary key, actor_user_id uuid not null, entity text not null, entity_id text not null, action text not null check(action in ('INSERT','UPDATE','DELETE')), before_data jsonb, after_data jsonb, created_at timestamptz not null default now());
alter table public.admin_content_audit_logs enable row level security;
revoke all on public.admin_content_audit_logs from public, anon, authenticated, service_role;
grant select on public.admin_content_audit_logs to service_role;
create function public.admin_mutate_home_popup(p_actor uuid,p_id text,p_version timestamptz,p_operation text,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare previous public.home_cover_popups; current_row public.home_cover_popups; verb text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden'; end if;
 lock table public.home_cover_popups in share row exclusive mode;
 if p_id is not null then select * into previous from public.home_cover_popups where id=p_id and updated_at=p_version; if not found then raise exception 'Conflict'; end if; end if;
 if p_operation='delete' and p_id is not null then delete from public.home_cover_popups where id=p_id; verb:='DELETE';
 elsif p_operation='save' then
 if p_id is null then insert into public.home_cover_popups(title,lines,background_color,icon,desktop_order,mobile_order,link_url,is_active) values(p_data->>'title',array(select jsonb_array_elements_text(p_data->'lines')),p_data->>'background_color',p_data->>'icon',(p_data->>'desktop_order')::integer,(p_data->>'mobile_order')::integer,p_data->>'link_url',(p_data->>'is_active')::boolean) returning * into current_row; verb:='INSERT';
 else update public.home_cover_popups set title=p_data->>'title',lines=array(select jsonb_array_elements_text(p_data->'lines')),background_color=p_data->>'background_color',icon=p_data->>'icon',desktop_order=(p_data->>'desktop_order')::integer,mobile_order=(p_data->>'mobile_order')::integer,link_url=p_data->>'link_url',is_active=(p_data->>'is_active')::boolean where id=p_id returning * into current_row; verb:='UPDATE'; end if;
 else raise exception 'Invalid operation'; end if;
 if (select count(*) from public.home_cover_popups where is_active)>3 then raise exception 'Active limit'; end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'home_cover_popups',coalesce(current_row.id,previous.id),verb,case when verb<>'INSERT' then to_jsonb(previous) end,case when verb<>'DELETE' then to_jsonb(current_row) end);
end $$;
revoke all on function public.admin_mutate_home_popup(uuid,text,timestamptz,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_mutate_home_popup(uuid,text,timestamptz,text,jsonb) to service_role;
commit;
