-- STEP40: all reviews are member-only at the application boundary.
begin;
update public.patient_reviews set is_published=true,updated_at=clock_timestamp() where not is_published;
alter table public.patient_reviews alter column is_published set default true;
alter table public.patient_reviews drop constraint if exists reviews_always_member_visible;
alter table public.patient_reviews add constraint reviews_always_member_visible check(is_published);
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
 r:=jsonb_populate_record(null::public.patient_reviews,p_data || jsonb_build_object('is_published',true));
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
 if p_order is not null and (not r.is_published or r.motion_path is null) then raise exception 'Not ready' using errcode='22023';end if;
 update public.patient_reviews set home_motion_order=p_order,updated_at=clock_timestamp() where id=p_id;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'patient_reviews',p_id::text,'UPDATE',jsonb_build_object('home_motion_order',r.home_motion_order),jsonb_build_object('home_motion_order',p_order));
end $fn$;
revoke all on function public.admin_home_review_motion(uuid,uuid,timestamptz,integer) from public,anon,authenticated,service_role;
grant execute on function public.admin_home_review_motion(uuid,uuid,timestamptz,integer) to service_role;


-- Retain old table/storage names for existing assets and audit references.
alter table public.home_small_banners drop constraint if exists home_small_banners_image_path_check;
alter table public.home_small_banners add constraint home_small_banners_image_path_check check(
 image_path ~ '^home/small-banners/[a-f0-9-]{36}[.]webp$' or image_path ~ '^assets/images/home-notice-[123][.]png$');
-- Seed only on first migration, never re-create deleted or edited items on rerun.
create table if not exists admin_private.step40_seed (id integer primary key check(id=1));
do $seed$
declare n integer; available integer;
begin
 insert into admin_private.step40_seed values(1) on conflict do nothing;
 if not found then return;end if;
 select greatest(0,3-count(*)) into available from public.home_small_banners where is_active;
 for n in 1..3 loop
  if not exists(select 1 from public.home_small_banners where image_path='assets/images/home-notice-'||n||'.png') then
   insert into public.home_small_banners(title,background_color,image_path,link_url,is_active,sort_order)
   values('띠배너 '||n,'#FFFFFF','assets/images/home-notice-'||n||'.png','/',available>0,(select least(10000,coalesce(max(sort_order),0)+1) from public.home_small_banners));
   available:=greatest(available-1,0);
  end if;
 end loop;
end $seed$;
create table if not exists public.community_news_content (
 id integer generated always as identity primary key,
 category text not null check(category in ('notice','news','inside','press')),
 title text not null check(length(btrim(title)) between 1 and 200),
 excerpt text not null default '' check(length(excerpt)<=1000),
 body text not null default '' check(length(body)<=30000),
 published_date date not null,
 image_path text check(image_path ~ '^community/news/[a-f0-9-]{36}[.]webp$'),
 source text not null default '' check(length(source)<=120),
 article_url text check(length(article_url)<=2000 and article_url ~ '^https?://[^[:space:]]+$'),
 is_pinned boolean not null default false,
 is_published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.community_news_content enable row level security;
revoke all on public.community_news_content from public,anon,authenticated,service_role;
grant select on public.community_news_content to service_role;
create or replace function public.admin_save_community_news(p_actor uuid,p_id integer,p_version timestamptz,p_delete boolean,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $fn$
declare r public.community_news_content; old_row public.community_news_content;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 if (p_id is null)<>(p_version is null) or (p_delete and p_id is null) then raise exception 'Invalid' using errcode='22023';end if;
 if p_id is not null then
 select * into old_row from public.community_news_content where id=p_id and updated_at=p_version for update;
 if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 if p_delete then delete from public.community_news_content where id=p_id;
 else
 r:=jsonb_populate_record(null::public.community_news_content,p_data);
 if p_id is null then
 insert into public.community_news_content(category,title,excerpt,body,published_date,image_path,source,article_url,is_pinned,is_published) values(r.category,r.title,r.excerpt,r.body,r.published_date,r.image_path,r.source,r.article_url,r.is_pinned,r.is_published) returning * into r;
 else
 update public.community_news_content set category=r.category,title=r.title,excerpt=r.excerpt,body=r.body,published_date=r.published_date,image_path=r.image_path,source=r.source,article_url=r.article_url,is_pinned=r.is_pinned,is_published=r.is_published,updated_at=clock_timestamp() where id=p_id returning * into r;
 end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'community_news_content',coalesce(p_id,r.id)::text,case when p_delete then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(old_row)-'body' end,case when not p_delete then to_jsonb(r)-'body' end);
end $fn$;
revoke all on function public.admin_save_community_news(uuid,integer,timestamptz,boolean,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_community_news(uuid,integer,timestamptz,boolean,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select (select count(*) from public.patient_reviews where not is_published) as non_member_reviews,
(select count(*) from public.home_small_banners where is_active) as active_strip_banners,
(select count(*) from public.home_small_banners where image_path ~ '^assets/images/home-notice-[123][.]png$') as legacy_strip_banners,
(select relrowsecurity from pg_class where oid='public.community_news_content'::regclass) as news_rls,
has_function_privilege('service_role','public.admin_save_community_news(uuid,integer,timestamptz,boolean,jsonb)','execute') as news_service_rpc,
has_function_privilege('authenticated','public.admin_save_community_news(uuid,integer,timestamptz,boolean,jsonb)','execute') as news_client_rpc;
