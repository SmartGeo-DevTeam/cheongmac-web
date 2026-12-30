begin;
lock table public.introduction_entries in share row exclusive mode;
create table if not exists public.history_events(
 id uuid primary key default gen_random_uuid(),
 year_id uuid not null references public.introduction_entries(id) on delete restrict,
 reference_date date not null check(extract(year from reference_date) between 1000 and 9999),
 description text not null check(length(btrim(description)) between 1 and 30000),
 sort_order integer not null default 0,
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
alter table public.history_events enable row level security;
revoke all on public.history_events from public,anon,authenticated,service_role;
grant select on public.history_events to service_role;
create index if not exists history_event_year on public.history_events(year_id,reference_date desc);
insert into public.history_events(year_id,reference_date,description,sort_order,created_at,updated_at)
 select y.id,y.reference_date,btrim(t.line),t.n,y.created_at,y.updated_at
 from public.introduction_entries y cross join lateral
 regexp_split_to_table(y.description,E'\\r?\\n') with ordinality t(line,n)
 where y.kind='year' and btrim(t.line)<>'';
update public.introduction_entries set description=null,updated_at=clock_timestamp()
 where kind='year' and description is not null;

create or replace function public.admin_history_event(p_actor uuid,p_id uuid,p_version timestamptz,p_operation text,p_date date,p_body text)
returns void language plpgsql security definer set search_path='' as $fn$
declare prior public.history_events; saved public.history_events; y public.introduction_entries; yr text; era uuid;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_operation is null or p_operation not in ('save','delete') or (p_id is null)<>(p_version is null) or (p_id is null and p_operation='delete') then raise exception 'Invalid' using errcode='22023'; end if;
 if p_id is not null then
  select * into prior from public.history_events where id=p_id and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 if p_operation='delete' then
  delete from public.history_events where id=p_id;
 else
  yr:=extract(year from p_date)::text;
  select * into y from public.introduction_entries where kind='year' and title=yr;
  if not found then
   select case when count(*)=1 then min(parent_id::text)::uuid end into era from (
    select parent_id from public.introduction_entries where kind='year' and parent_id is not null
    group by parent_id having yr between min(title) and max(title)
   ) candidates;
   insert into public.introduction_entries(kind,title,reference_date,parent_id,sort_order)
    values('year',yr,make_date(yr::integer,1,1),era,1) returning * into y;
   update public.introduction_entries set updated_at=clock_timestamp() where id=era;
   insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,after_data)
    values(p_actor,'introduction_entries',y.id::text,'INSERT',to_jsonb(y));
  end if;
  if p_id is null then
   insert into public.history_events(year_id,reference_date,description) values(y.id,p_date,btrim(p_body)) returning * into saved;
  else
   update public.history_events set year_id=y.id,reference_date=p_date,description=btrim(p_body),
    updated_at=clock_timestamp() where id=p_id returning * into saved;
  end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'history_events',coalesce(p_id,saved.id)::text,case when p_operation='delete' then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,
 case when p_id is not null then to_jsonb(prior) end,case when p_operation='save' then to_jsonb(saved) end);
end $fn$;
revoke all on function public.admin_history_event(uuid,uuid,timestamptz,text,date,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_history_event(uuid,uuid,timestamptz,text,date,text) to service_role;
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
  if r.kind='year' then
   r.parent_id:=prev.parent_id;
   r.description:=null;
   r.reference_date:=make_date(r.title::integer,1,1);
   if prev.id is not null and prev.title<>r.title then
    -- Keep each month/day on rename. Feb 29 requires a leap year.
    with old as materialized (select * from public.history_events where year_id=p_id),
    changed as (
     update public.history_events e set reference_date=make_date(r.title::integer,extract(month from o.reference_date)::int,extract(day from o.reference_date)::int),updated_at=clock_timestamp()
     from old o where o.id=e.id returning e.id,to_jsonb(o) before_row,to_jsonb(e) after_row
    )
    insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
    select p_actor,'history_events',id::text,'UPDATE',before_row,after_row from changed;
   end if;
  end if;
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
 if r.kind='year' and (p_operation='delete' or p_id is null or prev.parent_id is distinct from r.parent_id or prev.title is distinct from r.title) then
  update public.introduction_entries set updated_at=clock_timestamp() where kind='era' and id in (prev.parent_id,r.parent_id);
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'introduction_entries',coalesce(p_id,r.id)::text,case when p_operation='delete' then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(prev) end,case when p_operation<>'delete' then to_jsonb(r) end);
end $$;
revoke all on function public.admin_introduction(uuid,uuid,timestamptz,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_introduction(uuid,uuid,timestamptz,text,jsonb) to service_role;

notify pgrst,'reload schema';
commit;
select count(*) as events,count(distinct year_id) as years,count(*) filter(where extract(year from reference_date)=2026) as events_2026 from public.history_events;
