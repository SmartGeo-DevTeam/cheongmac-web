-- STEP38. Run after 042. Preserve original labels as a read-only migration snapshot.
do $step38$
begin
 perform set_config('lock_timeout','5s',true);
 update admin_private.guard set revision=revision+1 where id=1;
 lock table public.specialties in share mode;
 lock table public.patient_reviews in access exclusive mode;
 if to_regclass('public.patient_review_terms') is null or exists (
   select 1 from pg_constraint where conrelid='public.patient_reviews'::regclass
   and contype='c' and pg_get_expr(conbin,conrelid) like '%kind%' and pg_get_expr(conbin,conrelid) like '%_path%'
 ) then raise exception 'Run SQL 040 and 042 first'; end if;
 if not exists (select 1 from pg_attribute where attrelid='public.patient_reviews'::regclass
                and attname='specialty_id' and not attisdropped) then
   alter table public.patient_reviews add column specialty_id uuid
     constraint reviews_specialty_fk references public.specialties(id) on delete restrict;
   -- Only exact, unambiguous names qualify. Never guess a patient's specialty.
   update public.patient_reviews r set specialty_id=(
      select (array_agg(s.id))[1] from public.specialties s
      join public.specialties g on g.id=s.parent_id
      join public.specialties root on root.id=coalesce(g.parent_id,g.id)
      where root.parent_id is null and root.code in ('vascular','general')
        and s.href ~ '^/(vascular|general)/' and s.name=r.category
      having count(*)=1
   ) where r.category <> '기타';
   if exists(select 1 from public.patient_reviews where category <> '기타' and specialty_id is null)
     then raise exception 'Unmatched or ambiguous review category. Check specialty names before retrying.'; end if;
   alter table public.patient_reviews rename column category to legacy_category;
   alter table public.patient_reviews alter column legacy_category drop not null;
   create index patient_reviews_specialty_idx on public.patient_reviews(specialty_id);
 elsif not exists(select 1 from pg_constraint where conrelid='public.patient_reviews'::regclass
     and conname='reviews_specialty_fk' and confrelid='public.specialties'::regclass and confdeltype='r')
 then raise exception 'Unexpected specialty schema'; end if;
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
 if not (p_data ? 'specialty_id') then
   raise exception 'Refresh review form' using errcode='22023';
 end if;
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
 insert into public.patient_reviews(kind,title,specialty_id,review_date,display_name,age,gender,diagnosis,treatment,prior_treatment,summary,keywords,body,image_path,before_path,after_path,image_alt,youtube_id,quote,after_treatment,diagnostic_before_path,diagnostic_after_path)
 values(r.kind,r.title,r.specialty_id,r.review_date,r.display_name,r.age,r.gender,r.diagnosis,r.treatment,r.prior_treatment,r.summary,r.keywords,r.body,r.image_path,r.before_path,r.after_path,r.image_alt,r.youtube_id,r.quote,r.after_treatment,r.diagnostic_before_path,r.diagnostic_after_path) returning * into r;
 else
 update public.patient_reviews set kind=r.kind,title=r.title,specialty_id=r.specialty_id,review_date=r.review_date,display_name=r.display_name,age=r.age,gender=r.gender,diagnosis=r.diagnosis,treatment=r.treatment,prior_treatment=r.prior_treatment,summary=r.summary,keywords=r.keywords,body=r.body,image_path=r.image_path,before_path=r.before_path,after_path=r.after_path,image_alt=r.image_alt,youtube_id=r.youtube_id,quote=r.quote,after_treatment=r.after_treatment,diagnostic_before_path=r.diagnostic_before_path,diagnostic_after_path=r.diagnostic_after_path,updated_at=clock_timestamp()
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
 case when p_id is not null then jsonb_build_object('kind',old_row.kind,'specialty_id',old_row.specialty_id,'term_ids',old_terms,'doctor_ids',prev,'updated_at',old_row.updated_at) end,
 jsonb_build_object('kind',r.kind,'specialty_id',r.specialty_id,'term_ids',selected,'doctor_ids',p_doctors,'updated_at',r.updated_at));
 return r.id;
end $fn$;
revoke all on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) to service_role;


 notify pgrst,'reload schema';
end $step38$;

select exists(select 1 from pg_constraint where conrelid='public.patient_reviews'::regclass
    and conname='reviews_specialty_fk' and confrelid='public.specialties'::regclass and confdeltype='r') as specialty_fk,
 (select count(*) from public.patient_reviews r left join public.specialties s on r.specialty_id=s.id
    where r.specialty_id is not null and s.id is null) as broken_links,
 (select relrowsecurity from pg_class where oid='public.patient_reviews'::regclass) as rls_on,
 has_function_privilege('service_role',oid,'execute') as service_rpc,
 (has_function_privilege('anon',oid,'execute') or has_function_privilege('authenticated',oid,'execute')) as client_rpc
 from pg_proc where oid='public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[])'::regprocedure;
