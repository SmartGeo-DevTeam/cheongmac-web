begin;
create table if not exists public.hospital_directory(
 id text primary key default gen_random_uuid()::text,
 board text not null check(board in ('hospital-info','floors','facilities')),
 parent_id text references public.hospital_directory(id) on delete restrict,
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 assets text[] not null default '{}',
 sort_order integer not null,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 check((board='facilities')=(parent_id is not null)),
 check((board='hospital-info')=(id='main')),
 unique(board,sort_order) deferrable initially deferred
);
create unique index if not exists hospital_floor_code on public.hospital_directory(upper(payload->>'floor')) where board='floors';
alter table public.hospital_directory enable row level security;
revoke all on public.hospital_directory from public,anon,authenticated,service_role;
grant select on public.hospital_directory to service_role;
lock table public.hospital_directory in share row exclusive mode;
insert into public.hospital_directory(board,id,parent_id,payload,sort_order)
select board,id,parent_id,payload,sort_order from jsonb_to_recordset($seed$[{"board": "hospital-info", "id": "main", "parent_id": null, "payload": {"name": "청맥병원", "english": "CHEONGMAC HOSPITAL", "director": "박용범", "registration": "606-91-60274", "phone": "051-804-1119", "fax": "051-337-1101", "address": "부산 부산진구 중앙대로 716-1", "extra": "지하1층 ~ 지상6층 (부전동)", "weekday": "09:00 - 18:00", "lunch": "12:30 - 13:30", "saturday": "09:00 - 13:00", "closed": "일요일 및 공휴일 휴진", "lat": "35.156721", "lng": "129.0593656", "opened": "2010년 4월 5일 개원", "departments": "3개 전문 진료과 / 6인 전문의 구성\n외과 (혈관외과 분과전문의), 영상의학과, 마취통증의학과", "specialty": "혈관질환 전문\n(정맥질환, 동맥질환, 투석혈관, 당뇨발, 기타)", "scale": "지하 1층 ~ 지상 6층\n(지하주차장 주차가능대수 N대)", "youtube": "/", "instagram": "/", "naver-blog": "/", "naver-talktalk": "/", "navermap": "https://map.naver.com/p/directions/-/3AGZJe,2z8W3o,%EC%B2%AD%EB%A7%A5%EB%B3%91%EC%9B%90,13350806,PLACE_POI/-/car?c=14.00,0,0,0,dh", "kakaomap": "https://map.kakao.com/link/to/청맥병원,35.156721,129.0593656", "tmap": "https://apis.openapi.sk.com/tmap/app/routes?appKey=JNHjcWGVSQ9Iqwa4K54lYaU2EsjT2P8H2pHBcaS5&name=청맥병원&lon=129.0593656&lat=35.156721", "googlemap": "https://www.google.com/maps/dir//%EB%B6%80%EC%82%B0%EA%B4%91%EC%97%AD%EC%8B%9C+%EB%B6%80%EC%82%B0%EC%A7%84%EA%B5%AC+%EC%A4%91%EC%95%99%EB%8C%80%EB%A1%9C+716-1+%EC%B2%AD%EB%A7%A5%EB%B3%91%EC%9B%90/data=!4m16!1m7!3m6!1s0x35689548450cded7:0x82e362f3200ba929!2z7LKt66el67OR7JuQ!8m2!3d35.1566928!4d129.0593822!16s%2Fg%2F1vd3snsk!4m7!1m0!1m5!1m1!1s0x35689548450cded7:0x82e362f3200ba929!2m2!1d129.0593822!2d35.1566928?entry=ttu&g_ep=EgoyMDI2MDMyNC4wIKXMDSoASAFQAw%3D%3D"}, "sort_order": 1}, {"board": "floors", "id": "6f", "parent_id": null, "payload": {"floor": "6F", "title": "청맥홀", "descriptions": ["청맥홀 / 영양실"], "label": "6층"}, "sort_order": 1}, {"board": "floors", "id": "5f", "parent_id": null, "payload": {"floor": "5F", "title": "검사실·영상의학과", "descriptions": ["영상의학과 / CT 촬영실 / 초음파검사실", "동맥경화검사실 / 심전도검사실", "고압산소치료실 / 회복실"], "label": "5층"}, "sort_order": 2}, {"board": "floors", "id": "4f", "parent_id": null, "payload": {"floor": "4F", "title": "입원병동 (4병동)", "descriptions": ["입원실 (401~408호) / VIP실 / 휴게실 / 샤워실", "간호사실 / 검진상담실"], "label": "4층"}, "sort_order": 3}, {"board": "floors", "id": "3f", "parent_id": null, "payload": {"floor": "3F", "title": "입원병동 (3병동)", "descriptions": ["입원실 (301~306호) / 휴게실 / 샤워실", "간호사실 / 약국 (조제실)"], "label": "3층"}, "sort_order": 4}, {"board": "floors", "id": "2f", "parent_id": null, "payload": {"floor": "2F", "title": "외래진료실 / 수술실", "descriptions": ["진료실 / 처치실 / 간호사실", "수술실 / 회복실"], "label": "2층"}, "sort_order": 5}, {"board": "floors", "id": "1f", "parent_id": null, "payload": {"floor": "1F", "title": "원무과 / 외래진료실", "descriptions": ["원무과 (접수/수납·입퇴원 수속)", "진료실 / 주사실 / 수술상담실"], "label": "1층"}, "sort_order": 6}, {"board": "floors", "id": "b1", "parent_id": null, "payload": {"floor": "B1", "title": "주차장", "descriptions": ["지하주차장"], "label": "지하1층"}, "sort_order": 7}, {"board": "facilities", "id": "1", "parent_id": "b1", "payload": {"category": "convenience", "name": "지하주차장", "thumbnail": "/tour/facilities-1.png", "searchKeywords": ["주차장", "주차", "발렛파킹"], "detail": {"title": "주차장", "images": ["/tour/facilities-1.png"], "description": "병원을 이용하시는 분들의 편의를 위해 무료 발렛파킹 서비스를 제공하고 있습니다.", "info": [{"label": "운영시간", "values": ["평일 08:30 ~ 18:30 (18:20까지 출차)", "토요일 08:30 ~ 13:30 (13:20까지 출차)"]}, {"label": "비고", "values": ["제한높이 2.1m"]}]}}, "sort_order": 1}, {"board": "facilities", "id": "2", "parent_id": "1f", "payload": {"category": "outpatient", "name": "원무과 (접수/수납)", "thumbnail": "/tour/facilities-2.png", "searchKeywords": ["원무과", "접수", "수납"], "detail": {"title": "원무과 (접수/수납)", "images": ["/tour/facilities-2.png"]}}, "sort_order": 2}, {"board": "facilities", "id": "3", "parent_id": "1f", "payload": {"category": "outpatient", "name": "진료 대기실", "thumbnail": "/tour/facilities-3.png", "searchKeywords": ["대기실", "진료대기"], "detail": {"title": "진료 대기실", "images": ["/tour/facilities-3.png"]}}, "sort_order": 3}, {"board": "facilities", "id": "4", "parent_id": "1f", "payload": {"category": "outpatient", "name": "진료실", "thumbnail": "/tour/facilities-4.png", "searchKeywords": ["진료실", "외래진료"], "detail": {"title": "진료실", "images": ["/tour/facilities-4.png"]}}, "sort_order": 4}, {"board": "facilities", "id": "5", "parent_id": "2f", "payload": {"category": "outpatient", "name": "진료실", "thumbnail": "/tour/facilities-5.png", "searchKeywords": ["진료실", "외래진료"], "detail": {"title": "진료실", "images": ["/tour/facilities-5.png"]}}, "sort_order": 5}, {"board": "facilities", "id": "6", "parent_id": "2f", "payload": {"category": "outpatient", "name": "하이브리드 수술실", "thumbnail": "/tour/facilities-6.png", "searchKeywords": ["하이브리드", "수술실", "수술"], "detail": {"title": "하이브리드 수술실", "images": ["/tour/facilities-6.png"]}}, "sort_order": 6}, {"board": "facilities", "id": "7", "parent_id": "2f", "payload": {"category": "outpatient", "name": "수술실", "thumbnail": "/tour/facilities-7.png", "searchKeywords": ["수술", "수술실"], "detail": {"title": "수술실", "images": ["/tour/facilities-7.png"]}}, "sort_order": 7}, {"board": "facilities", "id": "8", "parent_id": "2f", "payload": {"category": "examination", "name": "고압산소치료실", "thumbnail": "/tour/facilities-8.png", "searchKeywords": ["고압산소", "산소치료", "치료실"], "detail": {"title": "고압산소치료실", "images": ["/tour/facilities-8.png"]}}, "sort_order": 8}, {"board": "facilities", "id": "9", "parent_id": "3f", "payload": {"category": "hospitalized", "name": "입원실", "thumbnail": "/tour/facilities-9.png", "searchKeywords": ["입원실", "입원병동", "병실"], "detail": {"title": "입원실", "images": ["/tour/facilities-9.png"]}}, "sort_order": 9}, {"board": "facilities", "id": "10", "parent_id": "4f", "payload": {"category": "hospitalized", "name": "입원실 (1인실)", "thumbnail": "/tour/facilities-10.png", "searchKeywords": ["입원실", "1인실", "병실"], "detail": {"title": "입원실 (1인실)", "images": ["/tour/facilities-10.png"]}}, "sort_order": 10}, {"board": "facilities", "id": "11", "parent_id": "5f", "payload": {"category": "examination", "name": "고압산소치료실", "thumbnail": "/tour/facilities-11.png", "searchKeywords": ["고압산소", "산소치료", "치료실"], "detail": {"title": "고압산소치료실", "images": ["/tour/facilities-11.png"]}}, "sort_order": 11}, {"board": "facilities", "id": "12", "parent_id": "5f", "payload": {"category": "examination", "name": "영상의학과", "thumbnail": "/tour/facilities-12.png", "searchKeywords": ["영상의학과", "영상검사", "CT"], "detail": {"title": "영상의학과", "images": ["/tour/facilities-12.png"]}}, "sort_order": 12}, {"board": "facilities", "id": "13", "parent_id": "5f", "payload": {"category": "examination", "name": "영상의학과", "thumbnail": "/tour/facilities-13.png", "searchKeywords": ["영상의학과", "영상검사"], "detail": {"title": "영상의학과", "images": ["/tour/facilities-13.png"]}}, "sort_order": 13}, {"board": "facilities", "id": "14", "parent_id": "5f", "payload": {"category": "examination", "name": "초음파검사실", "thumbnail": "/tour/facilities-14.png", "searchKeywords": ["초음파", "초음파검사", "검사실"], "detail": {"title": "초음파검사실", "images": ["/tour/facilities-14.png"]}}, "sort_order": 14}]$seed$)
 as t(board text,id text,parent_id text,payload jsonb,sort_order int)
where not exists(select from public.hospital_directory where id='main');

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
notify pgrst,'reload schema';
commit;
select board,count(*) from public.hospital_directory group by board;
