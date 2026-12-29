begin;
create function public.admin_save_career_item(p_actor uuid,p_id uuid,p_version timestamptz,p_category text,p_content text) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_before jsonb; v_after jsonb; v_content text:=btrim(p_content);
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_category is null or p_category not in ('education','career','qualification','society','award','other') or v_content is null or length(v_content) not between 1 and 2000 or ((p_id is null)<>(p_version is null)) then raise exception 'Invalid input' using errcode='22023'; end if;
 if p_id is null then
  insert into public.career_items as i(category,content) values(p_category,v_content) returning to_jsonb(i) into v_after;
 else
  select to_jsonb(i) into v_before from public.career_items i where id=p_id and updated_at=p_version for update;
  if v_before is null then raise exception 'Conflict' using errcode='40001'; end if;
  if v_before->>'category'=p_category and v_before->>'content'=v_content then return v_before; end if;
  update public.career_items i set category=p_category,content=v_content where id=p_id returning to_jsonb(i) into v_after;
  update public.doctors d set updated_at=now() where exists(select 1 from public.doctor_careers c where c.doctor_id=d.id and c.career_item_id=p_id);
  update public.doctor_careers set category=p_category,content=v_content where career_item_id=p_id;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'career_items',v_after->>'id',case when p_id is null then 'INSERT' else 'UPDATE' end,v_before,v_after);
 return v_after;
end $$;
revoke all on function public.admin_save_career_item(uuid,uuid,timestamptz,text,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_career_item(uuid,uuid,timestamptz,text,text) to service_role;
commit;
