begin;
create function public.admin_move_doctor(p_actor uuid,p_id uuid,p_version timestamptz,p_neighbor uuid,p_neighbor_version timestamptz,p_direction integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a public.doctors%rowtype; b public.doctors%rowtype; r public.doctors%rowtype; old_row jsonb; new_row jsonb;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found then raise exception 'Missing admin guard'; end if;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_direction is null or p_direction not in (-1,1) then raise exception 'Invalid direction' using errcode='22023'; end if;
 lock table public.doctors in share row exclusive mode;
 select * into a from public.doctors where id=p_id and status='active' and updated_at=p_version;
 if not found then raise exception 'Conflict' using errcode='40001'; end if;
 select * into b from public.doctors where status='active' and (sort_order-a.sort_order)*p_direction>0 order by abs(sort_order-a.sort_order) limit 1;
 if not found or b.id is distinct from p_neighbor or b.updated_at is distinct from p_neighbor_version then raise exception 'Neighbor conflict' using errcode='40001'; end if;
 set constraints all deferred;
 with ranked as materialized (select d.id,to_jsonb(d) as before_data,row_number() over(order by case when d.id=a.id then b.sort_order when d.id=b.id then a.sort_order else d.sort_order end)::integer as n from public.doctors d where d.status='active'), changed as (update public.doctors d set sort_order=q.n from ranked q where d.id=q.id and d.sort_order<>q.n returning d.id,q.before_data,to_jsonb(d) as after_data)
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) select p_actor,'doctors',id::text,'UPDATE',before_data,after_data from changed;
 set constraints all immediate;
 return (select coalesce(jsonb_agg(to_jsonb(d) order by d.sort_order),'[]'::jsonb) from public.doctors d where status='active');
end $$;
create function public.admin_save_doctor_asset(p_actor uuid,p_id uuid,p_version timestamptz,p_type text,p_path text,p_mime text,p_size bigint,p_width integer,p_height integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare d public.doctors%rowtype; a public.doctor_assets%rowtype; b public.doctor_assets%rowtype; v_version timestamptz; v_action text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found then raise exception 'Missing admin guard'; end if;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 select * into d from public.doctors where id=p_id and updated_at=p_version for update;
 if not found then raise exception 'Conflict' using errcode='40001'; end if;
 if d.status='retired' or p_type is null or p_type not in ('profile_desktop','profile_mobile','detail','home','motion') then raise exception 'Invalid asset operation' using errcode='22023'; end if;
 select * into a from public.doctor_assets where doctor_id=p_id and asset_type=p_type;
 if p_path is null then
  if d.status='active' and p_type='profile_desktop' then raise exception 'Required profile' using errcode='22023'; end if;
  if a.id is null then return jsonb_build_object('updated_at',d.updated_at,'asset',null,'old_path',null); end if;
  delete from public.doctor_assets where id=a.id; v_action:='DELETE';
 else
  if a.id is not null and row(a.asset_path,a.mime_type,a.file_size,a.width,a.height) is not distinct from row(p_path,p_mime,p_size,p_width,p_height) then return jsonb_build_object('updated_at',d.updated_at,'asset',to_jsonb(a),'old_path',null); end if;
  insert into public.doctor_assets(doctor_id,asset_type,asset_path,mime_type,file_size,width,height) values(p_id,p_type,p_path,p_mime,p_size,p_width,p_height)
  on conflict(doctor_id,asset_type) do update set asset_path=excluded.asset_path,mime_type=excluded.mime_type,file_size=excluded.file_size,width=excluded.width,height=excluded.height returning * into b;
  v_action:=case when a.id is null then 'INSERT' else 'UPDATE' end;
 end if;
 update public.doctors set updated_at=clock_timestamp() where id=p_id returning updated_at into v_version;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'doctor_assets',coalesce(b.id,a.id)::text,v_action,case when a.id is not null then to_jsonb(a) end,case when b.id is not null then to_jsonb(b) end);
 return jsonb_build_object('updated_at',v_version,'asset',case when b.id is not null then to_jsonb(b) end,'old_path',case when a.asset_path is distinct from p_path then a.asset_path end);
end $$;
revoke all on function public.admin_move_doctor(uuid,uuid,timestamptz,uuid,timestamptz,integer) from public,anon,authenticated,service_role;
grant execute on function public.admin_move_doctor(uuid,uuid,timestamptz,uuid,timestamptz,integer) to service_role;
revoke all on function public.admin_save_doctor_asset(uuid,uuid,timestamptz,text,text,text,bigint,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_asset(uuid,uuid,timestamptz,text,text,text,bigint,integer,integer) to service_role;
commit;
