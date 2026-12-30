begin;
alter table public.introduction_entries add column if not exists color text not null default '#2563eb' check(color ~ '^#[0-9a-fA-F]{6}$'),
 add column if not exists reference_date date;
do $upgrade$
declare c record;
begin
 if not exists(select 1 from pg_constraint where conrelid='public.introduction_entries'::regclass and conname='intro_year_date') then
  for c in select conname from pg_constraint where conrelid='public.introduction_entries'::regclass and contype='c'
   and pg_get_constraintdef(oid) like '%kind%' and pg_get_constraintdef(oid) ~ '(parent_id|desktop_path|description|period)' loop
   execute format('alter table public.introduction_entries drop constraint %I',c.conname);
  end loop;
  update public.introduction_entries set reference_date=make_date(title::int,1,1) where kind='year';
  update public.introduction_entries set title='지역 상생' where kind='group' and title='지역상생';
  insert into public.introduction_entries(kind,title,sort_order)
   select 'group',v.t,v.n from (values ('의료봉사',1),('후원 사업',2),('지역 상생',3)) v(t,n)
   where not exists(select from public.introduction_entries where kind='group' and title=v.t);
  update public.introduction_entries set color=case title when '후원 사업' then '#9a3412' when '지역 상생' then '#115e59' else '#2563eb' end where kind='group';
  if exists(select from public.introduction_entries where kind='recent' and title not like '%후원%') then
   insert into public.introduction_entries(kind,title,sort_order) select 'group','미분류',4 where not exists(select from public.introduction_entries where kind='group' and title='미분류');
  end if;
  update public.introduction_entries e set kind='activity',reference_date=event_date,event_date=null,
   parent_id=(select g.id from public.introduction_entries g where g.kind='group' and g.title=case when e.title like '%후원%' then '후원 사업' else '미분류' end)
   where e.kind='recent';
  alter table public.introduction_entries
   add constraint intro_year_date check(kind<>'year' or (reference_date is not null and extract(year from reference_date)=title::int)),
   add constraint intro_parent check(kind='year' or (kind='activity')=(parent_id is not null)),
   add constraint intro_desktop check(kind='year' or (kind='era')=(desktop_path is not null)),
   add constraint intro_text check(kind not in ('era','message') or nullif(trim(description),'') is not null);
 end if;
end $upgrade$;
create unique index if not exists intro_group_title on public.introduction_entries(lower(btrim(title))) where kind='group';

create or replace function public.admin_introduction(p_actor uuid,p_id uuid,p_version timestamptz,p_operation text,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare prev public.introduction_entries;r public.introduction_entries;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 if coalesce(p_data->>'kind','') not in ('year','era','activity','group') then raise exception 'Invalid kind' using errcode='22023';end if;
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
  r.color:=coalesce(r.color,prev.color,'#2563eb');
  if r.kind='era' then
   if jsonb_typeof(p_data->'years') is distinct from 'array' or exists(
    select from jsonb_array_elements_text(p_data->'years') x(id)
    left join public.introduction_entries y on y.id=x.id::uuid and y.kind='year'
    where y.id is null or (y.parent_id is not null and y.parent_id is distinct from p_id)
   ) then raise exception 'Conflict' using errcode='40001';end if;
   r.period:=null;
  end if;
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
   insert into public.introduction_entries(kind,title,sort_order,parent_id,period,description,event_date,image_path,desktop_path,color,reference_date)
   values(r.kind,r.title,r.sort_order,r.parent_id,r.period,r.description,r.event_date,r.image_path,r.desktop_path,r.color,r.reference_date) returning * into r;
  else
   update public.introduction_entries set color=r.color,reference_date=r.reference_date,title=r.title,sort_order=r.sort_order,parent_id=r.parent_id,period=r.period,description=r.description,event_date=r.event_date,image_path=r.image_path,desktop_path=r.desktop_path,updated_at=clock_timestamp() where id=p_id returning * into r;
  end if;
  if r.kind='era' then
   with target as materialized (
    select y.id,to_jsonb(y) old_row,case when (p_data->'years') ? y.id::text then r.id end new_parent
    from public.introduction_entries y where y.kind='year' and (y.parent_id=r.id or (p_data->'years') ? y.id::text)
   ), changed as (
    update public.introduction_entries y set parent_id=t.new_parent,updated_at=clock_timestamp() from target t
     where y.id=t.id and y.parent_id is distinct from t.new_parent returning y.id,t.old_row,to_jsonb(y) new_row
   )
   insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
    select p_actor,'introduction_entries',id::text,'UPDATE',old_row,new_row from changed;
  end if;
 end if;
 if r.kind='year' and (p_operation='delete' or p_id is null or prev.parent_id is distinct from r.parent_id) then
  update public.introduction_entries set updated_at=clock_timestamp() where kind='era' and id in (prev.parent_id,r.parent_id);
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'introduction_entries',coalesce(p_id,r.id)::text,case when p_operation='delete' then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(prev) end,case when p_operation<>'delete' then to_jsonb(r) end);
end $$;
revoke all on function public.admin_introduction(uuid,uuid,timestamptz,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_introduction(uuid,uuid,timestamptz,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select kind,count(*) as items from public.introduction_entries where kind in ('year','era','activity','group') group by kind order by kind;
