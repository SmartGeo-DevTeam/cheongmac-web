begin;
update admin_private.guard set revision=revision+1 where id=1;
lock table public.specialties in share row exclusive mode;
alter table public.specialties drop constraint specialties_href_check;
alter table public.specialties drop constraint specialties_href_key;
alter table public.specialties add constraint specialties_href_check check (href ~ '^/(about|vascular|general|academics|community|guide)(/[a-z0-9]+(-[a-z0-9]+)*){0,2}$');
create unique index specialties_sibling_href_unique on public.specialties(coalesce(parent_id,'00000000-0000-0000-0000-000000000000'::uuid),href);
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('about',null,'병원 소개','/about/introduction',false,false,false,1) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('about-introduction',(select id from public.specialties where code='about'),'청맥병원 소개','/about/introduction',true,true,true,1) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('about-doctors',(select id from public.specialties where code='about'),'의료진/진료과','/about/doctors',true,true,true,2) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('about-tour',(select id from public.specialties where code='about'),'병원 둘러보기','/about/tour',true,true,true,3) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('about-equipment',(select id from public.specialties where code='about'),'첨단의료장비','/about/equipment',true,true,true,4) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('academics',null,'교육·연구','/academics/collaboration',false,false,false,4) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('academics-collaboration',(select id from public.specialties where code='academics'),'학술교류','/academics/collaboration',true,true,true,1) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('academics-conferences',(select id from public.specialties where code='academics'),'학회활동','/academics/conferences',true,true,true,2) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('community',null,'소통공간','/community/cases',false,false,false,5) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('community-cases',(select id from public.specialties where code='community'),'치료사례','/community/cases',true,true,true,1) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('community-consultation',(select id from public.specialties where code='community'),'의학상담','/community/consultation',true,true,true,2) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('community-feedback',(select id from public.specialties where code='community'),'고객의 소리','/community/feedback',true,true,true,3) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('newsroom',null,'병원소식','/community/notice',false,false,false,6) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('newsroom-notice',(select id from public.specialties where code='newsroom'),'공지사항','/community/notice',true,true,true,1) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('newsroom-news',(select id from public.specialties where code='newsroom'),'청맥뉴스','/community/news',true,true,true,2) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('guide',null,'이용안내','/guide/reservation',false,false,false,7) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('guide-reservation',(select id from public.specialties where code='guide'),'진료예약','/guide/reservation',true,true,true,1) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('guide-hospitalized',(select id from public.specialties where code='guide'),'입퇴원안내','/guide/hospitalized',true,true,true,2) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('guide-partner',(select id from public.specialties where code='guide'),'의료협약병원','/guide/partner',true,true,true,3) on conflict(code) do nothing;
insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,navigation_order) values ('guide-veterans',(select id from public.specialties where code='guide'),'보훈위탁병원','/guide/veterans',true,true,true,4) on conflict(code) do nothing;
with ordered as (select id,row_number() over(order by case code when 'about' then 1 when 'vascular' then 2 when 'general' then 3 when 'academics' then 4 when 'community' then 5 when 'newsroom' then 6 when 'guide' then 7 else 100 end,navigation_order,id) as n from public.specialties where parent_id is null) update public.specialties s set navigation_order=o.n,updated_at=clock_timestamp() from ordered o where s.id=o.id and s.navigation_order<>o.n;
create or replace function admin_private.sync_menu_status(p_actor uuid) returns void language plpgsql security definer set search_path='' as $$
declare changed_count integer;
begin
 loop
  with before_rows as materialized (select s.* from public.specialties s where exists(select 1 from public.specialties c where c.parent_id=s.id) and s.is_active is distinct from exists(select 1 from public.specialties c where c.parent_id=s.id and c.is_active)),
  changed as (update public.specialties s set is_active=not b.is_active,is_published=not b.is_active,show_in_navigation=not b.is_active,show_on_home=case when b.is_active then false else b.show_on_home end,home_order=case when b.is_active then null else b.home_order end,updated_at=clock_timestamp() from before_rows b where s.id=b.id returning s.*)
  insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) select p_actor,'specialties',c.id::text,'UPDATE',to_jsonb(b),to_jsonb(c) from changed c join before_rows b on b.id=c.id where p_actor is not null;
  -- The update CTE runs even when no audit rows are inserted during migration.
  exit when not exists(select 1 from public.specialties s where exists(select 1 from public.specialties c where c.parent_id=s.id) and s.is_active is distinct from exists(select 1 from public.specialties c where c.parent_id=s.id and c.is_active));
 end loop;
end $$;
revoke all on function admin_private.sync_menu_status(uuid) from public,anon,authenticated,service_role;

select admin_private.sync_menu_status(null);
create or replace function public.admin_save_specialty(p_actor uuid,p_id uuid,p_version timestamptz,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare old_row public.specialties; new_row public.specialties; parent_row public.specialties; parent_key uuid; path text; active boolean; published boolean; home boolean; nav_order integer; home_position integer; asset_path text;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 lock table public.specialties in share row exclusive mode;
 if p_id is not null then select * into old_row from public.specialties where id=p_id and updated_at=p_version; if not found then raise exception 'Conflict'; end if; end if;
 path:=p_data->>'href'; parent_key:=(p_data->>'parent_id')::uuid; active:=(p_data->>'is_active')::boolean; published:=(p_data->>'is_published')::boolean; home:=(p_data->>'show_on_home')::boolean; nav_order:=1; home_position:=case when home then (p_data->>'home_order')::integer else null end;
 if path !~ '^/(about|vascular|general|academics|community|guide)(/[a-z0-9]+(-[a-z0-9]+)*){0,2}$' then raise exception 'Invalid input'; end if;
 if active is distinct from published then raise exception 'Invalid status'; end if;
 if p_id is not null and old_row.parent_id is null and (parent_key is not null or path<>old_row.href) then raise exception 'Root is fixed'; end if;
 if parent_key is null then
 if p_id is not null and old_row.parent_id is not null then raise exception 'Root is fixed'; end if;
 else
 select * into parent_row from public.specialties where id=parent_key;
 if not found or parent_key=p_id or parent_row.parent_id=p_id then raise exception 'Invalid parent'; end if;
 if parent_row.parent_id is not null and (exists(select 1 from public.specialties where id=parent_row.parent_id and parent_id is not null) or exists(select 1 from public.specialties where parent_id=p_id)) then raise exception 'Invalid depth'; end if;
 end if;
 if p_id is not null and parent_key is not distinct from old_row.parent_id then nav_order:=old_row.navigation_order; else select coalesce(max(navigation_order),0)+1 into nav_order from public.specialties where parent_id is not distinct from parent_key; end if;
 if nav_order>10000 then raise exception 'Invalid order'; end if;
 asset_path:=old_row.image_asset_path;
 home:=coalesce(old_row.show_on_home,false) and active; home_position:=case when home then old_row.home_order else null end;
 if asset_path is not null and asset_path !~ '^specialties/home/[0-9a-f-]{36}\.webp$' then raise exception 'Invalid image path'; end if;
 if home and (not active or not published or asset_path is null or home_position is null or home_position not between 1 and 10000) then raise exception 'Invalid home settings'; end if;
 if p_id is null then
 insert into public.specialties(code,parent_id,name,href,is_active,is_published,show_in_navigation,show_on_home,navigation_order,home_order,image_asset_path) values(replace(substr(path,2),'/','-')||'-'||gen_random_uuid()::text,parent_key,p_data->>'name',path,active,published,active,home,nav_order,home_position,asset_path) returning * into new_row;
 else
 update public.specialties set parent_id=parent_key,href=path,name=p_data->>'name',is_active=active,is_published=published,show_in_navigation=active,show_on_home=home,navigation_order=nav_order,home_order=home_position,image_asset_path=asset_path,updated_at=clock_timestamp() where id=p_id returning * into new_row;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,'specialties',new_row.id::text,case when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(old_row) end,to_jsonb(new_row));
 if p_id is not null and parent_key is distinct from old_row.parent_id then
  if (select count(*) from public.specialties where parent_id is not distinct from old_row.parent_id)>=2 then
   perform public.admin_reorder_specialties(p_actor,old_row.parent_id,(select jsonb_agg(jsonb_build_object('id',id,'version',updated_at) order by navigation_order) from public.specialties where parent_id is not distinct from old_row.parent_id));
  else
   with before_row as (select * from public.specialties where parent_id is not distinct from old_row.parent_id and navigation_order<>1), changed as (update public.specialties s set navigation_order=1,updated_at=clock_timestamp() from before_row b where s.id=b.id returning s.*) insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) select p_actor,'specialties',c.id::text,'UPDATE',to_jsonb(b),to_jsonb(c) from changed c join before_row b on b.id=c.id;
  end if;
 end if;
 perform admin_private.sync_menu_status(p_actor);
end $$;
revoke all on function public.admin_save_specialty(uuid,uuid,timestamptz,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_specialty(uuid,uuid,timestamptz,jsonb) to service_role;

commit;
