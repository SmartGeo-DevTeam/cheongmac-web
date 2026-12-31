begin;
-- Keep any non-placeholder historical values intact.
update public.hospital_catalog set payload=payload-'classification'
 where kind='non-covered-fees' and payload->>'classification'='-';
create table if not exists admin_private.seed_060(id int primary key);
alter table public.hospital_directory drop constraint if exists hospital_directory_board_check;
alter table public.hospital_directory add constraint hospital_directory_board_check check(board in ('hospital-info','floors','facilities','facility-types'));
create unique index if not exists unique_facility_type on public.hospital_directory(lower(btrim(payload->>'name'))) where board='facility-types';
do $seed$
begin
 insert into admin_private.seed_060 values(1) on conflict do nothing;
 if found then
 insert into public.hospital_directory(board,id,payload,sort_order)
 select 'facility-types',code,jsonb_build_object('name',label,'color',color),pos from (values
 ('outpatient','외래진료','#2563eb',1),('examination','검사','#166534',2),('hospitalized','입원','#6b21a8',3),('convenience','편의시설','#9a3412',4)) t(code,label,color,pos);
 end if;
end $seed$;
alter table public.hospital_directory add column if not exists facility_type_id text generated always as (case when board='facilities' then payload->>'category' end) stored references public.hospital_directory(id) on delete restrict;
create index if not exists directory_by_type on public.hospital_directory(facility_type_id);
create or replace function public.admin_directory_write(
 p_actor uuid,p_board text,p_id text,p_version timestamptz,p_op text,p_data jsonb
) returns void language plpgsql security definer set search_path='' as $$
declare
 prev public.hospital_directory; result public.hospital_directory; adjacent public.hospital_directory;
 swapped public.hospital_directory; parent text:=p_data->>'parent_id'; files text[];
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then
  raise exception 'Forbidden' using errcode='42501';
 end if;
 if p_id is not null then
  select * into prev from public.hospital_directory where board=p_board and id=p_id and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 if p_board='hospital-info' and (p_id is distinct from 'main' or p_op<>'save') then raise exception 'Invalid operation';end if;
 if p_op='save' then
  if p_board='facilities' and not exists(select from public.hospital_directory where board='facility-types' and id=p_data#>>'{payload,category}') then raise exception 'Invalid category';end if;
  if p_board='facilities' and not exists(select from public.hospital_directory where id=parent and board='floors') then raise exception 'Invalid floor' using errcode='23503';end if;
  files:=array(select jsonb_array_elements_text(p_data->'assets'));
  if p_id is null then
   insert into public.hospital_directory(board,parent_id,payload,assets,sort_order)
    select p_board,parent,p_data->'payload',files,coalesce(max(sort_order),0)+1 from public.hospital_directory where board=p_board returning * into result;
  else
   update public.hospital_directory set parent_id=parent,payload=p_data->'payload',assets=files,updated_at=clock_timestamp() where id=p_id returning * into result;
  end if;
 elsif p_op='delete' and p_id is not null then
  delete from public.hospital_directory where id=p_id;
 elsif p_op in ('up','down') and p_id is not null then
  select * into adjacent from public.hospital_directory where board=p_board and
   case when p_op='up' then sort_order<prev.sort_order else sort_order>prev.sort_order end
   order by abs(sort_order-prev.sort_order) limit 1 for update;
  if not found or adjacent.id is distinct from p_data->>'neighbor' or adjacent.updated_at is distinct from (p_data->>'stamp')::timestamptz then raise exception 'Conflict' using errcode='40001';end if;
  update public.hospital_directory set sort_order=prev.sort_order,updated_at=clock_timestamp() where id=adjacent.id returning * into swapped;
  update public.hospital_directory set sort_order=adjacent.sort_order,updated_at=clock_timestamp() where id=p_id returning * into result;
  insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
   values(p_actor,p_board,adjacent.id,'UPDATE',to_jsonb(adjacent),to_jsonb(swapped));
 else raise exception 'Invalid operation';end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,p_board,coalesce(p_id,result.id),case when p_op='delete' then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,to_jsonb(prev),to_jsonb(result));
end $$;
revoke all on function public.admin_directory_write(uuid,text,text,timestamptz,text,jsonb) from public,anon,authenticated;
grant execute on function public.admin_directory_write(uuid,text,text,timestamptz,text,jsonb) to service_role;
create table if not exists public.clinician_accounts(
 user_id uuid primary key references auth.users on delete cascade,
 doctor_id uuid not null unique references public.doctors on delete cascade,
 updated_at timestamptz not null default now());
create table if not exists public.medical_consultations(
 id integer generated by default as identity primary key,
 owner_id uuid references auth.users on delete set null,
 specialty_id uuid references public.specialties on delete restrict,
 doctor_id uuid references public.doctors on delete restrict,
 title text not null check(length(btrim(title)) between 1 and 160),
 question jsonb not null,author text not null,phone text,birth text,wants_call boolean not null default false,
 attachment text, is_public boolean not null default false,is_demo boolean not null default false,
 answer jsonb,answered_at timestamptz,answered_by uuid references auth.users on delete set null,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index if not exists consultation_owner on public.medical_consultations(owner_id);
create index if not exists consultation_doctor on public.medical_consultations(doctor_id);
alter table public.medical_consultations enable row level security;
alter table public.clinician_accounts enable row level security;
revoke all on public.medical_consultations,public.clinician_accounts from public,anon,authenticated,service_role;
grant select on public.medical_consultations,public.clinician_accounts to service_role;
grant insert on public.medical_consultations to service_role;
grant usage on sequence public.medical_consultations_id_seq to service_role;

do $seed$
begin
 insert into admin_private.seed_060 values(2) on conflict do nothing;
 if found and not exists(select from public.medical_consultations) and not exists(select from pg_class where relname='seed_log_051') then
 insert into public.medical_consultations(id,specialty_id,doctor_id,title,question,author,attachment,is_public,is_demo,answer,answered_at,created_at)
 select (r->>'id')::integer,(select s.id from public.specialties s where s.code=r->>'code' limit 1),
 (select d.id from public.doctors d where d.name=r->>'clinician' and status='active' order by id limit 1),
 '[예시] '||(r->>'title'),r->'question',coalesce(r->>'author','익명'),r->>'imageSrc',not (r->>'isPrivate')::boolean,true,
 nullif(r->'answer','null'::jsonb),case when r->>'answer' is not null then (r->>'date')::date end,(r->>'date')::date
 from jsonb_array_elements('[{"id": 1, "category": "varicose", "title": "오래 서서 일하는데 저녁마다 다리가 무겁습니다", "date": "2026-10-28", "author": "강준현", "isPrivate": true, "doctor": {"name": "박용범 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "장시간 서서 일한 후 다리가 무겁고 붓는 느낌이 있어 상담을 요청합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "지속적인 불편감이 있다면 진료를 통해 정맥 순환 상태를 확인하는 것이 좋습니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-venous-varicose", "clinician": "박용범"}, {"id": 2, "category": "other", "title": "하지동맥폐색, 하지정맥류 악화", "date": "2026-10-28", "author": "강준현", "isPrivate": false, "doctor": {"name": "박용범 원장", "department": "혈관외과"}, "imageSrc": "/consultation/temp.png", "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "다리 혈관이 도드라져 보여서 문의드립니다. 증상이 동맥과 정맥 중 어떤 질환과 관련된 것인지 궁금합니다. 필요한 검사가 있다면 안내 부탁드립니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "사진만으로 질환을 확정할 수는 없습니다. 증상과 현재 상태에 대한 문진 및 진찰을 통해 필요한 검사를 결정하는 것이 좋습니다. 불편감이 지속된다면 병원에 내원하여 진료받으시길 권합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": null, "clinician": "박용범"}, {"id": 3, "category": "dvt", "title": "한쪽 다리만 붓는데 검사를 받아야 할까요?", "date": "2026-10-28", "author": "강준현", "isPrivate": true, "doctor": {"name": "변승재 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "며칠 전부터 한쪽 다리가 부어 검사가 필요한지 궁금합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "증상이 지속되거나 통증 등이 있다면 진료를 통해 원인을 확인하는 것이 중요합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-venous-thrombosis", "clinician": "변승재"}, {"id": 4, "category": "varicocele", "title": "정계정맥류 수술 비용이 궁금합니다", "date": "2026-10-28", "author": "강준현", "isPrivate": true, "hasLinkIcon": true, "doctor": {"name": "전진원 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "정계정맥류 치료 방법과 비용에 관해 문의드립니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "치료 및 비용에 대한 상세 안내는 검사와 진료 후에 확인할 수 있습니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-venous-varicocele", "clinician": "전진원"}, {"id": 5, "category": "fibroids", "title": "자궁근종색전술 치료 가능한가요?", "date": "2026-10-28", "author": "강준현", "isPrivate": false, "doctor": {"name": "장지란 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "자궁근종 색전술이 가능한지 궁금합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "크기, 위치 및 증상 등을 진료에서 확인한 후 치료 가능 여부를 안내할 수 있습니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "general-gynecology-uterus", "clinician": "장지란"}, {"id": 6, "category": "other", "title": "하지동맥폐색, 하지정맥류 악화", "date": "2026-10-28", "author": "강준현", "isPrivate": true, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "다리 불편감이 최근 악화되어 문의드립니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": null, "clinician": "", "answer": null}, {"id": 7, "category": "varicose", "title": "비용 문의", "date": "2026-10-28", "author": "강준현", "isPrivate": false, "doctor": {"name": "전진원 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "하지정맥류 검사 및 치료 비용이 궁금합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "검사 범위와 치료 방식에 따라 달라질 수 있어 진료 후 안내 가능합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-venous-varicose", "clinician": "전진원"}, {"id": 8, "category": "pelvic-vein", "title": "골반 통증과 정맥류 검사에 대해 문의드립니다", "date": "2026-10-25", "author": "강준현", "isPrivate": false, "doctor": {"name": "장지란 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "골반 통증이 있을 때 어떤 검사를 하는지 궁금합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "증상과 진료 결과에 따라 필요한 검사가 달라질 수 있습니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-venous-pelvic", "clinician": "장지란"}, {"id": 9, "category": "peripheral-artery", "title": "걸을 때 종아리가 아픈데 혈관 검사가 필요할까요?", "date": "2026-10-23", "author": "강준현", "isPrivate": true, "doctor": {"name": "전진원 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "걷는 도중 종아리가 아프다가 쉬면 나아집니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "증상에 대한 진료와 검사로 원인을 확인하는 것이 중요합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-arterial-occlusion", "clinician": "전진원"}, {"id": 10, "category": "dialysis-access", "title": "투석혈관 협착 검사는 어떻게 진행되나요?", "date": "2026-10-20", "author": "강준현", "isPrivate": false, "doctor": {"name": "박용범 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "투석혈관 검사를 받는 과정이 궁금합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "현재 상태에 따라 적합한 검사를 안내받을 수 있습니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-dialysis", "clinician": "박용범"}, {"id": 11, "category": "diabetic-foot", "title": "당뇨발 혈액순환 검사를 받아야 할까요?", "date": "2026-10-18", "author": "강준현", "isPrivate": false, "doctor": {"name": "변승재 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "발 저림이 있을 때 어떤 진료를 받아야 할지 궁금합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "증상과 기저 질환을 함께 확인한 후 검사 필요성을 판단합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-arterial-foot", "clinician": "변승재"}, {"id": 12, "category": "varicose", "title": "압박스타킹은 언제 착용하는 것이 좋나요?", "date": "2026-10-15", "author": "강준현", "isPrivate": false, "doctor": {"name": "박용범 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "압박스타킹 착용 방법이 궁금합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "개인의 상태에 따라 착용 방법이 다르므로 진료 후 안내받으세요.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-venous-varicose", "clinician": "박용범"}, {"id": 13, "category": "dvt", "title": "다리 부종이 오래 지속되어 걱정입니다", "date": "2026-10-12", "author": "강준현", "isPrivate": true, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "다리 부종이 반복되어 상담받고 싶습니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-venous-thrombosis", "clinician": "", "answer": null}, {"id": 14, "category": "varicose", "title": "하지정맥류 검사 예약 전에 궁금한 점이 있습니다", "date": "2026-10-10", "author": "강준현", "isPrivate": false, "doctor": {"name": "전진원 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "하지정맥류 검사는 어떤 방식인지 궁금합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "진료 시 증상과 혈관 상태에 따라 필요한 검사를 진행합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "vascular-venous-varicose", "clinician": "전진원"}, {"id": 15, "category": "fibroids", "title": "자궁근종 치료 후 일상 복귀까지 얼마나 걸리나요?", "date": "2026-10-07", "author": "강준현", "isPrivate": false, "doctor": {"name": "장지란 원장", "department": "혈관외과"}, "question": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "치료 후 회복 기간이 궁금합니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "answer": {"root": {"type": "root", "version": 1, "children": [{"type": "paragraph", "version": 1, "children": [{"type": "text", "version": 1, "text": "치료 방법과 개인 상태에 따라 달라질 수 있어 진료 후 안내드립니다.", "format": 0, "style": "", "mode": "normal", "detail": 0}], "direction": null, "format": "", "indent": 0}], "direction": null, "format": "", "indent": 0}}, "code": "general-gynecology-uterus", "clinician": "장지란"}]'::jsonb) r;
 perform setval('public.medical_consultations_id_seq',(select max(id) from public.medical_consultations));
 end if;
end $seed$;
create or replace function public.link_clinician(actor uuid,account uuid,doctor uuid,prior uuid)
returns void language plpgsql security definer set search_path='' as $fn$
declare prev uuid;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select from public.admin_users where user_id=actor and is_active and role='super_admin') then raise exception 'Forbidden';end if;
 if doctor is not null and not exists(select from auth.users u join auth.identities i on i.user_id=u.id where u.id=account and u.email_confirmed_at is not null and i.provider in ('google','kakao','custom:naver')) then raise exception 'Invalid account';end if;
 select doctor_id into prev from public.clinician_accounts where user_id=account for update;
 if prev is distinct from prior then raise exception 'Conflict';end if;
 if doctor is null then delete from public.clinician_accounts where user_id=account;
 else
  if not exists(select from public.doctors where id=doctor and status='active') then raise exception 'Inactive';end if;
  insert into public.clinician_accounts(user_id,doctor_id) values(account,doctor) on conflict(user_id) do update set doctor_id=doctor,updated_at=clock_timestamp();
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(actor,'clinician_accounts',account::text,case when doctor is null then 'DELETE' when prev is null then 'INSERT' else 'UPDATE' end,jsonb_build_object('doctor_id',prev),jsonb_build_object('doctor_id',doctor));
end $fn$;

create or replace function public.consultation_write(actor uuid,cid integer,version_at timestamptz,op text,doctor uuid,body jsonb)
returns void language plpgsql security definer set search_path='' as $fn$
declare prev public.medical_consultations;
begin
 select * into strict prev from public.medical_consultations where id=cid and updated_at=version_at for update;
 if op='reply' then
  perform 1 from public.clinician_accounts a join public.doctors d on d.id=a.doctor_id
   where a.user_id=actor and a.doctor_id=prev.doctor_id and d.status='active' for share;
  if not found or body is null or prev.is_demo or (prev.answer is not null and prev.answered_by is distinct from actor) then raise exception 'Forbidden';end if;
  update public.medical_consultations set answer=body,answered_at=now(),answered_by=actor,updated_at=clock_timestamp() where id=cid;
 else
  if not exists(select from public.admin_users where user_id=actor and role in ('admin','super_admin') and is_active) then raise exception 'Forbidden';end if;
  if op='assign' and prev.answer is null and not prev.is_demo then
   if doctor is not null and not exists(select from public.clinician_accounts a join public.doctors d on d.id=a.doctor_id where d.id=doctor and d.status='active') then raise exception 'Inactive';end if;
   update public.medical_consultations set doctor_id=doctor,updated_at=clock_timestamp() where id=cid;
  elsif op='hide' then update public.medical_consultations set is_public=false,updated_at=clock_timestamp() where id=cid;
  elsif op='delete' then delete from public.medical_consultations where id=cid;
  else raise exception 'Invalid';end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(actor,'medical_consultations',cid::text,case when op='delete' then 'DELETE' else 'UPDATE' end,jsonb_build_object('doctor_id',prev.doctor_id),jsonb_build_object('operation',op,'doctor_id',case when op='assign' then doctor else prev.doctor_id end));
end $fn$;
revoke all on function public.link_clinician(uuid,uuid,uuid,uuid),public.consultation_write(uuid,integer,timestamptz,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.link_clinician(uuid,uuid,uuid,uuid),public.consultation_write(uuid,integer,timestamptz,text,uuid,jsonb) to service_role;

create or replace function public.clinician_members(p_actor uuid,p_email text)
returns table(account uuid,mail text,linked uuid) language plpgsql security definer set search_path='' as $fn$
begin
 if not exists(select from public.admin_users where user_id=p_actor and role='super_admin' and is_active) then raise exception 'Forbidden';end if;
 return query select u.id,u.email::text,c.doctor_id from auth.users u left join public.clinician_accounts c on c.user_id=u.id
 where c.user_id is not null or (lower(u.email)=lower(nullif(btrim(p_email),'')) and u.email_confirmed_at is not null and
 exists(select from auth.identities i where i.user_id=u.id and i.provider in ('google','kakao','custom:naver'))) order by u.email;
end $fn$;
revoke all on function public.clinician_members(uuid,text) from public,anon,authenticated;
grant execute on function public.clinician_members(uuid,text) to service_role;
create table if not exists public.community_feedback(
 id uuid primary key default gen_random_uuid(),
 category text not null check(category in ('praise','suggestion','complaint')),
 doctor_id uuid references public.doctors on delete set null,
 title text not null check(length(btrim(title)) between 1 and 120),
 content text not null check(length(btrim(content)) between 1 and 2000),
 name text not null,phone text not null,attachment text,
 status text not null default 'received' check(status in ('received','processing','done')),
 memo text not null default '',consent boolean not null default false,
 published boolean not null default false,public_title text not null default '',public_text text not null default '',
 is_demo boolean not null default false,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 check(not published or (category='praise' and (consent or is_demo) and length(btrim(public_title)) between 1 and 120 and length(btrim(public_text)) between 1 and 2000))
);
alter table public.community_feedback enable row level security;
revoke all on public.community_feedback from public,anon,authenticated,service_role;
grant select,insert on public.community_feedback to service_role;
create index if not exists feedback_recent on public.community_feedback(created_at desc,id);
create index if not exists feedback_doctor on public.community_feedback(doctor_id);
do $seed$
begin
 insert into admin_private.seed_060 values(3) on conflict do nothing;
 if found then
 insert into public.community_feedback(category,doctor_id,title,content,name,phone,status,published,public_title,public_text,is_demo,created_at)
 select 'praise',(select id from public.doctors where name=split_part(t,' ',1) and status='active' order by id limit 1),t,body,writer,'','done',true,t,body,true,now()-n*interval '1 second'
 from (values
(0, '김*준', '박용범 원장님', '수술 전부터 퇴원 후 관리까지 세심하게 설명해주셔서 불안했던 마음이 놓였습니다. 정말 감사하다는 마음을 전하고 싶습니다.'),
(1, '강*중', '김병주 원장님', '수술 전부터 퇴원 후 관리까지 세심하게 설명해주셔서 불안했던 마음이 놓였습니다. 정말 감사하다는 마음을 전하고 싶습니다.'),
(2, '윤*현', '장지란 원장님', '수술 전부터 퇴원 후 관리까지 세심하게 설명해주셔서 불안했던 마음이 놓였습니다. 정말 감사하다는 마음을 전하고 싶습니다.'),
(3, '이*성', '전진원 원장님', '수술 전부터 퇴원 후 관리까지 세심하게 설명해주셔서 불안했던 마음이 놓였습니다. 정말 감사하다는 마음을 전하고 싶습니다.')
 ) sample(n,writer,t,body);
 end if;
end $seed$;
create or replace function public.admin_feedback_write(p_actor uuid,p_id uuid,p_version timestamptz,p_delete boolean,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $fn$
declare old_row public.community_feedback; r public.community_feedback;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden';end if;
 select * into strict old_row from public.community_feedback where id=p_id and updated_at=p_version for update;
 if p_delete then delete from public.community_feedback where id=p_id;
 else
  r:=jsonb_populate_record(null::public.community_feedback,p_data);
  if r.doctor_id is not null and r.doctor_id is distinct from old_row.doctor_id and not exists(select from public.doctors where id=r.doctor_id and status='active') then raise exception 'Invalid doctor';end if;
  update public.community_feedback set doctor_id=r.doctor_id,status=r.status,memo=r.memo,published=r.published,public_title=r.public_title,public_text=r.public_text,updated_at=clock_timestamp() where id=p_id;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'community_feedback',p_id::text,case when p_delete then 'DELETE' else 'UPDATE' end,
 jsonb_build_object('status',old_row.status,'published',old_row.published,'doctor_id',old_row.doctor_id),
 case when not p_delete then jsonb_build_object('status',r.status,'published',r.published,'doctor_id',r.doctor_id) end);
end $fn$;
revoke all on function public.admin_feedback_write(uuid,uuid,timestamptz,boolean,jsonb) from public,anon,authenticated;
grant execute on function public.admin_feedback_write(uuid,uuid,timestamptz,boolean,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select (select count(*) from public.medical_consultations) consultations,(select count(*) from public.community_feedback) feedback,(select count(*) from public.hospital_directory where board='facility-types') facility_types;
