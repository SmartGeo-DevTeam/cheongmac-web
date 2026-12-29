do $step22$
begin
 perform set_config('lock_timeout','5s',true);
update admin_private.guard set revision=revision+1 where id=1;
lock table public.doctor_presentations in access exclusive mode;
if to_regclass('admin_private.activity_source_038') is not null
 or to_regclass('public.doctor_activity_types') is not null
 or to_regclass('public.doctor_activity_places') is not null
 or (select count(*) from information_schema.columns where table_schema='public' and table_name='doctor_presentations' and column_name in ('category','location','notes')) <> 3
 or exists(select 1 from information_schema.columns where table_schema='public' and table_name='doctor_presentations' and column_name in ('activity_type_id','activity_place_id'))
 then raise exception 'STEP22: 038 already applied or partial schema detected. No changes made. Run the status query.';
end if;
-- Preserve the original migration inputs without exposing them in the API.
create table admin_private.activity_source_038 as
select s.id,s.category,s.location,s.notes,
 nullif(btrim(coalesce(s.location,'')||case when r.detail is null then '' else ' '||r.detail end),'') as venue
from public.doctor_presentations s left join (values
 ('BPEX 부산항국제전시컨벤션센터','5F 컨퍼런스홀'),
 ('DCC대전컨벤션센터','제1전시장 1F 중회의장'),
 ('가톨릭대 은평성모병원','G층 강당'),
 ('대구엑스코','그랜드볼룸 / 온라인'),
 ('대구엑스코','서관 회의실'),
 ('롯데월드타워','SKY 31 컨벤션홀'),
 ('벡스코','제1전시장 2층 211~213호'),
 ('벡스코','제2전시장'),
 ('벡스코','컨벤션홀'),
 ('벡스코','컨벤션홀 2층 201호, 202호'),
 ('부산가톨릭대학교','성의교정 마리아홀'),
 ('부산가톨릭대학교','옴니버스파크 컨벤션홀'),
 ('분당서울대학교병원','헬스케어혁신파크 4층 미래홀'),
 ('세종대학교','대양AI센터'),
 ('순천만생태문화교육원','공연장'),
 ('순천향대 천안병원','6층 현곡홀'),
 ('울산대학교병원','본관 5층 강당'),
 ('전남대학교병원','의생명연구원 1층 대회의실'),
 ('전북대학교병원','완산홀'),
 ('전북대학교병원','임상연구지원센터 새만금홀'),
 ('호텔수성','마운틴홀')
) r(venue,detail) on r.venue=btrim(s.location) and r.detail=btrim(s.notes);

revoke all on admin_private.activity_source_038 from public,anon,authenticated,service_role;
alter table admin_private.activity_source_038 enable row level security;
create table public.doctor_activity_types (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(btrim(name)) between 1 and 120),
 color text not null default '#2563eb' check(color ~ '^#[0-9a-fA-F]{6}$'),
 sort_order integer not null check(sort_order>0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index on public.doctor_activity_types(lower(btrim(name)));
alter table public.doctor_activity_types enable row level security;
revoke all on public.doctor_activity_types from public,anon,authenticated,service_role;
grant select on public.doctor_activity_types to service_role;
create trigger touch_activity before update on public.doctor_activity_types for each row execute function admin_private.touch_home_content();
alter table public.doctor_presentations add column activity_type_id uuid references public.doctor_activity_types(id) on delete restrict;
create index on public.doctor_presentations(activity_type_id);
create table public.doctor_activity_places (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(btrim(name)) between 1 and 2000),
 color text not null default '#2563eb' check(color ~ '^#[0-9a-fA-F]{6}$'),
 sort_order integer not null check(sort_order>0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index on public.doctor_activity_places(lower(btrim(name)));
alter table public.doctor_activity_places enable row level security;
revoke all on public.doctor_activity_places from public,anon,authenticated,service_role;
grant select on public.doctor_activity_places to service_role;
create trigger touch_activity before update on public.doctor_activity_places for each row execute function admin_private.touch_home_content();
alter table public.doctor_presentations add column activity_place_id uuid references public.doctor_activity_places(id) on delete restrict;
create index on public.doctor_presentations(activity_place_id);
insert into public.doctor_activity_types(name,color,sort_order) values
 ('발표','#2563eb',1),('좌장','#6b21a8',2),('수상','#92400e',3),('패널','#115e59',4),('참석','#075985',5),('논문','#9d174d',6);
-- Only reviewed venue + room pairs are merged. Unknown notes remain private.
insert into public.doctor_activity_places(name,sort_order)
select name,(row_number() over(order by name))::int from
 (select min(venue) as name from admin_private.activity_source_038 where venue is not null group by lower(venue)) names;
update public.doctor_presentations p set activity_type_id=t.id,activity_place_id=v.id
from admin_private.activity_source_038 s
left join public.doctor_activity_types t on t.name=s.category
left join public.doctor_activity_places v on lower(v.name)=lower(s.venue)
where s.id=p.id;
 if exists(select 1 from admin_private.activity_source_038 s left join public.doctor_presentations p on p.id=s.id
 left join public.doctor_activity_types t on t.id=p.activity_type_id
 left join public.doctor_activity_places v on v.id=p.activity_place_id
 where p.id is null or s.category is distinct from t.name or lower(s.venue) is distinct from lower(v.name))
 then raise exception 'Activity mapping mismatch'; end if;
alter table public.doctor_presentations drop column category,drop column location,drop column notes;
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
 execute format('select exists(select 1 from public.%I where lower(btrim(name))=lower($1) and id is distinct from $2)',v_table) into v_duplicate using v_name,p_id;
 if v_duplicate then raise exception 'Duplicate name' using errcode='23505'; end if;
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
create or replace function public.admin_delete_doctor_common(p_actor uuid,p_kind text,p_id uuid,p_version timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare b jsonb; t text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_kind='career' then t:='career_items'; if exists(select 1 from public.doctor_careers where career_item_id=p_id) then raise exception 'Linked' using errcode='23503'; end if;
 elsif p_kind='position' then t:='doctor_positions'; if exists(select 1 from public.doctors where position_id=p_id) then raise exception 'Linked' using errcode='23503'; end if;
 elsif p_kind='qualification' then t:='qualifications'; if exists(select 1 from public.doctor_qualifications where qualification_id=p_id) then raise exception 'Linked' using errcode='23503'; end if;
 elsif p_kind='activity_type' then t:='doctor_activity_types';
  if exists(select 1 from public.doctor_presentations where activity_type_id=p_id) then raise exception 'Linked' using errcode='23503'; end if;
 elsif p_kind='activity_place' then t:='doctor_activity_places';
  if exists(select 1 from public.doctor_presentations where activity_place_id=p_id) then raise exception 'Linked' using errcode='23503'; end if;
 else raise exception 'Invalid' using errcode='22023'; end if;
 execute format('delete from public.%I where id=$1 and updated_at=$2 returning to_jsonb(%I)',t,t) into b using p_id,p_version;
 if b is null then raise exception 'Conflict' using errcode='40001'; end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,t,p_id::text,'DELETE',b,null);
end $$;
revoke all on function public.admin_delete_doctor_common(uuid,text,uuid,timestamptz) from public,anon,authenticated,service_role;
grant execute on function public.admin_delete_doctor_common(uuid,text,uuid,timestamptz) to service_role;
create or replace function public.admin_write_presentation(p_actor uuid,p_id uuid,p_version timestamptz,p_data jsonb,p_doctors uuid[],p_delete boolean)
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
   or not (p_data ? 'activity_type_id' and p_data ? 'activity_place_id')
   or p_data ?| array['location','category','notes'] then
   raise exception 'Invalid data' using errcode='22023';
  end if;
  if p_id is null then
   insert into public.doctor_presentations(title,start_date,end_date,activity_type_id,subject,activity_place_id,image_path)
    values(btrim(p_data->>'title'),(p_data->>'start_date')::date,(p_data->>'end_date')::date,(p_data->>'activity_type_id')::uuid,
           p_data->>'subject',(p_data->>'activity_place_id')::uuid,p_data->>'image_path') returning * into saved;
   verb:='INSERT';
  else
   update public.doctor_presentations set title=btrim(p_data->>'title'),start_date=(p_data->>'start_date')::date,
    end_date=(p_data->>'end_date')::date,activity_type_id=(p_data->>'activity_type_id')::uuid,subject=p_data->>'subject',
    activity_place_id=(p_data->>'activity_place_id')::uuid,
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
end $step22$;
