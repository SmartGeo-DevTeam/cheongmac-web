begin;
create function public.admin_reorder_specialties(p_actor uuid,p_parent uuid,p_items jsonb) returns void language plpgsql security definer set search_path='' as $$
declare r public.specialties; before_rows jsonb; n integer; base_order integer; entry record;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 lock table public.specialties in share row exclusive mode;
 if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Invalid items'; end if;
 select count(*),coalesce(max(navigation_order),0),jsonb_agg(to_jsonb(s)) into n,base_order,before_rows from public.specialties s where parent_id is not distinct from p_parent;
 if n<2 or n>10000 or jsonb_array_length(p_items)<>n or base_order>10000 then raise exception 'Invalid sibling set'; end if;
 if (select count(distinct x->>'id') from jsonb_array_elements(p_items) x)<>n then raise exception 'Duplicate IDs'; end if;
 for entry in select x from jsonb_array_elements(p_items) x loop
  if not exists(select 1 from public.specialties where id=(entry.x->>'id')::uuid and parent_id is not distinct from p_parent and updated_at=(entry.x->>'version')::timestamptz) then raise exception 'Conflict'; end if;
 end loop;
 update public.specialties set navigation_order=navigation_order+base_order where parent_id is not distinct from p_parent;
 for entry in select x,ord from jsonb_array_elements(p_items) with ordinality as t(x,ord) loop
  update public.specialties set navigation_order=entry.ord::integer,updated_at=clock_timestamp() where id=(entry.x->>'id')::uuid returning * into r;
  insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) select p_actor,'specialties',r.id::text,'UPDATE',b,to_jsonb(r) from jsonb_array_elements(before_rows) b where b->>'id'=r.id::text and (b->>'navigation_order')::integer<>r.navigation_order;
 end loop;
end $$;
revoke all on function public.admin_reorder_specialties(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_reorder_specialties(uuid,uuid,jsonb) to service_role;
commit;
