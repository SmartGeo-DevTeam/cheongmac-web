begin;
create or replace function public.admin_save_home_specialty(p_actor uuid,p_id uuid,p_version timestamptz,p_visible boolean,p_order integer,p_asset text) returns void language plpgsql security definer set search_path='' as $$
declare old_row public.specialties; new_row public.specialties;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 lock table public.specialties in share row exclusive mode;
 select * into old_row from public.specialties where id=p_id and updated_at=p_version;
 if not found then raise exception 'Conflict'; end if;
 if old_row.parent_id is null or old_row.href !~ '^/(vascular|general)/' then raise exception 'Invalid specialty'; end if;
 if p_visible is null or p_asset is null or p_asset !~ '^specialties/home/[0-9a-f-]{36}\.webp$' then raise exception 'Invalid image'; end if;
 if p_visible and (not old_row.is_active or not old_row.is_published or p_order is null or p_order not between 1 and 10000) then raise exception 'Invalid home settings'; end if;
 update public.specialties set image_asset_path=p_asset,show_on_home=p_visible,home_order=case when p_visible then p_order else null end,updated_at=clock_timestamp() where id=p_id returning * into new_row;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'home_specialties',p_id::text,'UPDATE',to_jsonb(old_row),to_jsonb(new_row));
end $$;
revoke all on function public.admin_save_home_specialty(uuid,uuid,timestamptz,boolean,integer,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_home_specialty(uuid,uuid,timestamptz,boolean,integer,text) to service_role;
commit;
