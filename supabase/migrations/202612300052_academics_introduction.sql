begin;
alter table public.academic_posts add column if not exists hero_order integer,
 add column if not exists speaker_id uuid references public.doctors(id) on delete restrict;
drop index if exists public.conference_hero_one;
do $$ begin
 if not exists(select from pg_constraint where conrelid='public.academic_posts'::regclass and conname='academic_hero_rank') then
  with ranked as (select id,row_number() over(partition by section order by event_date desc nulls last,created_at,id) n from public.academic_posts where is_hero)
  update public.academic_posts a set hero_order=r.n from ranked r where a.id=r.id;
  alter table public.academic_posts add constraint academic_hero_rank unique(section,hero_order) deferrable initially deferred,
   add constraint academic_hero_state check(is_hero=(hero_order is not null) and hero_order>0);
  with names as (select name,min(id::text)::uuid id from public.doctors where status='active' group by name having count(*)=1)
  update public.academic_posts a set speaker_id=d.id,speaker=d.name,
   title=case when a.speaker='' then substring(a.title from 2 for strpos(a.title,'] ')-2) else a.title end
   from names d where a.section='conferences' and (btrim(a.speaker) in (d.name,d.name||' 원장',d.name||' 원장 발표')
    or (a.speaker='' and left(a.title,1)='[' and strpos(a.title,'] ')>2 and split_part(a.title,'] ',2)=d.name||' 원장 발표' and split_part(a.title,'] ',3)=''));
 end if;
end $$;
create or replace function public.admin_academic_post(p_actor uuid,p_id uuid,p_version timestamptz,p_section text,p_operation text,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare prev public.academic_posts; r public.academic_posts; prior public.academic_posts;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 if p_operation is null or p_operation not in ('save','up','down','delete') or (p_id is null)<>(p_version is null) or (p_id is null and p_operation<>'save') then raise exception 'Invalid' using errcode='22023';end if;
 if p_id is not null then
  select * into prev from public.academic_posts where id=p_id and section=p_section and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 if p_operation in ('up','down') then
  select * into prior from public.academic_posts where section=p_section and is_hero and
   (case when p_operation='up' then hero_order<prev.hero_order else hero_order>prev.hero_order end)
   order by abs(hero_order-prev.hero_order) limit 1 for update;
  if not found or prior.id is distinct from (p_data->>'neighbor')::uuid or prior.updated_at is distinct from (p_data->>'neighbor_version')::timestamptz then
   raise exception 'Conflict' using errcode='40001';
  end if;
  update public.academic_posts set hero_order=prev.hero_order,updated_at=clock_timestamp() where id=prior.id returning * into r;
  insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
   values(p_actor,'academic_posts',r.id::text,'UPDATE',to_jsonb(prior),to_jsonb(r));
  update public.academic_posts set hero_order=prior.hero_order,updated_at=clock_timestamp() where id=p_id returning * into r;
 elsif p_operation='delete' then
  delete from public.academic_posts where id=p_id;
 else
  r:=jsonb_populate_record(null::public.academic_posts,p_data);
  if r.event_date is null and (p_id is null or prev.event_date is not null) then raise exception 'Missing date' using errcode='22023';end if;
  r.hero_order:=null;
  if r.is_hero then
   select coalesce(prev.hero_order,max(hero_order)+1,1) into r.hero_order from public.academic_posts where section=p_section;
  end if;
  r.speaker:='';
  if p_section='collaboration' then r.speaker_id:=null;
  elsif r.speaker_id is not null then
   select name into r.speaker from public.doctors where id=r.speaker_id and (status='active' or id=prev.speaker_id);
   if not found then raise exception 'Invalid doctor' using errcode='23503';end if;
  elsif prev.speaker_id is null and (p_data->>'keep_speaker')::boolean then r.speaker:=coalesce(prev.speaker,'');
  end if;
  if p_id is null then
   insert into public.academic_posts(section,title,description,event_date,organization,speaker,award,image_path,alt,is_hero,hero_order,speaker_id)
   values(p_section,r.title,r.description,r.event_date,r.organization,r.speaker,r.award,r.image_path,r.alt,r.is_hero,r.hero_order,r.speaker_id) returning * into r;
  else
   update public.academic_posts set hero_order=r.hero_order,speaker_id=r.speaker_id,title=r.title,description=r.description,event_date=r.event_date,organization=r.organization,speaker=r.speaker,award=r.award,image_path=r.image_path,alt=r.alt,is_hero=r.is_hero,updated_at=clock_timestamp() where id=p_id returning * into r;
  end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'academic_posts',coalesce(p_id,r.id)::text,case when p_operation='delete' then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(prev) end,case when p_operation<>'delete' then to_jsonb(r) end);
end $$;
revoke all on function public.admin_academic_post(uuid,uuid,timestamptz,text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_academic_post(uuid,uuid,timestamptz,text,text,jsonb) to service_role;
create table if not exists public.introduction_entries(
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('era','year','group','activity','recent','message')),
 parent_id uuid references public.introduction_entries(id) on delete restrict,
 anchor text unique, period text, title text not null check(length(btrim(title)) between 1 and 250),
 description text check(length(description)<=30000),event_date date,
 image_path text check(image_path ~ '^(introduction/[a-f0-9-]{36}[.]webp|/introduction/(history|social)/[a-zA-Z0-9_-]+[.]png)$'),
 desktop_path text check(desktop_path ~ '^(introduction/[a-f0-9-]{36}[.]webp|/introduction/history/[a-zA-Z0-9_-]+[.]png)$'),
 sort_order integer not null check(sort_order between 1 and 99999),
 created_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 check((kind in ('year','activity'))=(parent_id is not null)),
 check((kind='recent')=(event_date is not null)),
 check((kind='era')=(desktop_path is not null)),
 check(kind<>'era' or length(btrim(coalesce(period,''))) between 1 and 60),
 check(kind<>'year' or title ~ '^[1-9][0-9]{3}$'),
 check(kind not in ('era','year','group','message') or length(btrim(coalesce(description,'')))>0),
 check(kind='year' or (kind in ('era','recent','activity','message'))=(image_path is not null))
);
create unique index if not exists introduction_year on public.introduction_entries(title) where kind='year';
create unique index if not exists introduction_message on public.introduction_entries(kind) where kind='message';
alter table public.introduction_entries enable row level security;
revoke all on public.introduction_entries from public,anon,authenticated,service_role;
grant select on public.introduction_entries to service_role;
do $$ begin
 if to_regprocedure('public.admin_introduction(uuid,uuid,timestamptz,text,jsonb)') is null then
 insert into public.introduction_entries(id,kind,title,sort_order,parent_id,period,anchor,description,event_date,image_path,desktop_path)
 select * from jsonb_to_recordset($seed$[{"id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "kind": "era", "title": "뿌리를 깊이 내리다", "sort_order": 1, "period": "2018 ~ 2026", "anchor": "about-history-2018-2026", "description": "더 깊은 땅에 뿌리를 내리고, 오직 혈관 한 길을 파고들었습니다. \n그 한 우물의 깊이가 지금의 청맥을 만들었습니다.", "image_path": "/introduction/history/from-2018-m.png", "desktop_path": "/introduction/history/from-2018-pc.png"}, {"id": "b4d99ced-b4ef-5067-90fb-dca377036ff7", "kind": "year", "title": "2026", "sort_order": 1, "image_path": "/introduction/history/2026.png", "parent_id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "description": "하지정맥류 수술 50,000례 달성\n하지 동맥 수술 500례 달성\n청맥병원 개원 16주년\n부산도시철도 서면역 부기역명 ‘청맥병원’ 유치\n제7회 혈관이야기 세미나 - 투석혈관과 혈관질환\n대한혈관외과학회 춘계학술대회 - 발표 2건\n대한정맥학회 춘계학술대회 - 발표 2건\n대한혈관외과학회 혈액투석길 연구회 발표\nAVEC 심포지엄 - 발표 1건\n부산외과학회 춘계학술대회 - 발표 1건\n아시아정맥 포럼 학술대회 - 발표 1건\n대한투석혈관학회 학술대회 - 발표 1건\n대한혈관외과학회 추계학술대회 - 발표 1건\n대한정맥학회 학술 연구비 지원 선정\n대한혈관외과학회 혈액투석길 연구회 ‘우수 구연상’ 수상\n대한투석혈관학회 학술대회 ‘우수 구연상’ 수상\nMBC 메디컬다큐+365 출연\n대한혈관외과학회 공로상 3관왕 수상 언론 조명\n태국 라마티보디병원 교류 방문\n일본 의료진 혈관치료 술기 교류 방문\n전북대학교병원 혈관외과 교수 교류 방문\n정맥질환 전문 의학 서적『정맥 및 림프장애 매뉴얼북』공동 번역 참여\n부산진구 1만 그릇 삼계탕 나눔 행사"}, {"id": "c196ea0a-d455-5ec5-9f0d-7b8478854c1f", "kind": "year", "title": "2025", "sort_order": 2, "image_path": "/introduction/history/2025.png", "parent_id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "description": "청맥병원 개원 15주년\n청맥병원 진료 환자 5만명 돌파\n투석혈관 수술 1,000례 달성\n골반정맥류 색전술 1,000례 달성\n정계정맥류 색전술 200례 달성\n대한혈관외과학회 ‘공로상’ 수상\n탄자니아 HD Access 국제 컨퍼런스 - AVF 수술 시연\n제6회 투석혈관 및 혈관질환 세미나 개최\n메드트로닉 학술대회 - 말초혈관 시술 연수\n대한정맥학회 춘계학술대회 - 발표 2건\n대한외과학회 춘계학술대회 - 외과술기연구회 발표\n대한혈관외과학회 영남지회 춘계학술대회 - 좌장 참여\n대한혈관외과학회 혈액투석 연구회 발표\nAVEC 심포지엄 - 발표 1건\nKNN 메디컬 24시 닥터스 출연\nKNN 100세 시대 건강하이소 출연\n양산부산대 교류 방문 및 클라리베인 워크숍\n두바이 혈관외과 전문의 교류 방문\n고신대학교복음병원 연수 방문\n창원한마음병원 연수 방문\n탄자니아 무힘빌리 국립병원 의료봉사\n청년성장프로젝트 [청춘맥락] 후원\n부산진구 1만 그릇 삼계탕 나눔 행사\n부산진구 1만 세대 사랑의 김장 나눔"}, {"id": "8260248b-fb54-5988-9f1f-94b151bf4225", "kind": "year", "title": "2024", "sort_order": 3, "image_path": "/introduction/history/2024.png", "parent_id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "description": "하지정맥류 수술 44,444례 달성\n대한정맥학회 학술지 [청맥 특허 L.A.S.T 치료] 논문 채택\n청맥병원 개원 14주년\n보훈병원 공식 지정병원 선정\n부산대학교병원 협력 병원 체결\n2024 부산국제의료관광컨벤션\n베트남·한국 혈관 질환 국제 심포지엄 개최\n제4회 투석혈관 및 혈관질환 세미나 개최\n대한정맥학회 춘계학술대회 - 발표 2건\n대한혈관외과학회 춘계학술대회 - 발표 2건\nAVEC 심포지엄 - 발표 1건\n대한정맥학회 추계학술대회 - 발표 2건, 좌장 참여\n대한혈관외과학회 추계학술대회 - 발표 1건, 좌장 참여\nMBC 메디컬다큐+365 출연\nKNN 100세 시대 건강하이소 출연\n계명대학교 교류 방문\n참하지외과 교류 방문\n송정 구덕포 ‘반려해변’ 해양 환경 정화활동 캠페인\n부산진구 1만 그릇 삼계탕 나눔 행사\n부산진구 1만 세대 사랑의 김장 나눔"}, {"id": "e617ac98-6e29-54fa-8c29-707af9d1532d", "kind": "year", "title": "2023", "sort_order": 4, "image_path": "/introduction/history/2023.png", "parent_id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "description": "혈관외과 의학박사 변승재 원장 초빙\n동맥혈관 진료 개시\n대한민국 하지정맥류 플레보그리프 치료 도입 및 교육센터 지정\n청맥병원 개원 13주년\n2023 부산국제의료관광컨벤션\n대한정맥학회 춘계학술대회 - 발표 2건\n대한혈관외과학회 춘계학술대회 - 발표 2건\n한일 조인트 혈관외과학회 - 포스터 1건\nMBC 메디컬다큐+365 출연\n양산부산대학교병원 혈관외과 교수 교류 방문\n전북대학교병원 혈관외과 교수 교류 방문\n충남대학교병원 흉부외과 교수 교류 방문\n태국 혈관병원 ANUWAT 전문의 교류 방문\n스페인 혈관병원 ELLER 전문의 교류 방문\n송정 구덕포 ‘반려해변’ 입양 및 해양 환경 정화활동 캠페인"}, {"id": "c19ac500-5704-5c2d-8428-90a0a55a9f3d", "kind": "year", "title": "2022", "sort_order": 5, "image_path": "/introduction/history/2022.png", "parent_id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "description": "하지정맥류 수술 40,000례 달성\n하지정맥류 새 치료법 특허 1건 ‘BLAST’\n클라우드형 전자의무기록 도입\nUIP 세계정맥학회(튀르키예) 연합학술대회 2건 발표\nASVS 아시아혈관외과학회(대만) 발표\n대한정맥학회 학술대회 - ‘라이브 수술’\n대한정맥학회 학술대회 ‘우수상’ 수상 (새로운 만성정맥부전증 등급의 임상)\n2022 위클리피플 인물 지식인 선정\n하이클래스 아너소사이어티 가입\n전 직원 참여 부산진구 사회취약계층 1천만원 기부"}, {"id": "f009ca6d-cc54-577d-b1eb-0e60384e2382", "kind": "year", "title": "2021", "sort_order": 6, "image_path": "/introduction/history/2021.png", "parent_id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "description": "하지정맥류 수술용 의료기구 상표등록 2건\n클라리베인 부산 교육센터 선정\n대한혈관외과학회 학술대회 ‘우수상’ 수상 (L.A.S.T 열화학적 복재정맥폐쇄술)\n대한정맥학회 학술대회 ‘우수상’ 수상 (베나실 수술 후 부작용 사례)\nSBS 황금장바구니 방송 출연\n부산진구 1만 그릇 삼계탕 나눔 행사\n부산진구 1만 세대 사랑의 김장 나눔\n부산아너소사이어티 연탄 봉사 활동 지원"}, {"id": "73ad8d00-9516-5086-ae1c-eb9f8cfb9d76", "kind": "year", "title": "2020", "sort_order": 7, "image_path": "/introduction/history/2020.png", "parent_id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "description": "하지정맥류 수술 30,000례 달성\n청맥외과 대구점 개원\n하지정맥류 수술 기구 특허 1건 ‘BEST’\n하지정맥류 새 치료법 특허 1건 ‘L.A.S.T’\n고주파 폐쇄술 부산·경남 최우수 센터 선정\nASVS 아시아혈관외과학회(한국) 발표-‘은상’ 수상 (L.A.S.T 열화학적 복재정맥폐쇄술)\nKNN 공개클리닉 웰 출연\n부산진구 1만 세대 사랑의 김장 키트 나눔"}, {"id": "1d4a531a-0e4f-5541-9ccc-a1e5fafa2325", "kind": "year", "title": "2019", "sort_order": 8, "image_path": "/introduction/history/2019.png", "parent_id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "description": "혈관 진단 초음파 장치 General Electric LOGIQ P9 Pro 도입\n부산의료관광 해외특별전 참가(베트남)\nASVS 아시아혈관외과학회(인도네시아) - 라이브수술\n대한혈관외과학회 연수 강좌 - ‘라이브수술’ 2건\n대한정맥학회 연수 강좌 - ‘라이브수술’\nKNN 건강365 출연\nMBC 메디컬다큐365 출연\n해외 환자 나눔 의료 실천 및 의사 연수(몽골)\n저소득층 환자 수술 재능기부"}, {"id": "495d59b6-d716-5f07-8a25-dd592d4c1569", "kind": "year", "title": "2018", "sort_order": 9, "image_path": "/introduction/history/2018.png", "parent_id": "aef81ace-8f42-50a0-afa0-a92b58e94607", "description": "청맥병원 승격 확장 4월 이전(서면역 2번 출구)\n하지정맥류 수술 20,000례 달성\n첨단 의료 장비 도입: 혈관 전용 128채널 CT: 혈관조영기 CANON사 Angiography 시스템: 최고사양 전신 초음파 장비 PHILIPS사 EPIQ 7G\nUIP 세계정맥학회(호주) 발표\nASVS 아시아혈관외과학회(중국) 발표\nKNN 메디컬24시 닥터스 출연\n부산시 동물사랑천사기업 명패 수상 (동물사료 기부)\n부산시 박람회 맘편한 부산 혈관 검진 봉사"}, {"id": "d00c04f8-31b3-50f8-ad2a-41ee6fea64b6", "kind": "era", "title": "한 그루의 나무를 심다", "sort_order": 2, "period": "2010 ~ 2017", "anchor": "about-history-2010-2017", "description": "혈관질환이 낯설던 시절 남들이 주목하지 않던 길을 택했습니다. \n부산 덕천동의 작은 진료실, 청맥의 첫 나무는 그렇게 심어졌습니다.", "image_path": "/introduction/history/from-2010-m.png", "desktop_path": "/introduction/history/from-2010-pc.png"}, {"id": "523f991a-7a9d-5461-ae9b-ea0f07415e32", "kind": "year", "title": "2017", "sort_order": 1, "image_path": "/introduction/history/2017.png", "parent_id": "d00c04f8-31b3-50f8-ad2a-41ee6fea64b6", "description": "보건복지부 정식등록 외국인 환자유치기관\n카자흐스탄 의료기술 전파 및 현지 의료기술 교육\n우즈베키스탄 의사 연수\n4세대 1940nm 다이오드 레이저 신규 도입\nASVS 아시아혈관외과학회(말레이시아) 발표"}, {"id": "70a7372b-fa93-5e16-b886-5e82a13c2898", "kind": "year", "title": "2016", "sort_order": 2, "image_path": "/introduction/history/2016.png", "parent_id": "d00c04f8-31b3-50f8-ad2a-41ee6fea64b6", "description": "하지정맥류 혈관 내 소작술(레이저 및 고주파 치료) 번역\nUIP 세계정맥학회(이탈리아) 발표\n건강보험관리공단 교육 발표\n복지시설 아동 대상 직업직장 체험 멘토링"}, {"id": "af404fc6-f123-54ac-a595-ddef8c422e09", "kind": "year", "title": "2015", "sort_order": 3, "image_path": "/introduction/history/2015.png", "parent_id": "d00c04f8-31b3-50f8-ad2a-41ee6fea64b6", "description": "보건복지부장관 나눔 표창장 수상\n청맥외과 전문의 3인 진료 시스템 구축\n독일 최신기술 레이저 도입"}, {"id": "c0c158a5-4011-5c12-ba60-74b43950d5f7", "kind": "year", "title": "2014", "sort_order": 4, "image_path": "/introduction/history/2014.png", "parent_id": "d00c04f8-31b3-50f8-ad2a-41ee6fea64b6", "description": "하지정맥류 수술 10,000례 달성\nKISES+2014 외과박람회 발표\n제1차 대한외과엑스포 참석 및 발표"}, {"id": "9010d74d-7850-55fe-b0a5-bd42efc0fc7d", "kind": "year", "title": "2013", "sort_order": 5, "image_path": "/introduction/history/2013.png", "parent_id": "d00c04f8-31b3-50f8-ad2a-41ee6fea64b6", "description": "혈관 고주파 치료기 VNUS 도입\n‘하지정맥류 진단·치료 그것이 알고 싶다’ 번역\n대만 국립대 AVIF 발표 (Asia Venous Insufficiency Forum: 아시아 정맥질환 포럼)\n일본 사토병원 연수\n아너소사이어티 최연소 회원, 기부천사"}, {"id": "0e76eee8-ab6f-5fb6-972e-e5fb7dbb3c6a", "kind": "year", "title": "2012", "sort_order": 6, "image_path": "/introduction/history/2012.png", "parent_id": "d00c04f8-31b3-50f8-ad2a-41ee6fea64b6", "description": "청맥외과 전문의 2인 진료 시스템 구축\n청맥외과 울산점 개원\nLOGIQ P6 PRO 초음파 도입\n싱가폴 국립의과대학 교수님, 국립의료원 수술 참관"}, {"id": "bf137d53-d15e-59e3-a21a-6ad1b2593d30", "kind": "year", "title": "2011", "sort_order": 7, "image_path": "/introduction/history/2011.png", "parent_id": "d00c04f8-31b3-50f8-ad2a-41ee6fea64b6", "description": "청맥외과 확장 이전\n3세대 1470mm 레이저 도입\n녹산 이주민 외국인 노동자 무료 진료소 개원"}, {"id": "d641535f-aedf-5dae-bfbd-3a1ef043b671", "kind": "year", "title": "2010", "sort_order": 8, "image_path": "/introduction/history/2010.png", "parent_id": "d00c04f8-31b3-50f8-ad2a-41ee6fea64b6", "description": "청맥의원 개원(덕천동)\nMETYUM CRYOFLEX 냉동치료기 도입\n의료취약계층 수술비 지원"}, {"id": "6b46abbd-962a-57fb-9686-ecf4b6b6eb7f", "kind": "group", "title": "의료봉사", "sort_order": 1, "description": "의료 사각지대를 찾아가는 무료 진료"}, {"id": "cfe7227e-1579-56d9-905f-3d2f645c8a0b", "kind": "activity", "title": "탄자니아 의료봉사", "sort_order": 1, "parent_id": "6b46abbd-962a-57fb-9686-ecf4b6b6eb7f", "image_path": "/introduction/social/volunteer-1.png"}, {"id": "7ebfdfc7-2e85-560c-ae55-f1ed5d9570b9", "kind": "activity", "title": "카자흐스탄 의료봉사", "sort_order": 2, "parent_id": "6b46abbd-962a-57fb-9686-ecf4b6b6eb7f", "image_path": "/introduction/social/volunteer-2.png"}, {"id": "72ec6556-06eb-5f15-bd78-c23d7fc194cc", "kind": "activity", "title": "녹산 이주민 무료진료사업", "sort_order": 3, "parent_id": "6b46abbd-962a-57fb-9686-ecf4b6b6eb7f", "image_path": "/introduction/social/volunteer-3.png"}, {"id": "5dc4841e-1ae4-5441-8f69-67ca83eca7a7", "kind": "activity", "title": "박람회 무료 검진 및 상담 제공", "sort_order": 4, "parent_id": "6b46abbd-962a-57fb-9686-ecf4b6b6eb7f", "image_path": "/introduction/social/volunteer-4.png"}, {"id": "7e365b52-536b-5837-8afa-00dd34e746fc", "kind": "group", "title": "후원 사업", "sort_order": 2, "description": "취약계층 의료비 지원 및 장학금 기부"}, {"id": "18cc6094-95f5-52b5-b7d7-45c159bdb1c3", "kind": "activity", "title": "지역 취약계층 정기 후원", "sort_order": 1, "parent_id": "7e365b52-536b-5837-8afa-00dd34e746fc", "image_path": "/introduction/social/sponsorship-1.png"}, {"id": "58ab5805-127c-5ca0-aff6-91580abb5468", "kind": "activity", "title": "전직원 참여 부산진구 사회취약계층 1천만원 기부", "sort_order": 2, "parent_id": "7e365b52-536b-5837-8afa-00dd34e746fc", "image_path": "/introduction/social/sponsorship-2.png"}, {"id": "fc9217ca-9dfd-56ff-aa76-a5cc92c09b9c", "kind": "activity", "title": "지역청년 성장지원 프로그램 ‘청춘맥락’ 후원", "sort_order": 3, "parent_id": "7e365b52-536b-5837-8afa-00dd34e746fc", "image_path": "/introduction/social/sponsorship-3.png"}, {"id": "82ae2c53-44ca-53f3-a671-a876d0d9574e", "kind": "activity", "title": "사랑의열매 기부", "sort_order": 4, "parent_id": "7e365b52-536b-5837-8afa-00dd34e746fc", "image_path": "/introduction/social/sponsorship-4.png"}, {"id": "9c70c3d4-6ee6-56ed-94ab-95b09f0745b8", "kind": "activity", "title": "부산시 동물사랑천사기업 명패 수상", "sort_order": 5, "parent_id": "7e365b52-536b-5837-8afa-00dd34e746fc", "image_path": "/introduction/social/sponsorship-5.png"}, {"id": "0abd9b05-bd33-5705-953d-819761123bf6", "kind": "group", "title": "지역상생", "sort_order": 3, "description": "지역민과 함께하는 건강 강좌 및 문화 행사 지원 활동"}, {"id": "bceae285-11df-5403-ac36-e874d2b59472", "kind": "activity", "title": "반려해변 입양 및 해양환경 정화활동 캠페인", "sort_order": 1, "parent_id": "0abd9b05-bd33-5705-953d-819761123bf6", "image_path": "/introduction/social/community-1.png"}, {"id": "ba277bc9-49f1-5d75-b6fa-0bded40f8403", "kind": "activity", "title": "연탄봉사활동", "sort_order": 2, "parent_id": "0abd9b05-bd33-5705-953d-819761123bf6", "image_path": "/introduction/social/community-2.png"}, {"id": "c16d6019-5729-5138-8337-f6e8af392db4", "kind": "activity", "title": "아동 복지시설 직업체험 멘토링", "sort_order": 3, "parent_id": "0abd9b05-bd33-5705-953d-819761123bf6", "image_path": "/introduction/social/community-3.png"}, {"id": "72fb322f-49dd-5870-9585-36b407d0fcd8", "kind": "activity", "title": "부산 아너소사이어티 보육원 봉사", "sort_order": 4, "parent_id": "0abd9b05-bd33-5705-953d-819761123bf6", "image_path": "/introduction/social/community-4.png"}, {"id": "8b9a242b-af67-59ce-82d8-c10c775cb49e", "kind": "recent", "title": "부산진구 김장나눔 후원", "sort_order": 1, "image_path": "/introduction/social/temp.png", "event_date": "2026-07-16"}, {"id": "2ba7bba0-8fbb-5ed1-aee5-6f4f3dcc22ed", "kind": "recent", "title": "부산진구 김장나눔 후원", "sort_order": 2, "image_path": "/introduction/social/temp.png", "event_date": "2026-07-16"}, {"id": "75b65c3d-ce3f-558f-93d2-100c9daeb6d9", "kind": "recent", "title": "부산진구 김장나눔 후원", "sort_order": 3, "image_path": "/introduction/social/temp.png", "event_date": "2026-07-16"}, {"id": "5633a8df-8a83-5fce-97da-ed139ce1e45b", "kind": "recent", "title": "부산진구 김장나눔 후원", "sort_order": 4, "image_path": "/introduction/social/temp.png", "event_date": "2026-07-16"}, {"id": "f7b15890-9bf6-5856-828c-1f6873a93efb", "kind": "recent", "title": "부산진구 김장나눔 후원", "sort_order": 5, "image_path": "/introduction/social/temp.png", "event_date": "2026-07-16"}, {"id": "c49562f4-2c23-5d22-85a3-c98500f7828e", "kind": "recent", "title": "부산진구 김장나눔 후원", "sort_order": 6, "image_path": "/introduction/social/temp.png", "event_date": "2026-07-16"}, {"id": "e3897ff2-0e6a-58db-87f6-9f9d8e08b2df", "kind": "recent", "title": "부산진구 김장나눔 후원", "sort_order": 7, "image_path": "/introduction/social/temp.png", "event_date": "2026-07-16"}, {"id": "c41a0142-118d-5551-9e6c-70d551552af0", "kind": "message", "title": "마음을 나누는 일, 나눔으로 잇는 건강한 지역사회", "sort_order": 1, "image_path": "/introduction/social/hands.png", "description": "우리의 작은 실천이 모여\n따뜻한 세상을\n연결한다고 믿습니다."}]$seed$::jsonb)
 as t(id uuid,kind text,title text,sort_order integer,parent_id uuid,period text,anchor text,description text,event_date date,image_path text,desktop_path text);
 end if;
end $$;
create or replace function public.admin_introduction(p_actor uuid,p_id uuid,p_version timestamptz,p_operation text,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare prev public.introduction_entries;r public.introduction_entries;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 r:=jsonb_populate_record(null::public.introduction_entries,p_data);
 if p_operation is null or p_operation not in ('save','delete') or (p_id is null)<>(p_version is null) or (p_id is null and p_operation='delete') then raise exception 'Invalid' using errcode='22023';end if;
 if p_id is not null then
  select * into prev from public.introduction_entries where id=p_id and kind=r.kind and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 if p_operation='delete' then
  delete from public.introduction_entries where id=p_id;
 else
  if r.parent_id is not null and not exists(select from public.introduction_entries where id=r.parent_id and kind=case r.kind when 'year' then 'era' when 'activity' then 'group' end) then raise exception 'Invalid parent' using errcode='23503';end if;
  if p_id is null then
   insert into public.introduction_entries(kind,title,sort_order,parent_id,period,description,event_date,image_path,desktop_path)
   values(r.kind,r.title,r.sort_order,r.parent_id,r.period,r.description,r.event_date,r.image_path,r.desktop_path) returning * into r;
  else
   update public.introduction_entries set title=r.title,sort_order=r.sort_order,parent_id=r.parent_id,period=r.period,description=r.description,event_date=r.event_date,image_path=r.image_path,desktop_path=r.desktop_path,updated_at=clock_timestamp() where id=p_id returning * into r;
  end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'introduction_entries',coalesce(p_id,r.id)::text,case when p_operation='delete' then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(prev) end,case when p_operation<>'delete' then to_jsonb(r) end);
end $$;
revoke all on function public.admin_introduction(uuid,uuid,timestamptz,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_introduction(uuid,uuid,timestamptz,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select kind,count(*) from public.introduction_entries group by kind order by kind;
