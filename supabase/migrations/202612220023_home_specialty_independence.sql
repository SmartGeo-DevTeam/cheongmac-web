begin;
update admin_private.guard set revision=revision+1 where id=1;
lock table public.specialties in access exclusive mode;
-- Locate the original unnamed check by its exact column dependencies.
do $$
declare c record; n integer:=0;
begin
 for c in select conname from pg_constraint where conrelid='public.specialties'::regclass and contype='c' and pg_get_constraintdef(oid) like '%show_on_home%' and pg_get_constraintdef(oid) like '%is_active%' and pg_get_constraintdef(oid) like '%is_published%' and pg_get_constraintdef(oid) like '%image_asset_path%' and pg_get_constraintdef(oid) like '%home_order%' loop
  execute format('alter table public.specialties drop constraint %I',c.conname); n:=n+1;
 end loop;
 if n<>1 then raise exception 'Unexpected home constraint count: %',n; end if;
end $$;
alter table public.specialties add constraint specialties_home_independent_check check (not show_on_home or (parent_id is not null and href ~ '^/(vascular|general)/' and image_asset_path is not null and image_asset_path ~ '^specialties/home/[0-9a-f-]{36}\.webp$' and home_order is not null and home_order between 1 and 10000));
create or replace function admin_private.sync_menu_status(p_actor uuid) returns void language plpgsql security definer set search_path='' as $$
declare changed_count integer;
begin
 loop
  with before_rows as materialized (select s.* from public.specialties s where exists(select 1 from public.specialties c where c.parent_id=s.id) and s.is_active is distinct from exists(select 1 from public.specialties c where c.parent_id=s.id and c.is_active)),
  changed as (update public.specialties s set is_active=not b.is_active,is_published=not b.is_active,show_in_navigation=not b.is_active,updated_at=clock_timestamp() from before_rows b where s.id=b.id returning s.*)
  insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) select p_actor,'specialties',c.id::text,'UPDATE',to_jsonb(b),to_jsonb(c) from changed c join before_rows b on b.id=c.id where p_actor is not null;
  -- The update CTE runs even when no audit rows are inserted during migration.
  exit when not exists(select 1 from public.specialties s where exists(select 1 from public.specialties c where c.parent_id=s.id) and s.is_active is distinct from exists(select 1 from public.specialties c where c.parent_id=s.id and c.is_active));
 end loop;
end $$;
revoke all on function admin_private.sync_menu_status(uuid) from public,anon,authenticated,service_role;


create or replace function public.admin_save_specialty(p_actor uuid,p_id uuid,p_version timestamptz,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare old_row public.specialties; new_row public.specialties; parent_row public.specialties; parent_key uuid; path text; active boolean; published boolean; home boolean; nav_order integer; home_position integer; asset_path text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 lock table public.specialties in share row exclusive mode;
 if p_id is not null then select * into old_row from public.specialties where id=p_id and updated_at=p_version; if not found then raise exception 'Conflict'; end if; end if;
 path:=p_data->>'href'; parent_key:=(p_data->>'parent_id')::uuid; active:=(p_data->>'is_active')::boolean; published:=(p_data->>'is_published')::boolean; home:=(p_data->>'show_on_home')::boolean; nav_order:=1; home_position:=case when home then (p_data->>'home_order')::integer else null end;
 if path !~ '^/(about|vascular|general|academics|community|guide)(/[a-z0-9]+(-[a-z0-9]+)*){0,2}$' then raise exception 'Invalid input'; end if;
 if active is distinct from published then raise exception 'Invalid status'; end if;
 if p_id is not null and old_row.parent_id is null and (parent_key is not null or path<>old_row.href) then raise exception 'Root is fixed'; end if;
 if parent_key is null then
 if p_id is not null and old_row.parent_id is not null then raise exception 'Root is fixed'; end if;
 else
 select * into parent_row from public.specialties where id=parent_key;
 if not found or parent_key=p_id or parent_row.parent_id=p_id then raise exception 'Invalid parent'; end if;
 if parent_row.parent_id is not null and (exists(select 1 from public.specialties where id=parent_row.parent_id and parent_id is not null) or exists(select 1 from public.specialties where parent_id=p_id)) then raise exception 'Invalid depth'; end if;
 end if;
 if p_id is not null and parent_key is not distinct from old_row.parent_id then nav_order:=old_row.navigation_order; else select coalesce(max(navigation_order),0)+1 into nav_order from public.specialties where parent_id is not distinct from parent_key; end if;
 if nav_order>10000 then raise exception 'Invalid order'; end if;
 asset_path:=old_row.image_asset_path;
 home:=coalesce(old_row.show_on_home,false); home_position:=case when home then old_row.home_order else null end;
 if asset_path is not null and asset_path !~ '^specialties/home/[0-9a-f-]{36}\.webp$' then raise exception 'Invalid image path'; end if;
 if home and (parent_key is null or path !~ '^/(vascular|general)/' or asset_path is null or home_position is null or home_position not between 1 and 10000) then raise exception 'Invalid home settings'; end if;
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
 perform admin_private.sync_menu_status(p_actor);
end $$;
revoke all on function public.admin_save_specialty(uuid,uuid,timestamptz,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_specialty(uuid,uuid,timestamptz,jsonb) to service_role;


create or replace function public.admin_save_home_specialty(p_actor uuid,p_id uuid,p_version timestamptz,p_visible boolean,p_order integer,p_asset text) returns void language plpgsql security definer set search_path='' as $$
declare old_row public.specialties; new_row public.specialties; next_order integer;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 lock table public.specialties in share row exclusive mode;
 select * into old_row from public.specialties where id=p_id and updated_at=p_version;
 if not found then raise exception 'Conflict'; end if;
 if old_row.parent_id is null or old_row.href !~ '^/(vascular|general)/' then raise exception 'Invalid specialty'; end if;
 if p_visible is null or p_asset is null or p_asset !~ '^specialties/home/[0-9a-f-]{36}\.webp$' then raise exception 'Invalid image'; end if;
 if p_visible and (p_order is null or p_order not between 1 and 10000) then raise exception 'Invalid home settings'; end if;
 if p_visible then
  if old_row.show_on_home then next_order:=old_row.home_order;
  else select coalesce(max(home_order),0)+1 into next_order from public.specialties where show_on_home; end if;
  if next_order not between 1 and 10000 then raise exception 'Invalid order'; end if;
 end if;
 update public.specialties set image_asset_path=p_asset,show_on_home=p_visible,home_order=case when p_visible then next_order else null end,updated_at=clock_timestamp() where id=p_id returning * into new_row;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'home_specialties',p_id::text,'UPDATE',to_jsonb(old_row),to_jsonb(new_row));
end $$;
revoke all on function public.admin_save_home_specialty(uuid,uuid,timestamptz,boolean,integer,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_home_specialty(uuid,uuid,timestamptz,boolean,integer,text) to service_role;
create or replace function public.admin_move_home_order(p_actor uuid,p_kind text,p_id text,p_version timestamptz,p_other text,p_other_version timestamptz,p_direction integer) returns void language plpgsql security definer set search_path='' as $$
declare tbl text; ord text; predicate text; entity_name text; a jsonb; b jsonb; neighbor text; ao integer; bo integer; item jsonb; after_row jsonb;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_direction is null or p_direction not in (-1,1) or p_id is null or p_other is null or p_id=p_other then raise exception 'Invalid move'; end if;
 case p_kind
 when 'popups' then tbl:='home_cover_popups';ord:='sort_order';predicate:='is_active';entity_name:=tbl;
 when 'slides' then tbl:='home_hero_slides';ord:='sort_order';predicate:='is_active';entity_name:=tbl;
 when 'specialties' then tbl:='specialties';ord:='home_order';predicate:='show_on_home';entity_name:='home_specialties';
 else raise exception 'Invalid kind'; end case;
 execute format('lock table public.%I in share row exclusive mode',tbl);
 execute format('select to_jsonb(t) from public.%I t where id::text=$1 and updated_at=$2 and (%s)',tbl,predicate) into a using p_id,p_version;
 execute format('select to_jsonb(t) from public.%I t where id::text=$1 and updated_at=$2 and (%s)',tbl,predicate) into b using p_other,p_other_version;
 if a is null or b is null then raise exception 'Conflict'; end if;
 ao:=(a->>ord)::integer;bo:=(b->>ord)::integer;
 execute format('select id::text from public.%I where (%s) and %I %s $1 order by %I %s limit 1',tbl,predicate,ord,case when p_direction=-1 then '<' else '>' end,ord,case when p_direction=-1 then 'desc' else 'asc' end) into neighbor using ao;
 if neighbor is distinct from p_other then raise exception 'Conflict'; end if;
 execute format('update public.%I set %I=case when id::text=$1 then $3 else $4 end,updated_at=clock_timestamp() where id::text in ($1,$2)',tbl,ord) using p_id,p_other,bo,ao;
 for item in select value from jsonb_array_elements(jsonb_build_array(a,b)) loop
 execute format('select to_jsonb(t) from public.%I t where id::text=$1',tbl) into after_row using item->>'id';
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,entity_name,item->>'id','UPDATE',item,after_row);
 end loop;
end $$;
revoke all on function public.admin_move_home_order(uuid,text,text,timestamptz,text,timestamptz,integer) from public,anon,authenticated,service_role;
grant execute on function public.admin_move_home_order(uuid,text,text,timestamptz,text,timestamptz,integer) to service_role;

commit;
