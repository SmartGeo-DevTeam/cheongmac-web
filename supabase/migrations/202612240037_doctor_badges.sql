begin;
update admin_private.guard set revision=revision+1 where id=1;
alter table public.qualifications add column color text not null default '#2563eb'
 check (color ~ '^#[0-9a-fA-F]{6}$');
alter table public.doctor_positions drop column is_active;
create or replace function public.admin_save_doctor_lookup_v3(
 p_actor uuid, p_kind text, p_id uuid, p_version timestamptz,
 p_name text, p_color text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_table text; v_name text; v_before jsonb; v_after jsonb;
 v_order integer; v_duplicate boolean; v_verb text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then
  raise exception 'Forbidden' using errcode='42501';
 end if;
 case p_kind when 'position' then v_table:='doctor_positions';
 when 'qualification' then v_table:='qualifications';
 else raise exception 'Invalid lookup kind' using errcode='22023'; end case;
 if (p_color is null or p_color !~ '^#[0-9a-fA-F]{6}$') then raise exception 'Invalid color' using errcode='22023'; end if;
 v_name:=btrim(p_name);
 if v_name is null or length(v_name) not between 1 and 120 or ((p_id is null) <> (p_version is null)) then
  raise exception 'Invalid lookup data' using errcode='22023';
 end if;
 execute format('lock table public.%I in share row exclusive mode',v_table);
 if p_id is not null then
  execute format('select to_jsonb(t) from public.%I t where id=$1 and updated_at=$2',v_table) into v_before using p_id,p_version;
  if v_before is null then raise exception 'Conflict' using errcode='40001'; end if;
 end if;
 execute format('select exists(select 1 from public.%I where lower(btrim(name))=lower($1) and id is distinct from $2)',v_table) into v_duplicate using v_name,p_id;
 if v_duplicate then raise exception 'Duplicate name' using errcode='23505'; end if;
 if p_id is null then
  execute format('select coalesce(max(sort_order),0)+1 from public.%I',v_table) into v_order;
  execute format('insert into public.%I as t(name,sort_order,color) values($1,$2,$3) returning to_jsonb(t)',v_table)
   into v_after using v_name,v_order,lower(p_color);
  v_verb:='INSERT';
 else
  if v_before->>'name'=v_name and v_before->>'color'=lower(p_color) then return v_before; end if;
  execute format('update public.%I as t set name=$1,color=$2 where id=$3 returning to_jsonb(t)',v_table)
   into v_after using v_name,lower(p_color),p_id;
  v_verb:='UPDATE';
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,v_table,v_after->>'id',v_verb,v_before,v_after);
 return v_after;
end $$;
revoke all on function public.admin_save_doctor_lookup_v3(uuid,text,uuid,timestamptz,text,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_lookup_v3(uuid,text,uuid,timestamptz,text,text) to service_role;
-- Older clients may still send the obsolete argument. It is never stored.
create or replace function public.admin_save_doctor_lookup_v2(
 p_actor uuid,p_kind text,p_id uuid,p_version timestamptz,p_name text,p_active boolean,p_color text
) returns jsonb language sql security definer set search_path='' as $$
 select public.admin_save_doctor_lookup_v3(p_actor,p_kind,p_id,p_version,p_name,
  coalesce(p_color,case when p_kind='position' then (select color from public.doctor_positions where id=p_id)
    else (select color from public.qualifications where id=p_id) end,'#2563eb'))
$$;
create or replace function public.admin_save_doctor_lookup(
 p_actor uuid,p_kind text,p_id uuid,p_version timestamptz,p_name text,p_active boolean
) returns jsonb language sql security definer set search_path='' as $$
 select public.admin_save_doctor_lookup_v2(p_actor,p_kind,p_id,p_version,p_name,p_active,null)
$$;
revoke all on function public.admin_save_doctor_lookup_v2(uuid,text,uuid,timestamptz,text,boolean,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_lookup_v2(uuid,text,uuid,timestamptz,text,boolean,text) to service_role;
revoke all on function public.admin_save_doctor_lookup(uuid,text,uuid,timestamptz,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_lookup(uuid,text,uuid,timestamptz,text,boolean) to service_role;
create or replace function public.admin_save_doctor(
 p_actor uuid, p_id uuid, p_version timestamptz, p_name text,
 p_english_name text, p_slug text, p_position_id uuid,
 p_introduction text, p_description text, p_status text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_before public.doctors%rowtype; v_after public.doctors%rowtype;
 v_name text:=btrim(p_name); v_slug text:=btrim(p_slug);
 v_english text:=nullif(btrim(p_english_name),'');
 v_intro text:=nullif(btrim(p_introduction),'');
 v_description text:=nullif(btrim(p_description),'');
 v_order integer; v_verb text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found then raise exception 'Missing admin guard'; end if;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then
  raise exception 'Forbidden' using errcode='42501';
 end if;
 if v_name is null or length(v_name) not between 1 and 120
 or v_slug is null or length(v_slug) not between 1 and 120 or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
 or length(v_english)>120 or length(v_intro)>2000 or length(v_description)>20000
 or p_status is null or p_status not in ('draft','active','retired')
 or ((p_id is null) <> (p_version is null)) then
  raise exception 'Invalid doctor data' using errcode='22023';
 end if;
 lock table public.doctors in share row exclusive mode;
 if p_id is not null then
  select * into v_before from public.doctors where id=p_id and updated_at=p_version;
  if not found then raise exception 'Conflict' using errcode='40001'; end if;
  if v_before.status='retired' then raise exception 'Retired doctor' using errcode='22023'; end if;
 elsif p_status<>'draft' then raise exception 'New doctor must be draft' using errcode='22023'; end if;
 if p_position_id is not null and (p_id is null or p_position_id is distinct from v_before.position_id)
 and not exists(select 1 from public.doctor_positions where id=p_position_id) then
  raise exception 'Invalid position' using errcode='22023';
 end if;
 if p_status='active' then
  if p_position_id is null then
   raise exception 'Position required' using errcode='22023';
  end if;
  if v_before.status='active' then v_order:=v_before.sort_order;
  else select coalesce(max(sort_order),0)+1 into v_order from public.doctors; end if;
 end if;
 if p_id is null then
  insert into public.doctors(name,english_name,slug,position_id,introduction,description,status)
  values(v_name,v_english,v_slug,p_position_id,v_intro,v_description,'draft') returning * into v_after;
  v_verb:='INSERT';
 else
  if row(v_before.name,v_before.english_name,v_before.slug,v_before.position_id,v_before.introduction,v_before.description,v_before.status)
   is not distinct from row(v_name,v_english,v_slug,p_position_id,v_intro,v_description,p_status) then return to_jsonb(v_before); end if;
  update public.doctors set name=v_name,english_name=v_english,slug=v_slug,position_id=p_position_id,
   introduction=v_intro,description=v_description,status=p_status,sort_order=v_order,
   retired_at=case when p_status='retired' then now() else null end
   where id=p_id returning * into v_after;
  v_verb:='UPDATE';
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'doctors',v_after.id::text,v_verb,case when p_id is null then null else to_jsonb(v_before) end,to_jsonb(v_after));
 return to_jsonb(v_after);
end $$;
revoke all on function public.admin_save_doctor(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text) to service_role;
create or replace function public.admin_delete_doctor_common(p_actor uuid,p_kind text,p_id uuid,p_version timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare b jsonb; t text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_kind='career' then t:='career_items'; if exists(select 1 from public.doctor_careers where career_item_id=p_id) then raise exception 'Linked' using errcode='23503'; end if;
 elsif p_kind='position' then t:='doctor_positions'; if exists(select 1 from public.doctors where position_id=p_id) then raise exception 'Linked' using errcode='23503'; end if;
 elsif p_kind='qualification' then t:='qualifications'; if exists(select 1 from public.doctor_qualifications where qualification_id=p_id) then raise exception 'Linked' using errcode='23503'; end if;
 else raise exception 'Invalid' using errcode='22023'; end if;
 execute format('delete from public.%I where id=$1 and updated_at=$2 returning to_jsonb(%I)',t,t) into b using p_id,p_version;
 if b is null then raise exception 'Conflict' using errcode='40001'; end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,t,p_id::text,'DELETE',b,null);
end $$;
revoke all on function public.admin_delete_doctor_common(uuid,text,uuid,timestamptz) from public,anon,authenticated,service_role;
grant execute on function public.admin_delete_doctor_common(uuid,text,uuid,timestamptz) to service_role;
notify pgrst, 'reload schema';
commit;
