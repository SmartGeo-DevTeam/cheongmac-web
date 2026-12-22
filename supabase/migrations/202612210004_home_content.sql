begin;
create table public.home_cover_popups (
 id text primary key default gen_random_uuid()::text,
 title text not null check (length(btrim(title)) between 1 and 120),
 lines text[] not null check (cardinality(lines) between 1 and 8 and array_position(lines,null) is null),
 background_color text not null check (background_color ~ '^#[0-9A-Fa-f]{6}$'),
 icon text not null check (length(icon) between 1 and 32),
 desktop_order integer not null check (desktop_order > 0),
 mobile_order integer not null check (mobile_order > 0),
 link_url text not null default '/' check (link_url ~ '^/[^/]*' and left(link_url,2) <> '//' and position(chr(92) in link_url)=0 and link_url !~ '[[:cntrl:]]'),
 is_active boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.home_hero_slides (
 id text primary key default gen_random_uuid()::text,
 title text not null check (length(btrim(title)) between 1 and 120),
 title_highlight text not null check (length(btrim(title_highlight)) between 1 and 120),
 description_lines text[] not null check (cardinality(description_lines) between 1 and 8 and array_position(description_lines,null) is null),
 desktop_asset_path text not null check (desktop_asset_path ~ '^home/slides/desktop/[A-Za-z0-9][A-Za-z0-9._-]*$'),
 mobile_asset_path text not null check (mobile_asset_path ~ '^home/slides/mobile/[A-Za-z0-9][A-Za-z0-9._-]*$'),
 action_type text not null check (action_type in ('macgpt','link')),
 action_label text not null check (length(btrim(action_label)) between 1 and 120),
 link_url text check (link_url ~ '^/[^/]*' and left(link_url,2) <> '//' and position(chr(92) in link_url)=0 and link_url !~ '[[:cntrl:]]'),
 check ((action_type='macgpt' and link_url is null) or (action_type='link' and link_url is not null)),
 sort_order integer not null check (sort_order > 0),
 is_active boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create function admin_private.touch_home_content() returns trigger language plpgsql set search_path = '' as $$
begin
 new.id := old.id;
 new.created_at := old.created_at;
 new.updated_at := now();
 return new;
end $$;
revoke all on function admin_private.touch_home_content() from public, anon, authenticated, service_role;
create trigger touch_home_content before update on public.home_cover_popups for each row execute function admin_private.touch_home_content();
alter table public.home_cover_popups enable row level security;
revoke all on public.home_cover_popups from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.home_cover_popups to service_role;
create trigger touch_home_content before update on public.home_hero_slides for each row execute function admin_private.touch_home_content();
alter table public.home_hero_slides enable row level security;
revoke all on public.home_hero_slides from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.home_hero_slides to service_role;
insert into public.home_cover_popups (id,title,lines,background_color,icon,desktop_order,mobile_order,link_url,is_active) values
('may-clinic','5월 진료 안내',array['5월 1일 (금) 노동절 정상진료','5월 25일 (월) 대체공휴일 휴진'],'#3270C3','➕',1,1,'/',true),
('same-day-green','당일 진료 접수 안내',array['오전 11시까지 / 오후 4시까지','접수하시면 당일 진료가 가능합니다.'],'#767E93','🗓️',2,3,'/',true),
('same-day-blue','당일 진료 접수 안내',array['오전 11시까지 / 오후 4시까지','접수하시면 당일 진료가 가능합니다.'],'#4F8D76','🗓️',3,2,'/',true);
insert into public.home_hero_slides (id,title,title_highlight,description_lines,desktop_asset_path,mobile_asset_path,action_type,action_label,link_url,sort_order,is_active) values
('hero-1','혈관의 모든 정답,','청맥에 있습니다',array['더 스마트해진 혈관 특화 의료 혁신의 시작.','증상부터 치료까지 AI가 빠르고 정확한 길을 안내합니다.'],'home/slides/desktop/home-cover-desktop-1.png','home/slides/mobile/home-cover-mobile-1.png','macgpt','맥GPT에게 물어보기→',null,1,false),
('hero-2','혈관을 잘 아는 의사,','청맥에 있습니다',array['오직 혈관질환에 집중한 전문의 협진으로','깊이 있는 진료, 정밀한 치료를 약속드립니다.'],'home/slides/desktop/home-cover-desktop-2.png','home/slides/mobile/home-cover-mobile-1.png','link','맞춤 의료진 찾기→','/',2,false),
('hero-3','대한정맥학회도','인정한 청맥의 전문성',array['2026 대한정맥학회 학술연구비 지원 대상 선정!','차별화된 전문성으로 혈관 진료의 발전을 선도합니다.'],'home/slides/desktop/home-cover-desktop-3.png','home/slides/mobile/home-cover-mobile-1.png','link','자세히 보기→','/',3,false);
commit;
