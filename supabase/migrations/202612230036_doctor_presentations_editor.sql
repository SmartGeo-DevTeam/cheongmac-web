begin;
alter table public.doctor_presentations add column image_path text unique
 check (image_path ~ '^doctors/presentations/[0-9a-f-]{36}[.]webp$');
-- The previous flag is no longer part of qualification selection or display.
alter table public.qualifications drop column is_active;
create or replace function public.admin_save_doctor_relations(p_actor uuid,p_id uuid,p_version timestamptz,p_specialties uuid[],p_qualifications uuid[],p_careers jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_doctor public.doctors%rowtype; v_before jsonb; v_after jsonb; v_careers jsonb; v_version timestamptz;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found then raise exception 'Missing admin guard'; end if;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 select * into v_doctor from public.doctors where id=p_id and updated_at=p_version for update;
 if not found then raise exception 'Conflict' using errcode='40001'; end if;
 if v_doctor.status='retired' then raise exception 'Retired doctor' using errcode='22023'; end if;
 if p_specialties is null or p_qualifications is null or p_careers is null or jsonb_typeof(p_careers)<>'array' then raise exception 'Invalid relations' using errcode='22023'; end if;
 if cardinality(p_specialties)>200 or cardinality(p_qualifications)>200 or jsonb_array_length(p_careers)>200 then raise exception 'Too many entries' using errcode='22023'; end if;
 if cardinality(p_specialties)<>(select count(distinct x) from unnest(p_specialties) x) or cardinality(p_qualifications)<>(select count(distinct x) from unnest(p_qualifications) x) then raise exception 'Duplicate or null reference' using errcode='22023'; end if;
 if exists(select 1 from unnest(p_specialties) x where not exists(select 1 from public.specialties s where s.id=x)) then raise exception 'Invalid specialty' using errcode='22023'; end if;
 if exists(select 1 from unnest(p_qualifications) x where not exists(select 1 from public.qualifications q where q.id=x)) then raise exception 'Invalid qualification' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(p_careers) e where jsonb_typeof(e)<>'object' or jsonb_typeof(e->'content') is distinct from 'string' or length(btrim(e->>'content')) not between 1 and 2000 or (e ? 'period' and jsonb_typeof(e->'period') not in ('string','null')) or length(e->>'period')>200 or jsonb_typeof(e->'is_featured') is distinct from 'boolean') then raise exception 'Invalid career' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(p_careers) e where e->>'id' is not null and not exists(select 1 from public.doctor_careers c where c.doctor_id=p_id and c.id=(e->>'id')::uuid)) then raise exception 'Invalid career ID' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(p_careers) e where e->>'id' is not null group by (e->>'id')::uuid having count(*)>1) then raise exception 'Duplicate career ID' using errcode='22023'; end if;
 select jsonb_build_object('specialties',coalesce((select jsonb_agg(specialty_id order by sort_order) from public.doctor_specialties where doctor_id=p_id),'[]'::jsonb),'qualifications',coalesce((select jsonb_agg(qualification_id order by sort_order) from public.doctor_qualifications where doctor_id=p_id),'[]'::jsonb),'careers',coalesce((select jsonb_agg(jsonb_build_object('id',id,'content',content,'period',period,'is_featured',is_featured) order by sort_order) from public.doctor_careers where doctor_id=p_id),'[]'::jsonb)) into v_before;
 select coalesce(jsonb_agg(jsonb_build_object('id',coalesce((e->>'id')::uuid,gen_random_uuid()),'content',btrim(e->>'content'),'period',nullif(btrim(e->>'period'),''),'is_featured',(e->>'is_featured')::boolean) order by n),'[]'::jsonb) into v_careers from jsonb_array_elements(p_careers) with ordinality t(e,n);
 v_after:=jsonb_build_object('specialties',to_jsonb(p_specialties),'qualifications',to_jsonb(p_qualifications),'careers',v_careers);
 if v_before=v_after then return jsonb_build_object('updated_at',v_doctor.updated_at,'relations',v_before); end if;
 delete from public.doctor_specialties where doctor_id=p_id;
 insert into public.doctor_specialties select p_id,x,n::integer from unnest(p_specialties) with ordinality t(x,n);
 delete from public.doctor_qualifications where doctor_id=p_id;
 insert into public.doctor_qualifications select p_id,x,n::integer from unnest(p_qualifications) with ordinality t(x,n);
 set constraints all deferred;
 delete from public.doctor_careers c where c.doctor_id=p_id and not exists(select 1 from jsonb_array_elements(v_careers) e where (e->>'id')::uuid=c.id);
 insert into public.doctor_careers(id,doctor_id,content,period,is_featured,sort_order)
 select (e->>'id')::uuid,p_id,e->>'content',e->>'period',(e->>'is_featured')::boolean,n::integer from jsonb_array_elements(v_careers) with ordinality t(e,n)
 on conflict(id) do update set content=excluded.content,period=excluded.period,is_featured=excluded.is_featured,sort_order=excluded.sort_order
 where row(doctor_careers.content,doctor_careers.period,doctor_careers.is_featured,doctor_careers.sort_order) is distinct from row(excluded.content,excluded.period,excluded.is_featured,excluded.sort_order);
 set constraints all immediate;
 update public.doctors set updated_at=clock_timestamp() where id=p_id returning updated_at into v_version;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'doctor_relations',p_id::text,'UPDATE',v_before,v_after);
 return jsonb_build_object('updated_at',v_version,'relations',v_after);
end $$;
revoke all on function public.admin_save_doctor_relations(uuid,uuid,timestamptz,uuid[],uuid[],jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_relations(uuid,uuid,timestamptz,uuid[],uuid[],jsonb) to service_role;

-- Only the two fixed lookup tables are accepted; no user-controlled SQL identifiers.
create or replace function public.admin_save_doctor_lookup_v2(
 p_actor uuid, p_kind text, p_id uuid, p_version timestamptz,
 p_name text, p_active boolean, p_color text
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
 if p_kind='position' and (p_color is null or p_color !~ '^#[0-9a-fA-F]{6}$') then raise exception 'Invalid color' using errcode='22023'; end if;
 v_name:=btrim(p_name);
 if v_name is null or length(v_name) not between 1 and 120 or p_active is null or ((p_id is null) <> (p_version is null)) then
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
  if p_kind='qualification' then
   insert into public.qualifications as q(name,sort_order) values(v_name,v_order) returning to_jsonb(q) into v_after;
  else
  execute format('insert into public.%I as t(name,sort_order,is_active) values($1,$2,$3) returning to_jsonb(t)',v_table) into v_after using v_name,v_order,p_active;
  if p_kind='position' then update public.doctor_positions as t set color=lower(p_color) where id=(v_after->>'id')::uuid returning to_jsonb(t) into v_after; end if;
  end if;
  v_verb:='INSERT';
 else
  if p_kind='qualification' then
   if v_before->>'name'=v_name then return v_before; end if;
   update public.qualifications as q set name=v_name where id=p_id returning to_jsonb(q) into v_after;
  else
  if v_before->>'name'=v_name and (v_before->>'is_active')::boolean=p_active and (p_kind<>'position' or v_before->>'color'=lower(p_color)) then return v_before; end if;
  execute format('update public.%I as t set name=$1,is_active=$2 where id=$3 returning to_jsonb(t)',v_table) into v_after using v_name,p_active,p_id;
  if p_kind='position' then update public.doctor_positions as t set color=lower(p_color) where id=p_id returning to_jsonb(t) into v_after; end if;
  end if;
  v_verb:='UPDATE';
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,v_table,v_after->>'id',v_verb,v_before,v_after);
 return v_after;
end $$;
revoke all on function public.admin_save_doctor_lookup_v2(uuid,text,uuid,timestamptz,text,boolean,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_lookup_v2(uuid,text,uuid,timestamptz,text,boolean,text) to service_role;
create or replace function public.admin_save_doctor_with_relations(p_actor uuid,p_id uuid,p_version timestamptz,p_name text,p_english_name text,p_slug text,p_position_id uuid,p_introduction text,p_description text,p_status text,p_relations jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v jsonb; old_ids uuid[]; new_ids uuid[]; doc uuid;
begin
 v:=public.admin_save_doctor(p_actor,p_id,p_version,p_name,p_english_name,p_slug,p_position_id,p_introduction,p_description,p_status);
 if p_relations is not null then
  perform public.admin_save_doctor_relations(p_actor,(v->>'id')::uuid,(v->>'updated_at')::timestamptz,
   array(select jsonb_array_elements_text(p_relations->'specialties')::uuid),
   array(select jsonb_array_elements_text(p_relations->'qualifications')::uuid),p_relations->'careers');
  if p_relations ? 'presentations' then
   doc:=(v->>'id')::uuid;
   new_ids:=array(select x::uuid from jsonb_array_elements_text(p_relations->'presentations') x order by x::uuid);
   old_ids:=array(select presentation_id from public.doctor_presentation_links where doctor_id=doc order by presentation_id);
   if new_ids<>old_ids then
    if cardinality(new_ids)<>(select count(*) from public.doctor_presentations where id=any(new_ids)) then
     raise exception 'Invalid presentation' using errcode='22023';
    end if;
    delete from public.doctor_presentation_links where doctor_id=doc and not (presentation_id=any(new_ids));
    insert into public.doctor_presentation_links(presentation_id,doctor_id)
      select x,doc from unnest(new_ids) x where not (x=any(old_ids));
    update public.doctor_presentations set updated_at=now() where (id=any(new_ids))<>(id=any(old_ids));
    update public.doctors set updated_at=now() where id=doc;
    insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
      values(p_actor,'doctor_presentation_links',doc::text,'UPDATE',jsonb_build_object('presentations',old_ids),jsonb_build_object('presentations',new_ids));
   end if;
  end if;
  select to_jsonb(d) into v from public.doctors d where d.id=(v->>'id')::uuid;
 end if;
 return v;
end $$;
revoke all on function public.admin_save_doctor_with_relations(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_with_relations(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text,jsonb) to service_role;
-- Preserve the original RPC signature for older callers.
create or replace function public.admin_save_doctor_lookup(p_actor uuid,p_kind text,p_id uuid,p_version timestamptz,p_name text,p_active boolean)
returns jsonb language sql security definer set search_path='' as $$
 select public.admin_save_doctor_lookup_v2(p_actor,p_kind,p_id,p_version,p_name,p_active,
 coalesce((select color from public.doctor_positions where id=p_id),'#2563eb'))
$$;
revoke all on function public.admin_save_doctor_lookup(uuid,text,uuid,timestamptz,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_lookup(uuid,text,uuid,timestamptz,text,boolean) to service_role;

create function public.admin_write_presentation(p_actor uuid,p_id uuid,p_version timestamptz,p_data jsonb,p_doctors uuid[],p_delete boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 old_row public.doctor_presentations;
 saved public.doctor_presentations;
 prev uuid[]:='{}';
 before_json jsonb;
 after_json jsonb;
 verb text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then
  raise exception 'Forbidden' using errcode='42501';
 end if;
 if (p_id is null)<>(p_version is null) or p_delete is null or (p_delete and p_id is null) then
  raise exception 'Invalid operation' using errcode='22023';
 end if;
 if p_id is not null then
  select * into old_row from public.doctor_presentations where id=p_id and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001'; end if;
  prev:=array(select doctor_id from public.doctor_presentation_links where presentation_id=p_id order by doctor_id);
  before_json:=to_jsonb(old_row)||jsonb_build_object('doctor_ids',prev);
 end if;
 if p_delete then
  if cardinality(prev)>0 then raise exception 'Linked' using errcode='23503'; end if;
  delete from public.doctor_presentations where id=p_id;
  verb:='DELETE';
 else
  if p_doctors is null or cardinality(p_doctors)<>(select count(*) from public.doctors where id=any(p_doctors) and (status<>'retired' or id=any(prev)))
   or jsonb_typeof(p_data) is distinct from 'object' or length(p_data->>'subject')>10000
   or length(p_data->>'location')>2000 or length(p_data->>'notes')>10000 then
   raise exception 'Invalid data' using errcode='22023';
  end if;
  if p_id is null then
   insert into public.doctor_presentations(title,start_date,end_date,category,subject,location,notes,image_path)
    values(btrim(p_data->>'title'),(p_data->>'start_date')::date,(p_data->>'end_date')::date,p_data->>'category',
           p_data->>'subject',p_data->>'location',p_data->>'notes',p_data->>'image_path') returning * into saved;
   verb:='INSERT';
  else
   update public.doctor_presentations set title=btrim(p_data->>'title'),start_date=(p_data->>'start_date')::date,
    end_date=(p_data->>'end_date')::date,category=p_data->>'category',subject=p_data->>'subject',
    location=p_data->>'location',notes=p_data->>'notes',
    image_path=case when p_data ? 'image_path' then p_data->>'image_path' else old_row.image_path end
    where id=p_id returning * into saved;
   verb:='UPDATE';
  end if;
  delete from public.doctor_presentation_links where presentation_id=saved.id and not(doctor_id=any(p_doctors));
  insert into public.doctor_presentation_links(presentation_id,doctor_id)
   select saved.id,x from unnest(p_doctors) x where not(x=any(prev));
  update public.doctors set updated_at=now() where (id=any(prev))<>(id=any(p_doctors));
  after_json:=to_jsonb(saved)||jsonb_build_object('doctor_ids',array(select x from unnest(p_doctors) x order by x));
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'doctor_presentations',coalesce(p_id,saved.id)::text,verb,before_json,after_json);
 return jsonb_build_object('previous',old_row.image_path,'current',saved.image_path);
end $$;
revoke all on function public.admin_write_presentation(uuid,uuid,timestamptz,jsonb,uuid[],boolean) from public,anon,authenticated,service_role;
grant execute on function public.admin_write_presentation(uuid,uuid,timestamptz,jsonb,uuid[],boolean) to service_role;
notify pgrst, 'reload schema';
commit;
