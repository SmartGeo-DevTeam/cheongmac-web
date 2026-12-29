-- STEP25. One atomic statement. No public review delivery or sample rows.
do $step25$
begin
perform set_config('lock_timeout','5s',true);
if to_regclass('public.patient_reviews') is not null or to_regclass('public.patient_review_doctors') is not null then
 raise exception 'STEP25: existing review tables detected. Verify before proceeding.';
end if;
create table public.patient_reviews (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('reviews','before-after','interviews')),
 title text not null check(length(btrim(title)) between 1 and 200),
 category text not null check(length(category) between 1 and 80),
 review_date date not null,
 display_name text not null check(length(display_name) between 1 and 40 and (display_name like '%*%' or display_name='익명')),
 age smallint check(age between 0 and 120),
 gender text check(gender in ('남성','여성')),
 views bigint not null default 0 check(views>=0),
 quote text,after_treatment text,diagnostic_before_path text,diagnostic_after_path text,
 diagnosis text, treatment text, prior_treatment text, summary text,
 keywords text[] not null default '{}',
 body jsonb not null check(jsonb_typeof(body->'root') is not distinct from 'object' and octet_length(body::text)<=524288),
 image_path text, before_path text, after_path text, image_alt text,
 youtube_id text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check ((kind='interviews')=(youtube_id is not null) and (youtube_id is null or youtube_id ~ '^[a-zA-Z0-9_-]{11}$')),
 check(kind='before-after' or (before_path is null and after_path is null and diagnostic_before_path is null and diagnostic_after_path is null)),
 check(diagnostic_before_path is null or diagnostic_before_path ~ '^patient-reviews/[a-f0-9-]{36}[.]webp$'),
 check(diagnostic_after_path is null or diagnostic_after_path ~ '^patient-reviews/[a-f0-9-]{36}[.]webp$'),
 check(image_path is null or image_path ~ '^patient-reviews/[a-f0-9-]{36}[.]webp$'),
 check(before_path is null or before_path ~ '^patient-reviews/[a-f0-9-]{36}[.]webp$'),
 check(after_path is null or after_path ~ '^patient-reviews/[a-f0-9-]{36}[.]webp$')
);
create index on public.patient_reviews(review_date desc, id);
create table public.patient_review_doctors(
 review_id uuid not null references public.patient_reviews(id) on delete cascade,
 doctor_id uuid not null references public.doctors(id) on delete restrict,
 primary key(review_id,doctor_id)
);
create index on public.patient_review_doctors(doctor_id);
alter table public.patient_reviews enable row level security;
alter table public.patient_review_doctors enable row level security;
revoke all on public.patient_reviews,public.patient_review_doctors from public,anon,authenticated,service_role;
grant select on public.patient_reviews,public.patient_review_doctors to service_role;
create function public.admin_save_patient_review(p_actor uuid,p_id uuid,p_version timestamptz,p_data jsonb,p_doctors uuid[])
returns uuid language plpgsql security definer set search_path='' as $fn$
declare
 old_row public.patient_reviews;
 r public.patient_reviews;
 prev uuid[];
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
 -- Only identifiers and metadata belong in the general audit log.
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'patient_reviews',r.id::text,case when p_id is null then 'INSERT' else 'UPDATE' end,
 case when p_id is not null then jsonb_build_object('kind',old_row.kind,'doctor_ids',prev,'updated_at',old_row.updated_at) end,
 jsonb_build_object('kind',r.kind,'doctor_ids',p_doctors,'updated_at',r.updated_at));
 return r.id;
end $fn$;
revoke all on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) to service_role;
notify pgrst,'reload schema';
end $step25$;
