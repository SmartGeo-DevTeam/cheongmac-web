begin;
create function public.admin_save_doctor(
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
 and not exists(select 1 from public.doctor_positions where id=p_position_id and is_active) then
  raise exception 'Invalid position' using errcode='22023';
 end if;
 if p_status='active' then
  if p_position_id is null or not exists(select 1 from public.doctor_assets where doctor_id=p_id and asset_type='profile_desktop') then
   raise exception 'Position and desktop profile required' using errcode='22023';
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
commit;
