begin;
alter table public.home_cover_popups add column starts_on date, add column ends_on date, add constraint home_popup_dates check ((starts_on is null and ends_on is null) or (starts_on is not null and ends_on is not null and isfinite(starts_on) and isfinite(ends_on) and starts_on <= ends_on));
create or replace function public.admin_mutate_home_popup(p_actor uuid,p_id text,p_version timestamptz,p_operation text,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare previous public.home_cover_popups; current_row public.home_cover_popups; verb text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden'; end if;
 lock table public.home_cover_popups in share row exclusive mode;
 if p_id is not null then select * into previous from public.home_cover_popups where id=p_id and updated_at=p_version; if not found then raise exception 'Conflict'; end if; end if;
 if p_operation='delete' and p_id is not null then delete from public.home_cover_popups where id=p_id; verb:='DELETE';
 elsif p_operation='save' then
 if p_id is null then insert into public.home_cover_popups(title,lines,background_color,icon,desktop_order,mobile_order,link_url,is_active,starts_on,ends_on) values(p_data->>'title',array(select jsonb_array_elements_text(p_data->'lines')),p_data->>'background_color',p_data->>'icon',(p_data->>'desktop_order')::integer,(p_data->>'mobile_order')::integer,p_data->>'link_url',(p_data->>'is_active')::boolean,(p_data->>'starts_on')::date,(p_data->>'ends_on')::date) returning * into current_row; verb:='INSERT';
 else update public.home_cover_popups set title=p_data->>'title',lines=array(select jsonb_array_elements_text(p_data->'lines')),background_color=p_data->>'background_color',icon=p_data->>'icon',desktop_order=(p_data->>'desktop_order')::integer,mobile_order=(p_data->>'mobile_order')::integer,link_url=p_data->>'link_url',is_active=(p_data->>'is_active')::boolean,starts_on=(p_data->>'starts_on')::date,ends_on=(p_data->>'ends_on')::date where id=p_id returning * into current_row; verb:='UPDATE'; end if;
 else raise exception 'Invalid operation'; end if;
 if exists (select 1 from public.home_cover_popups a where a.is_active and (select count(*) from public.home_cover_popups b where b.is_active and coalesce(b.starts_on,'-infinity'::date)<=coalesce(a.starts_on,'-infinity'::date) and coalesce(b.ends_on,'infinity'::date)>=coalesce(a.starts_on,'-infinity'::date))>3) then raise exception 'Active limit'; end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'home_cover_popups',coalesce(current_row.id,previous.id),verb,case when verb<>'INSERT' then to_jsonb(previous) end,case when verb<>'DELETE' then to_jsonb(current_row) end);
end $$;
-- All application writes must pass through the serialized RPC.
revoke insert, update, delete on public.home_cover_popups from service_role;
commit;
