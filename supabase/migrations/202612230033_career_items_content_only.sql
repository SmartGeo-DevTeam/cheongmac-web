begin;
update admin_private.guard set revision=revision+1 where id=1;
lock table public.career_items, public.doctor_careers in access exclusive mode;
do $$ begin
 if exists(select 1 from public.career_items group by content having count(*)>1) then raise exception 'Duplicate career content: resolve before migration'; end if;
 if exists(select 1 from public.doctor_careers c left join public.career_items i on i.id=c.career_item_id where i.id is null or (c.category,c.content) is distinct from (i.category,i.content)) then raise exception 'Invalid career links'; end if;
end $$;
drop trigger resolve_doctor_career_item on public.doctor_careers;
drop function public.admin_save_career_item(uuid,uuid,timestamptz,text,text);
alter table public.career_items drop column category;
alter table public.career_items add unique(content);
alter table public.doctor_careers drop column category;
create or replace function admin_private.resolve_doctor_career_item() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.career_items(content) values(new.content) on conflict(content) do nothing;
 select id into strict new.career_item_id from public.career_items where content=new.content;
 return new;
end $$;
create trigger resolve_doctor_career_item before insert or update of content,career_item_id on public.doctor_careers for each row execute function admin_private.resolve_doctor_career_item();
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
 if exists(select 1 from unnest(p_qualifications) x where not exists(select 1 from public.qualifications q where q.id=x and (q.is_active or exists(select 1 from public.doctor_qualifications d where d.doctor_id=p_id and d.qualification_id=q.id)))) then raise exception 'Invalid qualification' using errcode='22023'; end if;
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

create function public.admin_save_career_item(p_actor uuid,p_id uuid,p_version timestamptz,p_content text) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_before jsonb; v_after jsonb; v_content text:=btrim(p_content);
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 if v_content is null or length(v_content) not between 1 and 2000 or ((p_id is null)<>(p_version is null)) then raise exception 'Invalid input' using errcode='22023'; end if;
 if p_id is null then
  insert into public.career_items as i(content) values(v_content) returning to_jsonb(i) into v_after;
 else
  select to_jsonb(i) into v_before from public.career_items i where id=p_id and updated_at=p_version for update;
  if v_before is null then raise exception 'Conflict' using errcode='40001'; end if;
  if v_before->>'content'=v_content then return v_before; end if;
  update public.career_items i set content=v_content where id=p_id returning to_jsonb(i) into v_after;
  update public.doctors d set updated_at=now() where exists(select 1 from public.doctor_careers c where c.doctor_id=d.id and c.career_item_id=p_id);
  update public.doctor_careers set content=v_content where career_item_id=p_id;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'career_items',v_after->>'id',case when p_id is null then 'INSERT' else 'UPDATE' end,v_before,v_after);
 return v_after;
end $$;
revoke all on function public.admin_save_career_item(uuid,uuid,timestamptz,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_career_item(uuid,uuid,timestamptz,text) to service_role;

commit;
