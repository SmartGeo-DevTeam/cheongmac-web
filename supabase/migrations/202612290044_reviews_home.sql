-- STEP39 / SQL 044. Atomic migration. No real reviews are published automatically.
begin;
set local lock_timeout='5s';
update admin_private.guard set revision=revision+1 where id=1;
do $migration$
declare c text;
begin
 if not exists(select 1 from pg_constraint where conrelid='public.patient_reviews'::regclass and conname='reviews_specialty_fk') then raise exception 'Run SQL 043 first'; end if;
 if not exists(select 1 from pg_attribute where attrelid='public.patient_reviews'::regclass and attname='is_demo' and not attisdropped) then
  select conname into strict c from pg_constraint where conrelid='public.patient_reviews'::regclass and contype='c' and pg_get_expr(conbin,conrelid) like '%display_name%' and pg_get_expr(conbin,conrelid) like '%익명%';
  execute format('alter table public.patient_reviews drop constraint %I',c);
  alter table public.patient_reviews add constraint review_name_length check(length(btrim(display_name)) between 1 and 40),
    add column is_published boolean not null default false,
    add column is_demo boolean not null default false,
    add column motion_path text check(motion_path is null or motion_path ~ '^patient-reviews/[a-f0-9-]{36}[.](gif|webp)$'),
    add column home_motion_order integer check(home_motion_order between 1 and 10000),
    add constraint home_review_motion_ready check(home_motion_order is null or (is_published and motion_path is not null));
  create unique index patient_review_demo_specialty on public.patient_reviews(specialty_id) where is_demo;
  create unique index patient_review_home_order on public.patient_reviews(home_motion_order) where home_motion_order is not null;
  create table public.patient_review_diagnoses (
    review_id uuid not null references public.patient_reviews(id) on delete cascade,
    specialty_id uuid not null references public.specialties(id) on delete restrict,
    position integer not null check(position>0), primary key(review_id,specialty_id)
  );
  alter table public.patient_review_diagnoses enable row level security;
  revoke all on public.patient_review_diagnoses from public,anon,authenticated,service_role;
  grant select on public.patient_review_diagnoses to service_role;
  -- Preserve old terms. Stop rather than guess a clinical label.
  if exists(select 1 from public.patient_review_terms l join public.review_terms t on t.id=l.term_id where t.kind='diagnosis'
    and (select count(*) from public.specialties s where s.name=t.name and s.href ~ '^/(vascular|general)/')<>1) then
    raise exception 'Legacy diagnosis has no unique specialty. Resolve existing diagnosis mappings first';
  end if;
  insert into public.patient_review_diagnoses(review_id,specialty_id,position)
    select l.review_id,s.id,min(l.position) from public.patient_review_terms l join public.review_terms t on t.id=l.term_id
    join public.specialties s on s.name=t.name and s.href ~ '^/(vascular|general)/' where t.kind='diagnosis' group by l.review_id,s.id;
  -- Keep old terminology data archived; only the new relationship is used in the UI.
  update public.home_cover_popups set is_active=false,sort_order=null,updated_at=clock_timestamp() where is_active;
  insert into public.patient_reviews(kind,title,specialty_id,review_date,display_name,summary,body,is_demo,is_published)
  select 'before-after','[예시] '||s.name||' 치료 후기',s.id,current_date,'익명',
    '화면 확인을 위한 가상 데이터입니다. 실제 환자, 치료 결과 또는 의료진 후기와 무관합니다.',
    '{"root":{"type":"root","version":1,"format":"","indent":0,"direction":null,"children":[{"type":"paragraph","version":1,"format":"","indent":0,"direction":null,"children":[{"type":"text","version":1,"text":"화면 확인을 위한 가상 후기입니다. 실제 치료 결과가 아닙니다.","format":0,"style":"","mode":"normal","detail":0}]}]}}'::jsonb,true,true
  from public.specialties s join public.specialties g on g.id=s.parent_id join public.specialties root on root.id=coalesce(g.parent_id,g.id)
  where root.parent_id is null and root.code in ('vascular','general') and s.href ~ '^/(vascular|general)/'
    and s.is_active and s.is_published and g.is_active and g.is_published and root.is_active and root.is_published;
  insert into public.patient_review_diagnoses(review_id,specialty_id,position) select id,specialty_id,1 from public.patient_reviews where is_demo;
 end if;
end $migration$;
create or replace function public.admin_save_patient_review(p_actor uuid,p_id uuid,p_version timestamptz,p_data jsonb,p_doctors uuid[])
returns uuid language plpgsql security definer set search_path='' as $fn$
declare
 old_row public.patient_reviews;
 r public.patient_reviews;
 prev uuid[]; old_terms uuid[]; selected uuid[]; old_diagnoses uuid[]; diagnoses uuid[];
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then
 raise exception 'Forbidden' using errcode='42501'; end if;
 if (p_id is null)<>(p_version is null) or p_doctors is null or cardinality(p_doctors)>100 then raise exception 'Invalid' using errcode='22023';end if;
 if p_id is not null then
 select * into old_row from public.patient_reviews where id=p_id and updated_at=p_version for update;
 if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 prev:=array(select doctor_id from public.patient_review_doctors where review_id=p_id order by doctor_id);
 if exists(select 1 from unnest(p_doctors) x left join public.doctors d on d.id=x where d.id is null or (d.status='retired' and not(x=any(prev)))) then
 raise exception 'Invalid doctor' using errcode='23503';end if;
 old_terms:=array(select term_id from public.patient_review_terms where review_id=p_id order by position);
 selected:=old_terms;
 if p_data ? 'term_ids' then
   selected:=array(select x::uuid from jsonb_array_elements_text(p_data->'term_ids') as x);
   if cardinality(selected)>200 or cardinality(selected)<>(select count(*) from public.review_terms where id=any(selected) and kind='treatment') then
     raise exception 'Invalid terms' using errcode='23503';
   end if;
 end if;
 if not (p_data ? 'specialty_id') then
   raise exception 'Refresh review form' using errcode='22023';
 end if;
 if not (p_data ? 'diagnosis_ids' and p_data ? 'is_published' and p_data ? 'motion_path') then
   raise exception 'Refresh review form' using errcode='22023'; end if;
 old_diagnoses:=array(select specialty_id from public.patient_review_diagnoses where review_id=p_id order by position);
 diagnoses:=array(select x::uuid from jsonb_array_elements_text(p_data->'diagnosis_ids') x);
 if cardinality(diagnoses)>100 or cardinality(diagnoses)<>(select count(*) from public.specialties where id=any(diagnoses)) or exists(
   select 1 from unnest(diagnoses) x where not(x=any(old_diagnoses)) and not exists(select 1 from public.specialties s
     join public.specialties g on g.id=s.parent_id join public.specialties root on root.id=coalesce(g.parent_id,g.id)
     where s.id=x and s.href ~ '^/(vascular|general)/' and root.parent_id is null and root.code in ('vascular','general')
     and s.is_active and s.is_published and g.is_active and g.is_published and root.is_active and root.is_published)
 ) then raise exception 'Invalid diagnosis specialty' using errcode='23503'; end if;
 r:=jsonb_populate_record(null::public.patient_reviews,p_data);
 if r.specialty_id is not null and r.specialty_id is distinct from old_row.specialty_id then
   perform 1 from public.specialties s
     join public.specialties g on g.id=s.parent_id
     join public.specialties root on root.id=coalesce(g.parent_id,g.id)
     where s.id=r.specialty_id and s.href ~ '^/(vascular|general)/'
       and root.parent_id is null and root.code in ('vascular','general')
       and s.is_active and s.is_published and g.is_active and g.is_published
       and root.is_active and root.is_published
       and (g.parent_id is null or g.href ~ '^/(vascular|general)/')
     for share of s,g,root;
   if not found then raise exception 'Invalid specialty' using errcode='23503'; end if;
 end if;
 if p_id is null then
 insert into public.patient_reviews(kind,title,specialty_id,review_date,display_name,age,gender,diagnosis,treatment,prior_treatment,summary,keywords,body,image_path,before_path,after_path,image_alt,youtube_id,quote,after_treatment,diagnostic_before_path,diagnostic_after_path,motion_path,is_published)
 values(r.kind,r.title,r.specialty_id,r.review_date,r.display_name,r.age,r.gender,r.diagnosis,r.treatment,r.prior_treatment,r.summary,r.keywords,r.body,r.image_path,r.before_path,r.after_path,r.image_alt,r.youtube_id,r.quote,r.after_treatment,r.diagnostic_before_path,r.diagnostic_after_path,r.motion_path,r.is_published) returning * into r;
 else
 update public.patient_reviews set kind=r.kind,title=r.title,specialty_id=r.specialty_id,review_date=r.review_date,display_name=r.display_name,age=r.age,gender=r.gender,diagnosis=r.diagnosis,treatment=r.treatment,prior_treatment=r.prior_treatment,summary=r.summary,keywords=r.keywords,body=r.body,image_path=r.image_path,before_path=r.before_path,after_path=r.after_path,image_alt=r.image_alt,youtube_id=r.youtube_id,quote=r.quote,after_treatment=r.after_treatment,diagnostic_before_path=r.diagnostic_before_path,diagnostic_after_path=r.diagnostic_after_path,motion_path=r.motion_path,is_published=r.is_published,home_motion_order=case when r.is_published and r.motion_path is not distinct from old_row.motion_path then old_row.home_motion_order else null end,updated_at=clock_timestamp()
 where id=p_id returning * into r;
 delete from public.patient_review_doctors where review_id=p_id;
 end if;
 insert into public.patient_review_doctors(review_id,doctor_id) select r.id,x from unnest(p_doctors) x;
 if selected is distinct from old_terms then
   delete from public.patient_review_terms where review_id=r.id;
   insert into public.patient_review_terms(review_id,term_id,position)
     select r.id,t,n from unnest(selected) with ordinality as v(t,n);
 end if;
 delete from public.patient_review_diagnoses where review_id=r.id;
 insert into public.patient_review_diagnoses(review_id,specialty_id,position) select r.id,t,n from unnest(diagnoses) with ordinality v(t,n);
 -- Only identifiers and metadata belong in the general audit log.
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'patient_reviews',r.id::text,case when p_id is null then 'INSERT' else 'UPDATE' end,
 case when p_id is not null then jsonb_build_object('kind',old_row.kind,'specialty_id',old_row.specialty_id,'term_ids',old_terms,'diagnosis_ids',old_diagnoses,'published',old_row.is_published,'doctor_ids',prev,'updated_at',old_row.updated_at) end,
 jsonb_build_object('kind',r.kind,'specialty_id',r.specialty_id,'term_ids',selected,'diagnosis_ids',diagnoses,'published',r.is_published,'doctor_ids',p_doctors,'updated_at',r.updated_at));
 return r.id;
end $fn$;
revoke all on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) to service_role;

create or replace function public.admin_home_review_motion(p_actor uuid,p_id uuid,p_version timestamptz,p_order integer)
returns void language plpgsql security definer set search_path='' as $fn$
declare r public.patient_reviews;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 select * into r from public.patient_reviews where id=p_id and updated_at=p_version for update;
 if not found then raise exception 'Conflict' using errcode='40001';end if;
 if p_order is not null and (not r.is_published or r.motion_path is null or r.is_demo) then raise exception 'Not ready' using errcode='22023';end if;
 update public.patient_reviews set home_motion_order=p_order,updated_at=clock_timestamp() where id=p_id;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'patient_reviews',p_id::text,'UPDATE',jsonb_build_object('home_motion_order',r.home_motion_order),jsonb_build_object('home_motion_order',p_order));
end $fn$;
revoke all on function public.admin_home_review_motion(uuid,uuid,timestamptz,integer) from public,anon,authenticated,service_role;
grant execute on function public.admin_home_review_motion(uuid,uuid,timestamptz,integer) to service_role;

create table if not exists public.home_small_banners (
 id uuid primary key default gen_random_uuid(), title text not null check(length(btrim(title)) between 1 and 120),
 background_color text not null check(background_color ~ '^#[0-9a-fA-F]{6}$'),
 image_path text not null check(image_path ~ '^home/small-banners/[a-f0-9-]{36}[.]webp$'),
 link_url text not null check(length(link_url)<=500 and link_url ~ '^/([^/]|$)' and link_url !~ '[[:space:]%]' and position(chr(92) in link_url)=0),
 is_active boolean not null default false,
 sort_order integer not null default 1 check(sort_order between 1 and 10000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.home_small_banners enable row level security;
revoke all on public.home_small_banners from public,anon,authenticated,service_role;
grant select on public.home_small_banners to service_role;
create or replace function public.admin_small_banner(p_actor uuid,p_id uuid,p_version timestamptz,p_delete boolean,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $fn$
declare old_row public.home_small_banners; r public.home_small_banners;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 if p_id is not null then
  select * into old_row from public.home_small_banners where id=p_id and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 if p_delete then
  if p_id is null then raise exception 'Invalid';end if;
  delete from public.home_small_banners where id=p_id;
 else
  r:=jsonb_populate_record(null::public.home_small_banners,p_data);
  if p_id is null then insert into public.home_small_banners(title,background_color,image_path,link_url,is_active,sort_order) values(r.title,r.background_color,r.image_path,r.link_url,r.is_active,r.sort_order) returning * into r;
  else update public.home_small_banners set title=r.title,background_color=r.background_color,image_path=r.image_path,link_url=r.link_url,is_active=r.is_active,sort_order=r.sort_order,updated_at=clock_timestamp() where id=p_id returning * into r;end if;
  if (select count(*) from public.home_small_banners where is_active)>3 then raise exception 'Active limit' using errcode='23514';end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'home_small_banners',coalesce(p_id,r.id)::text,case when p_delete then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,
 case when p_id is not null then to_jsonb(old_row) end,case when not p_delete then to_jsonb(r) end);
end $fn$;
revoke all on function public.admin_small_banner(uuid,uuid,timestamptz,boolean,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_small_banner(uuid,uuid,timestamptz,boolean,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select (select count(*) from public.patient_reviews where is_demo) as demo_reviews,
 (select count(*) from public.patient_review_diagnoses) as diagnosis_links,
 (select count(*) from public.home_cover_popups where is_active) as active_popups,
 (select count(*) from public.home_small_banners where is_active) as active_small_banners;
