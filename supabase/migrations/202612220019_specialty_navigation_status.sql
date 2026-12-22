begin;
-- Preserve publication decisions; synchronize navigation visibility.
lock table public.specialties in share row exclusive mode;
update public.specialties set show_in_navigation=is_active,updated_at=clock_timestamp() where show_in_navigation is distinct from is_active;
alter table public.specialties alter column show_in_navigation set default false;
alter table public.specialties add constraint specialties_active_navigation_equal check (is_active=show_in_navigation);
create or replace function public.admin_save_specialty(p_actor uuid,p_id uuid,p_version timestamptz,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare old_row public.specialties; new_row public.specialties; parent_row public.specialties; parent_key uuid; path text; active boolean; published boolean; home boolean; nav_order integer; home_position integer; asset_path text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 lock table public.specialties in share row exclusive mode;
 if p_id is not null then select * into old_row from public.specialties where id=p_id and updated_at=p_version; if not found then raise exception 'Conflict'; end if; end if;
 path:=p_data->>'href'; parent_key:=(p_data->>'parent_id')::uuid; active:=(p_data->>'is_active')::boolean; published:=(p_data->>'is_published')::boolean; home:=(p_data->>'show_on_home')::boolean; nav_order:=1; home_position:=case when home then (p_data->>'home_order')::integer else null end;
 if path !~ '^/(vascular|general)(/[a-z0-9]+(-[a-z0-9]+)*){0,2}$' then raise exception 'Invalid input'; end if;
 if active is distinct from published then raise exception 'Invalid status'; end if;
 if p_id is not null and old_row.parent_id is null and (parent_key is not null or path<>old_row.href) then raise exception 'Root is fixed'; end if;
 if parent_key is null then
 if p_id is null or old_row.parent_id is not null then raise exception 'Root is fixed'; end if;
 else
 select * into parent_row from public.specialties where id=parent_key;
 if not found or parent_key=p_id or parent_row.parent_id=p_id then raise exception 'Invalid parent'; end if;
 if parent_row.parent_id is not null and (exists(select 1 from public.specialties where id=parent_row.parent_id and parent_id is not null) or exists(select 1 from public.specialties where parent_id=p_id)) then raise exception 'Invalid depth'; end if;
 end if;
 if p_id is not null and parent_key is not distinct from old_row.parent_id then nav_order:=old_row.navigation_order; else select coalesce(max(navigation_order),0)+1 into nav_order from public.specialties where parent_id is not distinct from parent_key; end if;
 if nav_order>10000 then raise exception 'Invalid order'; end if;
 asset_path:=old_row.image_asset_path;
 home:=coalesce(old_row.show_on_home,false) and active; home_position:=case when home then old_row.home_order else null end;
 if asset_path is not null and asset_path !~ '^specialties/home/[0-9a-f-]{36}\.webp$' then raise exception 'Invalid image path'; end if;
 if home and (not active or not published or asset_path is null or home_position is null or home_position not between 1 and 10000) then raise exception 'Invalid home settings'; end if;
 if p_id is null then
 insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,show_on_home,navigation_order,home_order,image_asset_path) values(replace(substr(path,2),'/','-')||'-'||gen_random_uuid()::text,parent_key,p_data->>'name',path,active,published,active,home,nav_order,home_position,asset_path) returning * into new_row;
 else
 update public.specialties set parent_id=parent_key,href=path,name=p_data->>'name',is_active=active,is_published=published,show_in_navigation=active,show_on_home=home,navigation_order=nav_order,home_order=home_position,image_asset_path=asset_path,updated_at=clock_timestamp() where id=p_id returning * into new_row;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'specialties',new_row.id::text,case when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(old_row) end,to_jsonb(new_row));
 if p_id is not null and parent_key is distinct from old_row.parent_id then
  if (select count(*) from public.specialties where parent_id is not distinct from old_row.parent_id)>=2 then
   perform public.admin_reorder_specialties(p_actor,old_row.parent_id,(select jsonb_agg(jsonb_build_object('id',id,'version',updated_at) order by navigation_order) from public.specialties where parent_id is not distinct from old_row.parent_id));
  else
   with before_row as (select * from public.specialties where parent_id is not distinct from old_row.parent_id and navigation_order<>1), changed as (update public.specialties s set navigation_order=1,updated_at=clock_timestamp() from before_row b where s.id=b.id returning s.*) insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) select p_actor,'specialties',c.id::text,'UPDATE',to_jsonb(b),to_jsonb(c) from changed c join before_row b on b.id=c.id;
  end if;
 end if;
end $$;
revoke all on function public.admin_save_specialty(uuid,uuid,timestamptz,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_specialty(uuid,uuid,timestamptz,jsonb) to service_role;
commit;
