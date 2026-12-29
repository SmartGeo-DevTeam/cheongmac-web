begin;
-- Only the two fixed lookup tables are accepted; no user-controlled SQL identifiers.
create function public.admin_save_doctor_lookup(
 p_actor uuid, p_kind text, p_id uuid, p_version timestamptz,
 p_name text, p_active boolean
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
  execute format('insert into public.%I as t(name,sort_order,is_active) values($1,$2,$3) returning to_jsonb(t)',v_table) into v_after using v_name,v_order,p_active;
  v_verb:='INSERT';
 else
  if v_before->>'name'=v_name and (v_before->>'is_active')::boolean=p_active then return v_before; end if;
  execute format('update public.%I as t set name=$1,is_active=$2 where id=$3 returning to_jsonb(t)',v_table) into v_after using v_name,p_active,p_id;
  v_verb:='UPDATE';
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,v_table,v_after->>'id',v_verb,v_before,v_after);
 return v_after;
end $$;
revoke all on function public.admin_save_doctor_lookup(uuid,text,uuid,timestamptz,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_lookup(uuid,text,uuid,timestamptz,text,boolean) to service_role;
commit;
