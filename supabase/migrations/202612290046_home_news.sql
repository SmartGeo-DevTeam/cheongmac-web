begin;
create table if not exists public.home_popup_settings(id integer primary key check(id=1),enabled boolean not null default false);
alter table public.home_popup_settings enable row level security;
revoke all on public.home_popup_settings from public,anon,authenticated,service_role;
grant select on public.home_popup_settings to service_role;
create or replace function public.admin_popup_group(actor uuid,active boolean) returns void language plpgsql security definer set search_path='' as $f$
declare prior boolean;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select 1 from public.admin_users where user_id=actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden';end if;
 select enabled into strict prior from public.home_popup_settings where id=1 for update;
 update public.home_popup_settings set enabled=active where id=1;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(actor,'home_popup_settings','1','UPDATE',jsonb_build_object('enabled',prior),jsonb_build_object('enabled',active));
end $f$;
revoke all on function public.admin_popup_group(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.admin_popup_group(uuid,boolean) to service_role;
alter table public.community_news_content drop constraint if exists community_news_content_body_check;
alter table public.community_news_content add constraint community_news_content_body_check check(octet_length(body)<=430080),
 add column if not exists show_home boolean not null default false,
 add column if not exists home_order integer not null default 1 check(home_order between 1 and 10000),
 add column if not exists home_title text not null default '' check(length(home_title)<=200),
 add column if not exists home_summary text not null default '' check(length(home_summary)<=1000),
 add column if not exists image_alt text not null default '' check(length(image_alt)<=200),
 add column if not exists logo_path text check(logo_path ~ '^community/news/[a-f0-9-]{36}[.]webp$'),
 add column if not exists demo_key text;
do $seed$
begin
 insert into public.home_popup_settings(id) values(1) on conflict do nothing;
 if not found then return;end if;
 if not exists(select from public.home_cover_popups where is_active) then
 with chosen as (select id,row_number() over(order by created_at,id) n from public.home_cover_popups order by created_at,id limit 3)
 update public.home_cover_popups p set is_active=true,sort_order=c.n,updated_at=clock_timestamp() from chosen c where p.id=c.id;
 end if;
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 2027년 서면 메디컬센터 확장 이전 안내','더 나은 의료 환경과 진료 서비스를 위해 청맥병원이 새로운 공간으로 확장 이전을 준비합니다.','더 나은 의료 환경과 진료 서비스를 위해 청맥병원이 새로운 공간으로 확장 이전을 준비합니다.','2026-10-28','','1',False,true,True,1);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 제헌절 휴진 안내','제헌절 진료 일정을 안내드립니다. 내원 전 진료시간을 확인해 주세요.','제헌절 진료 일정을 안내드립니다. 내원 전 진료시간을 확인해 주세요.','2026-10-28','','2',False,true,True,2);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 청맥병원 개원 16주년','청맥병원이 개원 16주년을 맞았습니다. 보내주신 신뢰에 더 좋은 진료로 보답하겠습니다.','청맥병원이 개원 16주년을 맞았습니다. 보내주신 신뢰에 더 좋은 진료로 보답하겠습니다.','2026-10-28','','3',False,true,True,3);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 2026년 새해 인사','새해에도 건강과 행복이 가득하시길 바랍니다. 청맥병원이 늘 함께하겠습니다.','새해에도 건강과 행복이 가득하시길 바랍니다. 청맥병원이 늘 함께하겠습니다.','2026-10-28','','4',False,true,True,4);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 원데이 수술 안내','검사부터 수술, 회복과 퇴원까지 환자분의 일상을 고려한 진료 시스템을 안내합니다.','검사부터 수술, 회복과 퇴원까지 환자분의 일상을 고려한 진료 시스템을 안내합니다.','2026-10-28','','5',False,true,True,5);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 투석혈관 치료 전문 보훈위탁병원 지정','청맥병원이 투석혈관 치료 전문 보훈위탁병원으로 지정되었습니다.','청맥병원이 투석혈관 치료 전문 보훈위탁병원으로 지정되었습니다.','2026-10-28','','6',False,true,True,6);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 당일접수 진료 안내','오전·오후 진료 접수 시간을 확인하시고 편안한 내원을 준비해 주세요.','오전·오후 진료 접수 시간을 확인하시고 편안한 내원을 준비해 주세요.','2026-10-28','','7',False,true,False,7);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('press','[예시] 부산 서면역, 17년 만에 역명 부기 계획···''청맥병원'' 이름 달린다','청맥병원이 첨단 정맥외과학회 정수를 담은 세계적인 지침서의 국내 번역과 집필에 참여했습니다.','청맥병원이 첨단 정맥외과학회 정수를 담은 세계적인 지침서의 국내 번역과 집필에 참여했습니다.','2026-10-28','KNN','13',False,true,False,8);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('press','[예시] 국내 첫 ''정맥·림프장애 매뉴얼북'' 발간','청맥병원이 정맥·림프장애 분야의 세계적인 지침서 번역 및 집필에 참여하며 전문성을 넓혔습니다.','청맥병원이 정맥·림프장애 분야의 세계적인 지침서 번역 및 집필에 참여하며 전문성을 넓혔습니다.','2026-10-28','경남의사','14',False,true,False,9);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 정맥질환 지침서 공동 번역 집필 참여','청맥병원 의료진이 정맥 및 림프장애 분야의 전문 지침서 공동 번역과 집필에 참여했습니다.','청맥병원이 현대 정맥외과학의 정수를 담은 세계적인 지침서, ‘정맥 및 림프장애 매뉴얼북’의 국내 정식 한국어판 공동 번역 집필 위원으로 참여하는 뜻 깊은 성과를 이루었습니다.

이번 교과서는 대한혈관외과학회와 대한정맥학회가 손을 잡고 정식 출간한 것으로, 우리나라 정맥 질환 치료의 명확하고 통일된 표준 기준이 생겼다는 점에서 더욱 뜻깊고 의미가 깊습니다.

의학적 전문성과 임상 경험이 철저히 검증된 의료진만 참여할 수 있는 이번 프로젝트에 청맥병원 의료진이 대한민국의 혈관 진료 교수님들과 어깨를 나란히 할 수 있었다는 것은 그동안 쌓아온 학술적 공헌 덕분입니다.

청맥병원은 대한정맥학회 학회에 총 30회 참석, 29회 발표라는 성과를 거두었으며 평가위원 및 좌장으로서 학회를 이끄는 역할을 수행해 왔습니다.

그 공로를 인정받아 이번 번역에 참여하게 되었으며, 하지정맥류를 치료함에 있어서 가장 중요하고 중심이 되는 핵심 챕터인 ‘하지정맥류에 대한 수술적 치료’의 집필을 전담하였습니다.

청맥병원은 이번 번역 집필을 계기로 단순히 교과서에 따르는 치료를 넘어, 치료의 기준이 되는 교과서를 만드는 병원으로서의 자부심을 가지게 되었습니다.

앞으로도 환자 한 분 한 분에게 글로벌 스탠더드에 맞춘 안전하고 신뢰할 수 있는 교과서적 치료를 제공하는 것은 물론, 대한민국 정맥외과학의 발전과 올바른 의료 환경 조성에 지속적으로 기여하겠습니다.

감사합니다.','2026-10-28','헬스조선','8',False,true,False,10);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 변승재 원장, 3관왕 달성!','변승재 원장이 연구·학술·치료성과 분야에서 의미 있는 성과를 거두며 전문성을 다시 한 번 인정받았습니다.','변승재 원장이 연구·학술·치료성과 분야에서 의미 있는 성과를 거두며 전문성을 다시 한 번 인정받았습니다.','2026-10-28','','9',False,true,False,11);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 하지정맥류 수술 5만례 달성','청맥병원이 하지정맥류 수술 누적 5만례를 달성했습니다. 축적된 경험을 바탕으로 안전한 진료를 이어갑니다.','청맥병원이 하지정맥류 수술 누적 5만례를 달성했습니다. 축적된 경험을 바탕으로 안전한 진료를 이어갑니다.','2026-10-28','','10',False,true,False,12);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 일본 의료진 혈관치료 술기 교류 방문','일본 의료진이 청맥병원을 방문해 혈관치료 술기와 임상 경험을 함께 나누는 시간을 가졌습니다.','일본 의료진이 청맥병원을 방문해 혈관치료 술기와 임상 경험을 함께 나누는 시간을 가졌습니다.','2026-10-28','','11',False,true,False,13);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('inside','[예시] 박용범 원장, 대한혈관외과학회 공로상 수상','박용범 원장이 혈관외과 분야의 발전과 학술 활동에 기여한 공로를 인정받아 공로상을 수상했습니다.','박용범 원장이 혈관외과 분야의 발전과 학술 활동에 기여한 공로를 인정받아 공로상을 수상했습니다.','2026-10-28','','12',False,true,False,14);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('press','[예시] [의학칼럼] 보험 환경 변화 속 하지정맥류 부거술이 다시 언급되는 이유','보장 환경 변화와 의료 현장의 흐름 속에서 하지정맥류 치료 방법의 선택 기준을 살펴봅니다.','보장 환경 변화와 의료 현장의 흐름 속에서 하지정맥류 치료 방법의 선택 기준을 살펴봅니다.','2026-10-28','헬스조선','15',False,true,False,15);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('press','[예시] [의학칼럼] ''허리 디스크인 줄 알고 찾았는데''···다리 절단 부르는 질환','일상적인 다리 통증처럼 보여도 주의해야 할 혈관질환의 신호와 조기 진단의 중요성을 전합니다.','일상적인 다리 통증처럼 보여도 주의해야 할 혈관질환의 신호와 조기 진단의 중요성을 전합니다.','2026-10-28','헬스조선','16',False,true,False,16);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('press','[예시] 청맥병원, 하지정맥류 누적 5만례 달성','청맥병원은 이번 누적 5만례를 계기로 전문 진료 경험과 치료 성과를 더욱 체계적으로 이어갈 계획입니다.','청맥병원은 이번 누적 5만례를 계기로 전문 진료 경험과 치료 성과를 더욱 체계적으로 이어갈 계획입니다.','2026-10-28','MDTODAY','17',False,true,False,17);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 네이버 예약 OPEN','청맥병원을 찾아주시는 환자 및 보호자 여러분께 한층 더 편리한 의료 서비스를 제공해 드리고자 네이버 예약 서비스를 정식 오픈하였습니다.

이제 별도의 전화 문의나 번잡한 절차 없이','청맥병원을 찾아주시는 환자 및 보호자 여러분께 한층 더 편리한 의료 서비스를 제공해 드리고자 네이버 예약 서비스를 정식 오픈하였습니다.

이제 별도의 전화 문의나 번잡한 절차 없이, 언제 어디서나 모바일과 PC를 통해 간편하게 진료 및 상담 예약을 진행하실 수 있습니다. 네이버 검색창에 ‘청맥병원’을 검색하신 후, ‘예약’ 버튼을 눌러 원하시는 진료 과목과 일정을 선택해 주시기 바랍니다.

청맥병원은 앞으로도 환자분들의 이용 편의를 최우선으로 생각하며, 보다 쾌적하고 신뢰받는 진료 환경을 조성하기 위해 최선을 다하겠습니다. 많은 이용 부탁드립니다.

네이버예약 서비스 오픈일 2027년 1월 1일','2026-10-28','','demo-notice-01',True,true,True,18);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 서면 메디컬센터 확장 이전 안내','대한민국 혈관특별시,
그 중심에는 청맥병원이 있습니다.

혈관질환 진료와 치료를 넘어 대한민국 혈관 의료의 발전과 올바른 의료문화 형성에
책임을 다하는 청맥병원이 2027년 확장이','대한민국 혈관특별시,
그 중심에는 청맥병원이 있습니다.

혈관질환 진료와 치료를 넘어 대한민국 혈관 의료의 발전과 올바른 의료문화 형성에
책임을 다하는 청맥병원이 2027년 확장이전 오픈합니다.

부산 최대 규모 혈관 중점 메디컬 센터로서,
20인 전문의의 분과별 협진 시스템으로
규모와 전문성을 대폭 강화하여 더 쾌적한 공간에서 깊이 있는 진료로 보답하겠습니다.

확장이전 오픈일 2027년 1월 1일

위치 부산진구 서전로 4 (서면역 6번 출구 100m 이내)

진료과목 혈관외과, 심장혈관흉부외과, 순환기내과, 신장내과, 외과, 비뇨의학과, 산부인과, 가정의학과, 영상의학과, 마취통증의학과','2026-10-28','','demo-notice-02',True,true,True,19);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 일반 공지사항 예시 1','일반 공지사항 예시 1','일반 공지사항 예시 1','2026-10-26','','demo-notice-03',False,true,False,20);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 휴진 공지사항 예시 1','휴진 공지사항 예시 1','휴진 공지사항 예시 1','2026-10-25','','demo-notice-04',False,true,False,21);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 일반 공지사항 예시 2','일반 공지사항 예시 2','일반 공지사항 예시 2','2026-10-24','','demo-notice-05',False,true,False,22);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 일반 공지사항 예시 3','일반 공지사항 예시 3','일반 공지사항 예시 3','2026-10-23','','demo-notice-06',False,true,False,23);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 휴진 공지사항 예시 2','휴진 공지사항 예시 2','휴진 공지사항 예시 2','2026-10-22','','demo-notice-07',False,true,False,24);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 일반 공지사항 예시 4','일반 공지사항 예시 4','일반 공지사항 예시 4','2026-10-21','','demo-notice-08',False,true,False,25);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 일반 공지사항 예시 5','일반 공지사항 예시 5','일반 공지사항 예시 5','2026-10-20','','demo-notice-09',False,true,False,26);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 일반 공지사항 예시 6','일반 공지사항 예시 6','일반 공지사항 예시 6','2026-10-19','','demo-notice-10',False,true,False,27);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 휴진 공지사항 예시 3','휴진 공지사항 예시 3','휴진 공지사항 예시 3','2026-10-18','','demo-notice-11',False,true,False,28);
insert into public.community_news_content(category,title,excerpt,body,published_date,source,demo_key,is_pinned,is_published,show_home,home_order) values('notice','[예시] 일반 공지사항 예시 7','일반 공지사항 예시 7','일반 공지사항 예시 7','2026-10-17','','demo-notice-12',False,true,False,29);
end $seed$;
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
 insert into public.community_news_content(category,title,excerpt,body,published_date,image_path,source,article_url,is_pinned,is_published,show_home,home_order,home_title,home_summary,image_alt,logo_path) values(r.category,r.title,r.excerpt,r.body,r.published_date,r.image_path,r.source,r.article_url,r.is_pinned,r.is_published,r.show_home,r.home_order,r.home_title,r.home_summary,r.image_alt,r.logo_path) returning * into r;
 else
 update public.community_news_content set show_home=r.show_home,home_order=r.home_order,home_title=r.home_title,home_summary=r.home_summary,image_alt=r.image_alt,logo_path=r.logo_path,demo_key=case when coalesce((p_data->>'clear_demo')::boolean,false) then null else old_row.demo_key end,category=r.category,title=r.title,excerpt=r.excerpt,body=r.body,published_date=r.published_date,image_path=r.image_path,source=r.source,article_url=r.article_url,is_pinned=r.is_pinned,is_published=r.is_published,updated_at=clock_timestamp() where id=p_id returning * into r;
 end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'community_news_content',coalesce(p_id,r.id)::text,case when p_delete then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(old_row)-'body' end,case when not p_delete then to_jsonb(r)-'body' end);
end $fn$;
revoke all on function public.admin_save_community_news(uuid,integer,timestamptz,boolean,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_community_news(uuid,integer,timestamptz,boolean,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select (select enabled from public.home_popup_settings) popup_enabled,(select count(*) from public.home_cover_popups where is_active) popup_members,count(*) filter(where category='notice') demo_notices,count(*) filter(where category<>'notice') demo_news from public.community_news_content where demo_key is not null;
