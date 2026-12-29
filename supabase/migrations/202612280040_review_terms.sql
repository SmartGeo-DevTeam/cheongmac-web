-- Apply once after 039. Existing free text stays private to the original review.
do $step28$
begin
perform set_config('lock_timeout','5s',true);
if to_regclass('public.patient_reviews') is null or to_regclass('public.review_terms') is not null then
 raise exception 'Check 039 and 040 status first';
end if;
create table public.review_terms(
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('diagnosis','treatment')),
 name text not null check(length(btrim(name)) between 1 and 120),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index review_term_unique on public.review_terms(kind,lower(name));
create table public.patient_review_terms(
 review_id uuid not null references public.patient_reviews(id) on delete cascade,
 term_id uuid not null references public.review_terms(id) on delete restrict,
 position int not null, primary key(review_id,term_id)
);
create index on public.patient_review_terms(term_id);
alter table public.review_terms enable row level security;
alter table public.patient_review_terms enable row level security;
revoke all on public.review_terms,public.patient_review_terms from public,anon,authenticated,service_role;
grant select on public.review_terms,public.patient_review_terms to service_role;
create function public.admin_review_term(p_actor uuid,p_kind text,p_name text,p_id uuid,p_version timestamptz,p_delete boolean)
returns jsonb language plpgsql security definer set search_path='' as $term$
declare before_row public.review_terms; saved public.review_terms; verb text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then
 raise exception 'Forbidden' using errcode='42501'; end if;
 p_name:=btrim(regexp_replace(p_name,'[[:space:]]+',' ','g'));
 if p_id is null then
   if p_delete or p_version is not null then raise exception 'Invalid' using errcode='22023';end if;
   select * into saved from public.review_terms where kind=p_kind and lower(name)=lower(p_name);
   if found then return to_jsonb(saved);end if;
   insert into public.review_terms(kind,name) values(p_kind,p_name) returning * into saved;
   verb:='INSERT';
 else
   select * into before_row from public.review_terms where id=p_id and updated_at=p_version and kind=p_kind for update;
   if not found then raise exception 'Conflict' using errcode='40001';end if;
   if p_delete then
     delete from public.review_terms where id=p_id;
     verb:='DELETE';
   else
     update public.review_terms set name=p_name,updated_at=clock_timestamp() where id=p_id returning * into saved;
     verb:='UPDATE';
   end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'review_terms',coalesce(p_id,saved.id)::text,verb,
 case when p_id is not null then jsonb_build_object('kind',p_kind,'updated_at',before_row.updated_at) end,
 case when saved.id is not null then jsonb_build_object('kind',p_kind,'updated_at',saved.updated_at) end);
 return to_jsonb(coalesce(saved,before_row));
end $term$;
revoke all on function public.admin_review_term(uuid,text,text,uuid,timestamptz,boolean) from public,anon,authenticated,service_role;
grant execute on function public.admin_review_term(uuid,text,text,uuid,timestamptz,boolean) to service_role;
create or replace function public.admin_save_patient_review(p_actor uuid,p_id uuid,p_version timestamptz,p_data jsonb,p_doctors uuid[])
returns uuid language plpgsql security definer set search_path='' as $fn$
declare
 old_row public.patient_reviews;
 r public.patient_reviews;
 prev uuid[]; old_terms uuid[]; selected uuid[];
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
   if cardinality(selected)>200 or cardinality(selected)<>(select count(*) from public.review_terms where id=any(selected)) then
     raise exception 'Invalid terms' using errcode='23503';
   end if;
 end if;
 r:=jsonb_populate_record(null::public.patient_reviews,p_data);
 if p_id is null then
 insert into public.patient_reviews(kind,title,category,review_date,display_name,age,gender,diagnosis,treatment,prior_treatment,summary,keywords,body,image_path,before_path,after_path,image_alt,youtube_id,quote,after_treatment,diagnostic_before_path,diagnostic_after_path)
 values(r.kind,r.title,r.category,r.review_date,r.display_name,r.age,r.gender,r.diagnosis,r.treatment,r.prior_treatment,r.summary,r.keywords,r.body,r.image_path,r.before_path,r.after_path,r.image_alt,r.youtube_id,r.quote,r.after_treatment,r.diagnostic_before_path,r.diagnostic_after_path) returning * into r;
 else
 update public.patient_reviews set kind=r.kind,title=r.title,category=r.category,review_date=r.review_date,display_name=r.display_name,age=r.age,gender=r.gender,diagnosis=r.diagnosis,treatment=r.treatment,prior_treatment=r.prior_treatment,summary=r.summary,keywords=r.keywords,body=r.body,image_path=r.image_path,before_path=r.before_path,after_path=r.after_path,image_alt=r.image_alt,youtube_id=r.youtube_id,quote=r.quote,after_treatment=r.after_treatment,diagnostic_before_path=r.diagnostic_before_path,diagnostic_after_path=r.diagnostic_after_path,updated_at=clock_timestamp()
 where id=p_id returning * into r;
 delete from public.patient_review_doctors where review_id=p_id;
 end if;
 insert into public.patient_review_doctors(review_id,doctor_id) select r.id,x from unnest(p_doctors) x;
 if selected is distinct from old_terms then
   delete from public.patient_review_terms where review_id=r.id;
   insert into public.patient_review_terms(review_id,term_id,position)
     select r.id,t,n from unnest(selected) with ordinality as v(t,n);
 end if;
 -- Only identifiers and metadata belong in the general audit log.
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'patient_reviews',r.id::text,case when p_id is null then 'INSERT' else 'UPDATE' end,
 case when p_id is not null then jsonb_build_object('kind',old_row.kind,'term_ids',old_terms,'doctor_ids',prev,'updated_at',old_row.updated_at) end,
 jsonb_build_object('kind',r.kind,'term_ids',selected,'doctor_ids',p_doctors,'updated_at',r.updated_at));
 return r.id;
end $fn$;
revoke all on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) to service_role;

notify pgrst,'reload schema';
end $step28$;
with f as (select unnest(array['public.admin_review_term(uuid,text,text,uuid,timestamptz,boolean)'::regprocedure,'public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[])'::regprocedure]) fn),
t as (select oid,relrowsecurity from pg_class where oid in ('public.review_terms'::regclass,'public.patient_review_terms'::regclass))
select (select count(*) from public.patient_reviews) reviews,
(select count(*) from public.review_terms where kind='diagnosis') diagnoses,
(select count(*) from public.review_terms where kind='treatment') treatments,
(select count(*) from public.patient_review_terms) links,
(select bool_and(relrowsecurity) from t) rls_all,
bool_and(has_function_privilege('service_role',fn,'execute')) service_all,
bool_or(has_function_privilege('anon',fn,'execute') or has_function_privilege('authenticated',fn,'execute')) client_rpc_any,
(select bool_or(has_table_privilege('anon',oid,'select,insert,update,delete') or has_table_privilege('authenticated',oid,'select,insert,update,delete')) from t) client_table_any from f;
