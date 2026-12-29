-- STEP35. Keep each position's UUID, color and doctor associations.
do $step35$
begin
 update admin_private.guard set revision=revision+1 where id=1;
 alter table public.doctor_positions drop constraint if exists doctor_positions_name_key;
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
 when 'activity_type' then v_table:='doctor_activity_types';
 when 'activity_place' then v_table:='doctor_activity_places';
 else raise exception 'Invalid lookup kind' using errcode='22023'; end case;
 if (p_color is null or p_color !~ '^#[0-9a-fA-F]{6}$') then raise exception 'Invalid color' using errcode='22023'; end if;
 v_name:=btrim(p_name);
 if v_name is null or length(v_name) not between 1 and (case when p_kind='activity_place' then 2000 else 120 end) or ((p_id is null) <> (p_version is null)) then
  raise exception 'Invalid lookup data' using errcode='22023';
 end if;
 execute format('lock table public.%I in share row exclusive mode',v_table);
 if p_id is not null then
  execute format('select to_jsonb(t) from public.%I t where id=$1 and updated_at=$2',v_table) into v_before using p_id,p_version;
  if v_before is null then raise exception 'Conflict' using errcode='40001'; end if;
 end if;
 if p_kind <> 'position' then
   execute format('select exists(select 1 from public.%I where lower(btrim(name))=lower($1) and id is distinct from $2)',v_table) into v_duplicate using v_name,p_id;
   if v_duplicate then raise exception 'Duplicate name' using errcode='23505'; end if;
 end if;
 if p_id is null then
  execute format('select coalesce(max(sort_order),0)+1 from public.%I',v_table) into v_order;
  execute format('insert into public.%I as t(name,sort_order,color) values($1,$2,$3) returning to_jsonb(t)',v_table)
   into v_after using v_name,v_order,lower(p_color);
  v_verb:='INSERT';
 else
  if v_before->>'name'=v_name and v_before->>'color'=lower(p_color) then return v_before; end if;
  execute format('update public.%I as t set name=$1,color=$2 where id=$3 returning to_jsonb(t)',v_table)
   into v_after using v_name,lower(p_color),p_id;
  if p_kind='activity_type' then
   update public.doctor_presentations set updated_at=now() where activity_type_id=p_id;
  elsif p_kind='activity_place' then
   update public.doctor_presentations set updated_at=now() where activity_place_id=p_id;
  end if;
  v_verb:='UPDATE';
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,v_table,v_after->>'id',v_verb,v_before,v_after);
 return v_after;
end $$;
revoke all on function public.admin_save_doctor_lookup_v3(uuid,text,uuid,timestamptz,text,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_lookup_v3(uuid,text,uuid,timestamptz,text,text) to service_role;

 notify pgrst, 'reload schema';
end $step35$;

select
 not exists (
   select 1 from pg_index i join pg_attribute a on a.attrelid=i.indrelid and a.attname='name'
   where i.indrelid='public.doctor_positions'::regclass and i.indisunique
     and i.indnkeyatts=1 and i.indkey[0]=a.attnum
 ) as position_name_unlocked,
 strpos(prosrc, 'if p_kind <> ''position'' then') > 0 as position_exception,
 (select count(*) from public.doctors d left join public.doctor_positions p on p.id=d.position_id
   where d.position_id is not null and p.id is null) as broken_links,
 has_function_privilege('service_role',oid,'execute') as service_rpc,
 has_function_privilege('anon',oid,'execute') or has_function_privilege('authenticated',oid,'execute') as client_rpc
from pg_proc where oid='public.admin_save_doctor_lookup_v3(uuid,text,uuid,timestamptz,text,text)'::regprocedure;
