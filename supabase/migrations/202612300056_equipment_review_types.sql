begin;
create table if not exists public.hospital_catalog(
 id uuid primary key default gen_random_uuid(),kind text not null check(kind in ('equipment','non-covered-fees')),
 section text not null,sort_order int not null check(sort_order>=0),
 payload jsonb not null check(jsonb_typeof(payload)='object'),assets text[] not null default '{}',
 created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create unique index if not exists equipment_slug on public.hospital_catalog((payload->>'id')) where kind='equipment';
alter table public.hospital_catalog enable row level security;
revoke all on public.hospital_catalog from public,anon,authenticated,service_role;
grant select on public.hospital_catalog to service_role;
do $init$
begin
 if to_regclass('admin_private.seed_log_051') is null and to_regclass('admin_private.equipment_seed_056') is null then
  create table admin_private.equipment_seed_056(id integer primary key);
  if not exists(select from public.hospital_catalog where kind='equipment') then
   insert into public.hospital_catalog(kind,section,sort_order,payload)
   select kind,section,sort_order,payload from jsonb_to_recordset($items$[{"section": "imaging", "payload": {"id": "ct", "category": "imaging", "title": "전신용 CT", "model": "Ingenuity Elite 128", "image": "/equipment/equipment-1.png", "detail": {"englishName": "Computed Tomography", "description": "인체 단면을 3차원 입체 영상으로 정밀하게 구현하는 장비로, 혈관 구조와 장기 병변을 진단하는 데 활용합니다.", "highlights": ["128채널을 이용한 정밀 영상 촬영", "iDose4 기술을 활용한 영상 재구성"], "diseases": ["혈관질환", "심혈관질환", "악성종양 (암)", "복부·소화기질환", "흉부·폐질환", "근골격계질환"], "cases": [{"id": "pelvic", "title": "골반정맥류 (골반울혈증후군)", "images": [{"id": "main", "src": "/equipment/temp-1.png", "label": "골반정맥류 (골반울혈증후군)"}], "description": "골반 내 정맥의 확장 여부를 살펴보는 영상 사례입니다."}, {"id": "varicocele", "title": "정계정맥류", "images": [{"id": "main", "src": "/equipment/temp-2.png", "label": "정계정맥류"}], "description": "정맥의 확장 상태를 확인하는 영상 사례입니다."}, {"id": "dvt", "title": "심부정맥혈전증", "images": [{"id": "before", "src": "/equipment/temp-3.png", "label": "심부정맥혈전증 치료 전"}, {"id": "after", "src": "/equipment/temp-4.png", "label": "심부정맥혈전증 치료 후"}], "description": "치료 전후의 혈관 상태를 비교하는 영상 사례입니다."}]}}, "kind": "equipment", "sort_order": 1}, {"section": "imaging", "payload": {"id": "logiq-p9-pro", "category": "imaging", "title": "진단전용 초음파", "model": "GE LOGIQ P9 Pro", "image": "/equipment/equipment-2.png", "detail": {"englishName": "Ultrasound System", "description": "피부 아래 미세혈관까지 관찰하는 고성능 하이엔드 초음파 장비입니다.", "highlights": ["실시간 도플러로 혈류 방향·속도 측정", "선명한 해상도와 깊은 투과율"], "diseases": ["하지정맥류", "정계정맥류", "골반정맥류", "말초동맥질환", "심부정맥혈전증", "동맥경화"]}}, "kind": "equipment", "sort_order": 2}, {"section": "imaging", "payload": {"id": "epiq-7g", "category": "imaging", "title": "전신 초음파", "model": "PHILIPS EPIQ 7G", "image": "/equipment/equipment-3.png", "detail": {"englishName": "Ultrasound System", "description": "혈관뿐 아니라 전신 장기까지 정밀하게 검사할 수 있는 고사양 초음파입니다.", "highlights": ["nSIGHT 기술로 고해상도 영상 제공", "미세 혈류 감지 기능 (Micro CPA)"], "diseases": ["정맥류", "갑상선질환", "유방질환", "복부질환", "심장질환", "자궁 등 부인과질환", "전신 건강상태 평가"]}}, "kind": "equipment", "sort_order": 3}, {"section": "imaging", "payload": {"id": "infinix-core", "category": "imaging", "title": "혈관조영장비", "model": "Canon Infinix-i Core +", "image": "/equipment/equipment-4.png", "detail": {"englishName": "Interventional Angiography System", "description": "혈관 내부를 실시간 영상으로 확인하며 진단과 시술을 동시에 시행할 수 있는 중재적 시술 장비입니다.", "highlights": ["진단·시술 동시 가능한 하이브리드 시스템", "환자의 움직임을 최소화한 시술 접근성"], "diseases": ["혈관질환", "심혈관질환", "악성종양 (암)", "복부·소화기질환", "흉부·폐질환", "근골격계질환", "미세한 장기병소"]}}, "kind": "equipment", "sort_order": 4}, {"section": "functional", "payload": {"id": "vp-1000", "category": "functional", "title": "동맥경화 진단장비", "model": "Omron VP-1000 plus", "image": "/equipment/equipment-5.png", "detail": {"englishName": "ABI Testing Device", "description": "동맥 탄력성과 혈관의 협착 정도를 측정하여 동맥경화·말초동맥질환을 평가합니다.", "highlights": ["통증·부작용 없는 비침습 검사", "PWV+ABI를 5분 내 동시 측정"], "diseases": ["동맥경화", "하지동맥폐색증", "혈관노화", "뇌·심혈관질환 발병 위험도", "심근경색·뇌경색"]}}, "kind": "equipment", "sort_order": 5}, {"section": "functional", "payload": {"id": "cobas-e411", "category": "functional", "title": "생화학 면역검사장비", "model": "Roche Cobas e411", "image": "/equipment/equipment-6.png", "detail": {"englishName": "Clinical Chemistry and Immunoassay Analyzer", "description": "소량의 혈액으로 갑상선, 호르몬, 종양표지자, 바이러스 등 다양한 면역 검사를 수행하는 장비입니다.", "highlights": ["다항목 정밀분석·빠른 결과", "치료 전 안전성 평가"], "diseases": ["갑상선", "호르몬", "종양 표지자", "심혈관질환", "간염성질환"]}}, "kind": "equipment", "sort_order": 6}, {"section": "procedure", "payload": {"id": "venue-50", "category": "procedure", "title": "시술전용 초음파", "model": "GE Venue 50", "image": "/equipment/equipment-7.png", "detail": {"englishName": "Procedural Ultrasound System", "description": "혈관의 위치와 상태를 실시간으로 확인하는 시술 전용 이동형 초음파입니다.", "highlights": ["Pinpoint GT 기술로 선명한 시술 위치 표현", "신속한 진단·시술이 필요한 의료 현장에 최적화"], "diseases": ["하지정맥류", "투석혈관", "혈관 접근 가이드"]}}, "kind": "equipment", "sort_order": 7}, {"section": "procedure", "payload": {"id": "venaseal", "category": "procedure", "title": "하지정맥류 치료 의료기기", "model": "베나실 VenaSeal™", "image": "/equipment/equipment-8.png", "detail": {"englishName": "Cyanoacrylate Closure Device", "description": "의료용 생체접합제를 카테터로 주입해 역류 정맥을 폐쇄하는 정맥폐쇄 의료기기입니다.", "highlights": ["의료용 접합제를 이용한 정맥 폐쇄", "열에너지를 사용하지 않는 방식"], "diseases": ["하지정맥류"]}}, "kind": "equipment", "sort_order": 8}, {"section": "procedure", "payload": {"id": "clarivein", "category": "procedure", "title": "하지정맥류 치료 의료기기", "model": "클라리베인 ClariVein® IC", "image": "/equipment/equipment-9.png", "detail": {"englishName": "Mechanochemical Ablation Device", "description": "회전 카테터로 물리적 자극과 약물 주입을 동시에 시행하는 기계화학적 정맥폐쇄 의료기기입니다.", "highlights": ["기계적 자극과 약물 주입 병행", "비열 치료 방식"], "diseases": ["하지정맥류"]}}, "kind": "equipment", "sort_order": 9}, {"section": "procedure", "payload": {"id": "flebogrif", "category": "procedure", "title": "하지정맥류 치료 의료기기", "model": "플레보그립 Flebogrif®", "image": "/equipment/equipment-10.png", "detail": {"englishName": "Mechanochemical Ablation Device", "description": "갈고리형 카테터의 물리적 자극과 거품형 경화제를 결합한 기계화학적 정맥폐쇄 의료기기입니다.", "highlights": ["물리적 자극과 경화제 주입 결합", "하지정맥류 치료에 사용"], "diseases": ["하지정맥류"]}}, "kind": "equipment", "sort_order": 10}, {"section": "procedure", "payload": {"id": "diode-1940", "category": "procedure", "title": "레이저 장비", "model": "Diotech Diode 1940nm", "image": "/equipment/equipment-11.png", "detail": {"englishName": "Endovenous Laser Ablation System", "description": "혈관 내벽에 열에너지를 조사하여 혈관을 수축·폐쇄하는 레이저 치료 장비입니다.", "highlights": ["정밀한 열 전달로 주변 조직 손상 최소화", "직경이 굵고 굽게 뻗은 복재정맥 치료에 사용"], "diseases": ["하지정맥류"]}}, "kind": "equipment", "sort_order": 11}, {"section": "procedure", "payload": {"id": "closure-rfg", "category": "procedure", "title": "고주파 치료기", "model": "Covidien ClosureRFG™", "image": "/equipment/equipment-12.png", "detail": {"englishName": "Radiofrequency Ablation System", "description": "혈관 내벽에 고주파 열에너지를 전달해 혈관을 폐쇄시키는 치료기기입니다.", "highlights": ["혈관이 많이 확장된 경우에도 사용 가능", "레이저 대비 적은 통증·멍"], "diseases": ["하지정맥류"]}}, "kind": "equipment", "sort_order": 12}, {"section": "procedure", "payload": {"id": "ds-3000", "category": "procedure", "title": "의약품 주입펌프", "model": "DAIWHA DS-3000", "image": "/equipment/equipment-13.png", "detail": {"englishName": "Infusion Pump", "description": "환자에게 정량의 약물을 주입하거나 시간당 정확한 양으로 주입할 때 사용하는 의료기기입니다.", "highlights": ["정밀 용량 제어·안전한 투약·자동 주입"], "diseases": ["시술 중 약물투여", "수술 전후 관리"]}}, "kind": "equipment", "sort_order": 13}, {"section": "procedure", "payload": {"id": "bm3", "category": "procedure", "title": "환자케어 모니터", "model": "BioNet BM3", "image": "/equipment/equipment-14.png", "detail": {"englishName": "Patient Monitoring System", "description": "환자의 혈압, 심박동수, 호흡수 등을 실시간으로 확인하는 환자 케어 장비입니다.", "highlights": ["EtCO2 기반 실시간 호흡 모니터링"], "diseases": ["시술 중 안전관리", "수술 전후 모니터링"]}}, "kind": "equipment", "sort_order": 14}, {"section": "special", "payload": {"id": "o2-fresh", "category": "special", "title": "고압산소치료기", "model": "HBOT O2 Fresh M50", "image": "/equipment/equipment-15.png", "detail": {"englishName": "Hyperbaric Oxygen Chamber", "description": "높은 압력 환경에서 고농도 산소를 공급해 손상 조직의 회복을 돕는 치료 장비입니다.", "highlights": ["고농도 산소공급", "조직재생 촉진"], "diseases": ["당뇨병성 족부궤양", "상처 치유", "화상", "일산화탄소·시안화물 중독", "버거씨병", "감압병 및 가스 색전증", "돌발성 난청", "수술 후 회복"]}}, "kind": "equipment", "sort_order": 15}]$items$::jsonb) as v(kind text,section text,sort_order integer,payload jsonb);
  end if;
 end if;
end $init$;
create or replace function public.admin_catalog_write(actor uuid,record_id uuid,version_at timestamptz,board text,remove boolean,details jsonb)
returns void language plpgsql security definer set search_path='' as $fn$
declare oldrow public.hospital_catalog; result public.hospital_catalog;
begin
 if not exists(select from public.admin_users where user_id=actor and is_active and role in ('super_admin','admin')) then raise exception 'Forbidden';end if;
 if record_id is not null then
  select * into strict oldrow from public.hospital_catalog where id=record_id and kind=board and updated_at=version_at for update;
 end if;
 if remove then
  delete from public.hospital_catalog where id=record_id;
 elsif record_id is null then
  insert into public.hospital_catalog(kind,section,sort_order,payload,assets)
  values(board,details->>'section',(details->>'sort_order')::integer,details->'payload',array(select jsonb_array_elements_text(details->'assets'))) returning * into result;
 else
  update public.hospital_catalog set section=details->>'section',sort_order=(details->>'sort_order')::integer,payload=details->'payload',assets=array(select jsonb_array_elements_text(details->'assets')),updated_at=clock_timestamp() where id=record_id returning * into result;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(actor,board,coalesce(record_id,result.id)::text,case when remove then 'DELETE' when record_id is null then 'INSERT' else 'UPDATE' end,to_jsonb(oldrow),to_jsonb(result));
end $fn$;
revoke all on function public.admin_catalog_write(uuid,uuid,timestamptz,text,boolean,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_catalog_write(uuid,uuid,timestamptz,text,boolean,jsonb) to service_role;

create table if not exists public.review_types(
 code text primary key default gen_random_uuid()::text,
 kind text not null check(kind in ('reviews','before-after','interviews')),
 name text not null check(length(trim(name)) between 1 and 60),
 color text not null check(color ~ '^#[0-9a-f]{6}$'),
 created_at timestamptz not null default clock_timestamp(), updated_at timestamptz not null default clock_timestamp(),
 unique(code,kind)
);
create unique index if not exists review_types_name on public.review_types(lower(trim(name)));
alter table public.review_types enable row level security;
revoke all on public.review_types from public,anon,authenticated,service_role;
grant select on public.review_types to service_role;
insert into public.review_types(code,kind,name,color) values
 ('reviews','reviews','치료 후기','#2563eb'),('before-after','before-after','치료 전후','#166534'),('interviews','interviews','영상 인터뷰','#6b21a8') on conflict(code) do nothing;
alter table public.patient_reviews add column if not exists type_code text;
update public.patient_reviews set type_code=kind where type_code is null;
alter table public.patient_reviews alter column type_code set not null;
do $$ begin
 if not exists(select from pg_constraint where conrelid='public.patient_reviews'::regclass and conname='review_type_fk') then
 alter table public.patient_reviews add constraint review_type_fk foreign key(type_code,kind) references public.review_types(code,kind);
 end if;
end $$;
create or replace function public.admin_review_type(p_actor uuid,p_code text,p_version timestamptz,p_kind text,p_name text,p_color text,p_delete boolean)
returns void language plpgsql security definer set search_path='' as $fn$
declare prev public.review_types; r public.review_types;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 if p_code is null then
  if p_delete or p_version is not null then raise exception 'Invalid'; end if;
  insert into public.review_types(kind,name,color) values(p_kind,trim(p_name),lower(p_color)) returning * into r;
 else
  select * into prev from public.review_types where code=p_code and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
  if p_delete then
   if prev.code=prev.kind then raise exception 'Default' using errcode='23503';end if;
   delete from public.review_types where code=p_code;
  else
   update public.review_types set name=trim(p_name),color=lower(p_color),updated_at=clock_timestamp() where code=p_code returning * into r;
  end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'review_types',coalesce(p_code,r.code),case when p_delete then 'DELETE' when p_code is null then 'INSERT' else 'UPDATE' end,case when p_code is not null then to_jsonb(prev) end,case when not p_delete then to_jsonb(r) end);
end $fn$;
revoke all on function public.admin_review_type(uuid,text,timestamptz,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.admin_review_type(uuid,text,timestamptz,text,text,text,boolean) to service_role;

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
 insert into public.patient_reviews(type_code,kind,title,specialty_id,review_date,display_name,age,gender,diagnosis,treatment,prior_treatment,summary,keywords,body,image_path,before_path,after_path,image_alt,youtube_id,quote,after_treatment,diagnostic_before_path,diagnostic_after_path,motion_path,is_published)
 values(coalesce(r.type_code,r.kind),r.kind,r.title,r.specialty_id,r.review_date,r.display_name,r.age,r.gender,r.diagnosis,r.treatment,r.prior_treatment,r.summary,r.keywords,r.body,r.image_path,r.before_path,r.after_path,r.image_alt,r.youtube_id,r.quote,r.after_treatment,r.diagnostic_before_path,r.diagnostic_after_path,r.motion_path,r.is_published) returning * into r;
 else
 update public.patient_reviews set type_code=coalesce(r.type_code,r.kind),kind=r.kind,title=r.title,specialty_id=r.specialty_id,review_date=r.review_date,display_name=r.display_name,age=r.age,gender=r.gender,diagnosis=r.diagnosis,treatment=r.treatment,prior_treatment=r.prior_treatment,summary=r.summary,keywords=r.keywords,body=r.body,image_path=r.image_path,before_path=r.before_path,after_path=r.after_path,image_alt=r.image_alt,youtube_id=r.youtube_id,quote=r.quote,after_treatment=r.after_treatment,diagnostic_before_path=r.diagnostic_before_path,diagnostic_after_path=r.diagnostic_after_path,motion_path=r.motion_path,is_published=r.is_published,home_motion_order=case when r.is_published and r.motion_path is not distinct from old_row.motion_path then old_row.home_motion_order else null end,updated_at=clock_timestamp()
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
 case when p_id is not null then jsonb_build_object('type_code',old_row.type_code,'kind',old_row.kind,'specialty_id',old_row.specialty_id,'term_ids',old_terms,'diagnosis_ids',old_diagnoses,'published',old_row.is_published,'doctor_ids',prev,'updated_at',old_row.updated_at) end,
 jsonb_build_object('type_code',r.type_code,'kind',r.kind,'specialty_id',r.specialty_id,'term_ids',selected,'diagnosis_ids',diagnoses,'published',r.is_published,'doctor_ids',p_doctors,'updated_at',r.updated_at));
 return r.id;
end $fn$;
revoke all on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_patient_review(uuid,uuid,timestamptz,jsonb,uuid[]) to service_role;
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
  if p_data->>'move' in ('up','down') then
   with ranked as materialized (
    select e.id,e.updated_at,to_jsonb(e) old_data,row_number() over(order by e.sort_order,e.id)::int pos
    from public.home_small_banners e where e.is_active
   ), pair as (
    select a.pos x,b.pos y from ranked a join ranked b on b.pos=a.pos+case p_data->>'move' when 'up' then -1 else 1 end
     where a.id=p_id and b.id=(p_data->>'neighbor')::uuid and b.updated_at=(p_data->>'version')::timestamptz
   ), changed as (
    update public.home_small_banners e set sort_order=case a.pos when x then y when y then x else a.pos end,updated_at=clock_timestamp()
     from ranked a cross join pair where e.id=a.id and (e.sort_order<>a.pos or a.pos in (x,y))
     returning e.id,a.old_data,to_jsonb(e) new_data
   )
   insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
   select p_actor,'home_small_banners',id::text,'UPDATE',old_data,new_data from changed;
   if not found then raise exception 'Conflict' using errcode='40001'; end if;
   return;
  end if;
  r:=jsonb_populate_record(null::public.home_small_banners,p_data);
  if r.is_active and not coalesce(old_row.is_active,false) then
   select coalesce(max(sort_order),0)+1 into r.sort_order from public.home_small_banners where is_active;
  else r.sort_order:=coalesce(old_row.sort_order,1); end if;
  if p_id is null then insert into public.home_small_banners(title,link_label,background_color,image_path,link_url,is_active,sort_order) values(r.title,coalesce(r.link_label,'바로가기'),r.background_color,r.image_path,r.link_url,r.is_active,r.sort_order) returning * into r;
  else update public.home_small_banners set title=r.title,link_label=coalesce(r.link_label,old_row.link_label),background_color=r.background_color,image_path=r.image_path,link_url=r.link_url,is_active=r.is_active,sort_order=r.sort_order,updated_at=clock_timestamp() where id=p_id returning * into r;end if;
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
select (select count(*) from public.hospital_catalog where kind='equipment') equipment,
 (select count(*) from public.review_types) review_types,
 (select count(*) from public.home_small_banners where is_active) active_banners;
