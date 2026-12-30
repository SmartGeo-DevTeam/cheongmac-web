begin;
create table if not exists public.academic_posts(
 id uuid primary key default gen_random_uuid(),
 section text not null check(section in ('collaboration','conferences')),
 title text not null check(length(btrim(title)) between 1 and 250),
 description text not null check(length(btrim(description)) between 1 and 5000),
 event_date date,
 organization text not null default '' check(length(organization)<=200),
 speaker text not null default '' check(length(speaker)<=200),
 award text not null default '' check(length(award)<=200),
 image_path text check(image_path ~ '^(academics/[0-9a-f-]{36}[.]webp|/collaboration/collaboration-temp-[1-4][.]png|/conferences/temp-1[.]png)$'),
 alt text not null default '' check(length(alt)<=250),
 is_hero boolean not null default false,
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 check(section<>'collaboration' or (event_date is not null and image_path is not null)),
 check(not is_hero or image_path is not null)
);
alter table public.academic_posts enable row level security;
revoke all on public.academic_posts from public,anon,authenticated,service_role;
grant select on public.academic_posts to service_role;
create unique index if not exists conference_hero_one on public.academic_posts(section) where section='conferences' and is_hero;
create index if not exists academic_posts_dates on public.academic_posts(section,event_date desc,created_at,id);
do $$ begin
 if to_regprocedure('public.admin_academic_post(uuid,uuid,timestamptz,text,text,jsonb)') is null then
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','🇯🇵 일본 요코하마 의료진 교류 방문','하지정맥류, 골반정맥류, 자궁근종 등 치료 술기 교류 Togo Norimatsu · Takaya Murayama','2026-07-20','청맥병원','','','/collaboration/collaboration-temp-1.png','일본 요코하마 의료진 학술 교류 현장','true');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','🇯🇵 일본 의료진 술기 교류 방문','하지정맥류 및 골반정맥류 치료 술기 교류 및 혈관질환 치료 방향성과 임상 경험 공유','2026-04-13','청맥병원','','','/collaboration/collaboration-temp-2.png','일본 의료진 술기 교류 현장','true');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','혈관질환 최신 치료 지견 공유 세미나','혈관질환의 진단과 치료 흐름을 주제로 의료진 간 임상 경험과 연구 사례를 공유했습니다.','2026-03-18','청맥병원','','','/collaboration/collaboration-temp-3.png','혈관질환 최신 치료 지견 공유 세미나','false');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','국내외 의료진 혈관중재술 연수','혈관중재술의 기본 원칙과 다양한 임상 사례를 중심으로 교육 프로그램을 진행했습니다.','2026-02-24','청맥병원','','','/collaboration/collaboration-temp-4.png','혈관중재술 연수 및 교육 현장','true');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','하지정맥류 치료 임상 사례 발표','다양한 하지정맥류 치료 사례를 바탕으로 진단 과정과 시술 후 관리 방법을 논의했습니다.','2025-12-11','청맥병원','','','/collaboration/collaboration-temp-1.png','하지정맥류 치료 임상 사례 발표 현장','false');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','골반정맥질환 공동 연구 교류','골반정맥질환 관련 최신 연구 주제와 진단 및 치료 접근법에 대한 의견을 나눴습니다.','2025-10-16','청맥병원','','','/collaboration/collaboration-temp-2.png','골반정맥질환 공동 연구 교류 현장','true');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','영상의학과 혈관 초음파 교육','혈관 초음파 검사와 영상 판독에 관한 실무 중심의 교육 및 질의응답을 진행했습니다.','2025-08-21','청맥병원','','','/collaboration/collaboration-temp-3.png','혈관 초음파 교육 현장','false');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','혈관질환 다학제 학술 간담회','혈관외과와 영상의학과 의료진이 협진 사례와 환자 중심의 치료 방향을 공유했습니다.','2025-06-12','청맥병원','','','/collaboration/collaboration-temp-4.png','혈관질환 다학제 학술 간담회 현장','false');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','해외 의료진 임상 경험 교류 프로그램','해외 의료진과 함께 혈관질환 시술 경험 및 치료 노하우를 공유하는 자리를 마련했습니다.','2025-04-09','청맥병원','','','/collaboration/collaboration-temp-1.png','해외 의료진 임상 경험 교류 프로그램 현장','true');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('collaboration','정맥질환 임상 연구 결과 발표회','정맥질환의 진료 사례와 연구 성과를 살펴보고 향후 학술 활동 방향을 논의했습니다.','2025-02-14','청맥병원','','','/collaboration/collaboration-temp-2.png','정맥질환 임상 연구 결과 발표회 현장','false');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('conferences','대한혈관외과학회 제86차 추계학술대회','장골-대퇴부 협착·폐쇄성 정맥병변에서 총대퇴정맥까지 연장한 정맥 스텐트 삽입술의 유효성 및 개통성 (Efficacy and Patency of Venous Stenting into the Common Femoral Vein for Iliofemoral Steno-occlusive Venous Lesions)','2026-09-11','','변승재 원장 발표','우수구연상 수상','/conferences/temp-1.png','대한혈관외과학회 학술대회 발표 사진','false');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('conferences','대한혈관외과학회 제86차 추계학술대회','장골-대퇴부 협착·폐쇄성 정맥병변에서 총대퇴정맥까지 연장한 정맥 스텐트 삽입술의 유효성 및 개통성 (Efficacy and Patency of Venous Stenting into the Common Femoral Vein for Iliofemoral Steno-occlusive Venous Lesions)','2026-09-11','','변승재 원장 발표','',null,'','false');
insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero) values ('conferences','[대한투석혈관학회 제45차 학술대회] 변승재 원장 발표','Rescue with hybrid method of Arm edema d/t central stent malposition',null,'','','우수구연상 수상','/conferences/temp-1.png','[대한투석혈관학회 제45차 학술대회] 변승재 원장 발표','true');
 end if;
end $$;
create or replace function public.admin_academic_post(p_actor uuid,p_id uuid,p_version timestamptz,p_section text,p_operation text,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare prev public.academic_posts; r public.academic_posts; prior public.academic_posts;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 if p_operation is null or p_operation not in ('save','hero','delete') or (p_id is null)<>(p_version is null) or (p_id is null and p_operation<>'save') then raise exception 'Invalid' using errcode='22023';end if;
 if p_id is not null then
  select * into prev from public.academic_posts where id=p_id and section=p_section and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 if p_operation='delete' then
  delete from public.academic_posts where id=p_id;
 else
  if p_operation='hero' then
   r:=prev; r.is_hero:=(p_data->>'is_hero')::boolean;
  else
   r:=jsonb_populate_record(null::public.academic_posts,p_data);
   if r.event_date is null and (p_id is null or prev.event_date is not null) then raise exception 'Missing date' using errcode='22023';end if;
  end if;
  if p_section='conferences' and r.is_hero then
   select * into prior from public.academic_posts where section=p_section and is_hero and id is distinct from p_id for update;
   if found then
    update public.academic_posts set is_hero=false,updated_at=clock_timestamp() where id=prior.id;
    insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
     values(p_actor,'academic_posts',prior.id::text,'UPDATE',jsonb_build_object('is_hero',true),jsonb_build_object('is_hero',false));
   end if;
  end if;
  if p_id is null then
   insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero)
   values(p_section,r.title,r.description,r.event_date,r.organization,r.speaker,r.award,r.image_path,r.alt,r.is_hero) returning * into r;
  else
   update public.academic_posts set title=r.title,description=r.description,event_date=r.event_date,organization=r.organization,speaker=r.speaker,award=r.award,image_path=r.image_path,alt=r.alt,is_hero=r.is_hero,updated_at=clock_timestamp() where id=p_id returning * into r;
  end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'academic_posts',coalesce(p_id,r.id)::text,case when p_operation='delete' then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(prev) end,case when p_operation<>'delete' then to_jsonb(r) end);
end $$;
revoke all on function public.admin_academic_post(uuid,uuid,timestamptz,text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_academic_post(uuid,uuid,timestamptz,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select section,count(*) as total,count(*) filter(where is_hero) as heroes,count(*) filter(where event_date is not null) as listed from public.academic_posts group by section order by section;
