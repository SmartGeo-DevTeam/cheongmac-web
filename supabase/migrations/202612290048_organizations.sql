begin;
alter table public.home_small_banners add column if not exists link_label text not null default '바로가기' check(length(btrim(link_label)) between 1 and 40);
alter table public.home_small_banners alter column image_path drop not null;
alter table public.home_small_banners drop constraint if exists home_small_banners_link_url_check;
alter table public.home_small_banners add constraint home_small_banners_link_url_check check(length(link_url)<=500 and link_url ~ '^(/([^/]|$)|https?://[^/])' and link_url !~ '[[:space:][:cntrl:]]' and position(chr(92) in link_url)=0);
create table if not exists public.common_organizations (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('press','support','medical')),
 name text not null check(length(btrim(name)) between 1 and 120),
 logo_path text check(logo_path ~ '^(community/(organizations|news)/[a-f0-9-]{36}[.]webp|/(news|partner/logo|assets/images)/[a-z0-9-]+[.]png)$'),
 photo_path text check(photo_path ~ '^(community/organizations/[a-f0-9-]{36}[.]webp|/partner/thumbnail/[a-z0-9-]+[.]png)$'),
 description text not null default '' check(length(description)<=1000),
 phone text not null default '' check(length(phone)<=60),
 tags text[] not null default '{}' check(cardinality(tags)<=30),
 website text check(length(website)<=2000 and website ~ '^https?://[^[:space:]]+$'),
 created_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 unique(kind,name)
);
alter table public.common_organizations enable row level security;
revoke all on public.common_organizations from public,anon,authenticated,service_role;
grant select on public.common_organizations to service_role;
do $$ begin
 if not exists(select from pg_attribute where attrelid='public.community_news_content'::regclass and attname='outlet_id' and not attisdropped) then
  alter table public.community_news_content add column outlet_id uuid references public.common_organizations(id) on delete restrict;
  insert into public.common_organizations(kind,name,logo_path)
  select 'press',btrim(source),coalesce((array_agg(logo_path order by updated_at desc) filter(where logo_path is not null))[1],
    case btrim(source) when '헬스조선' then '/news/health-chosun.png' when 'KNN' then '/news/knn.png' when '경남의사' then '/news/docdocdoc.png' when 'MDTODAY' then '/news/mdtoday.png' end)
  from public.community_news_content where btrim(source)<>'' group by btrim(source);
  update public.community_news_content n set outlet_id=o.id from public.common_organizations o where o.kind='press' and o.name=btrim(n.source);
  insert into public.common_organizations(kind,name,logo_path,photo_path,phone,tags) values
  ('medical','부산대학교병원','/partner/logo/pnuh.png','/partner/thumbnail/pnuh.png','051-240-7000','{진료협력,의료전달체계}'),
  ('medical','동아대학교병원','/partner/logo/damc.png','/partner/thumbnail/damc.png','051-240-7000','{진료협력,의료전달체계}'),
  ('medical','인제대학교부산백병원','/partner/logo/paik.png','/partner/thumbnail/paik.png','051-240-7000','{진료협력,의료전달체계}'),
  ('support','경남정보대학교','/partner/logo/kit.png','/partner/thumbnail/kit.png','051-324-5555','{산학협력,의료 인재 양성}'),
  ('support','(사)남북하나개발원','/partner/logo/onekgebal.png','/partner/thumbnail/onekgebal.png','02-676-2848','{제휴/지원}'),
  ('support','국가보훈부','/partner/logo/mpva.png',null,'','{}'),
  ('medical','대구청맥의원','/partner/logo/cm-daegu.png',null,'','{}'),
  ('medical','울산청맥외과의원','/partner/logo/cm-ulsan.png',null,'','{}'),
  ('support','사랑의열매','/assets/images/home-partner-7.png',null,'','{}');
 end if;
end $$;
create index if not exists community_news_outlet_idx on public.community_news_content(outlet_id);
create or replace function public.admin_organization(p_actor uuid,p_id uuid,p_version timestamptz,p_delete boolean,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $fn$
declare prev public.common_organizations; r public.common_organizations;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501';end if;
 if (p_id is null)<>(p_version is null) or (p_delete and p_id is null) then raise exception 'Invalid';end if;
 if p_id is not null then
  select * into prev from public.common_organizations where id=p_id and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
 end if;
 if p_delete then delete from public.common_organizations where id=p_id;
 else
  r:=jsonb_populate_record(null::public.common_organizations,p_data);
  if p_id is null then
   insert into public.common_organizations(kind,name,logo_path,photo_path,description,phone,tags,website)
   values(r.kind,r.name,r.logo_path,r.photo_path,r.description,r.phone,r.tags,r.website) returning * into r;
  else
   if (prev.kind='press')<>(r.kind='press') then raise exception 'Invalid kind';end if;
   update public.common_organizations set kind=r.kind,name=r.name,logo_path=r.logo_path,photo_path=r.photo_path,
    description=r.description,phone=r.phone,tags=r.tags,website=r.website,updated_at=clock_timestamp() where id=p_id returning * into r;
  end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'common_organizations',coalesce(p_id,r.id)::text,case when p_delete then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(prev) end,case when not p_delete then to_jsonb(r) end);
end $fn$;
revoke all on function public.admin_organization(uuid,uuid,timestamptz,boolean,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_organization(uuid,uuid,timestamptz,boolean,jsonb) to service_role;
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
  r:=jsonb_populate_record(null::public.home_small_banners,p_data);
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
 if r.outlet_id is not null and not exists(select from public.common_organizations where id=r.outlet_id and kind='press') then raise exception 'Invalid outlet' using errcode='23503';end if;
 r.show_home:=(r.category='notice'); r.home_order:=1; r.home_title:=''; r.home_summary:='';
 r.source:=''; r.logo_path:=null;
 if p_id is null then
 insert into public.community_news_content(outlet_id,category,title,excerpt,body,published_date,image_path,source,article_url,is_pinned,is_published,show_home,home_order,home_title,home_summary,image_alt,logo_path) values(r.outlet_id,r.category,r.title,r.excerpt,r.body,r.published_date,r.image_path,r.source,r.article_url,r.is_pinned,r.is_published,r.show_home,r.home_order,r.home_title,r.home_summary,r.image_alt,r.logo_path) returning * into r;
 else
 update public.community_news_content set outlet_id=r.outlet_id,show_home=r.show_home,home_order=r.home_order,home_title=r.home_title,home_summary=r.home_summary,image_alt=r.image_alt,logo_path=r.logo_path,demo_key=case when coalesce((p_data->>'clear_demo')::boolean,false) then null else old_row.demo_key end,category=r.category,title=r.title,excerpt=r.excerpt,body=r.body,published_date=r.published_date,image_path=r.image_path,source=r.source,article_url=r.article_url,is_pinned=r.is_pinned,is_published=r.is_published,updated_at=clock_timestamp() where id=p_id returning * into r;
 end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'community_news_content',coalesce(p_id,r.id)::text,case when p_delete then 'DELETE' when p_id is null then 'INSERT' else 'UPDATE' end,case when p_id is not null then to_jsonb(old_row)-'body' end,case when not p_delete then to_jsonb(r)-'body' end);
end $fn$;
revoke all on function public.admin_save_community_news(uuid,integer,timestamptz,boolean,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_community_news(uuid,integer,timestamptz,boolean,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select (select count(*) from public.common_organizations where kind='press') outlets,
 (select count(*) from public.common_organizations where kind<>'press') partners,
 (select count(*) from public.community_news_content where outlet_id is not null) linked_news,
 (select count(*) from public.community_news_content where category='notice' and is_published) home_notices;
