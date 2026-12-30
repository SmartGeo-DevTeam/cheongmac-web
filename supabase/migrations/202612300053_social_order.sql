begin;
create or replace function public.admin_introduction(p_actor uuid,p_id uuid,p_version timestamptz,p_operation text,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare prev public.introduction_entries;r public.introduction_entries;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 r:=jsonb_populate_record(null::public.introduction_entries,p_data);
 if p_operation is null or p_operation not in ('save','delete','up','down') or (p_id is null)<>(p_version is null) or (p_id is null and p_operation<>'save') then raise exception 'Invalid' using errcode='22023';end if;
 if p_id is not null then
  select * into prev from public.introduction_entries where id=p_id and kind=r.kind and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 if p_operation in ('up','down') then
  if prev.kind not in ('recent','group','activity') then raise exception 'Invalid kind' using errcode='22023'; end if;
  -- Rank within the same public list, including ties left by manual ordering.
  with ranked as materialized (
   select e.id, e.updated_at, to_jsonb(e) as old_data,
    row_number() over(order by e.sort_order,e.created_at,e.id)::integer as pos
   from public.introduction_entries e
   where e.kind=prev.kind and e.parent_id is not distinct from prev.parent_id
  ), pair as (
   select a.pos as first_pos,b.pos as second_pos from ranked a join ranked b
    on b.pos=a.pos+case when p_operation='up' then -1 else 1 end
   where a.id=p_id and b.id=(p_data->>'neighbor')::uuid and b.updated_at=(p_data->>'neighbor_version')::timestamptz
  ), target as (
   select ranked.*,case pos when first_pos then second_pos when second_pos then first_pos else pos end as desired
   from ranked cross join pair
  ), changed as (
   update public.introduction_entries e set sort_order=t.desired,updated_at=clock_timestamp()
   from target t where e.id=t.id and (e.sort_order<>t.desired or e.id in (p_id,(p_data->>'neighbor')::uuid))
   returning e.id,t.old_data,to_jsonb(e) as new_data
  )
  insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
   select p_actor,'introduction_entries',id::text,'UPDATE',old_data,new_data from changed;
  if not found then raise exception 'Conflict' using errcode='40001'; end if;
  return;
 end if;
 if p_operation='delete' then
  delete from public.introduction_entries where id=p_id;
 else
  if r.parent_id is not null and not exists(select from public.introduction_entries where id=r.parent_id and kind=case r.kind when 'year' then 'era' when 'activity' then 'group' end) then raise exception 'Invalid parent' using errcode='23503';end if;
  if r.kind in ('recent','activity','group') then
   if p_id is null or r.parent_id is distinct from prev.parent_id then
    select coalesce(max(e.sort_order),0)+1 into r.sort_order from public.introduction_entries e
     where e.kind=r.kind and e.parent_id is not distinct from r.parent_id;
    if r.sort_order>99999 then r.sort_order:=99999; end if;
   else
    r.sort_order:=prev.sort_order;
   end if;
  end if;
  if p_id is null then
   insert into public.introduction_entries(kind,title,sort_order,parent_id,period,description,event_date,image_path,desktop_path)
   values(r.kind,r.title,r.sort_order,r.parent_id,r.period,r.description,r.event_date,r.image_path,r.desktop_path) returning * into r;
  else
   update public.introduction_entries set title=r.title,sort_order=r.sort_order,parent_id=r.parent_id,period=r.period,description=r.description,event_date=r.event_date,image_path=r.image_path,desktop_path=r.desktop_path,updated_at=clock_timestamp() where id=p_id returning * into r;
  end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'introduction_entries',coalesce(p_id,r.id)::text,case when p_operation='delete' then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(prev) end,case when p_operation<>'delete' then to_jsonb(r) end);
end $$;
revoke all on function public.admin_introduction(uuid,uuid,timestamptz,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_introduction(uuid,uuid,timestamptz,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select kind,count(*) as items from public.introduction_entries where kind in ('recent','activity','group') group by kind order by kind;
