begin;
create table public.specialties (
 id uuid primary key default gen_random_uuid(),
 code text not null unique check (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 parent_id uuid references public.specialties(id) on delete restrict,
 name text not null check (length(btrim(name)) between 1 and 120),
 href text not null unique check (href ~ '^/(vascular|general)(/[a-z0-9-]+)*$'),
 image_asset_path text,
 is_active boolean not null default true,
 is_published boolean not null default false,
 show_in_navigation boolean not null default true,
 show_on_home boolean not null default false,
 navigation_order integer not null check (navigation_order > 0),
 home_order integer check (home_order > 0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check (parent_id is distinct from id),
 check (not show_on_home or (is_active and is_published and image_asset_path is not null and home_order is not null)),
 check (show_on_home or home_order is null)
);
create unique index specialties_home_order_unique on public.specialties(home_order) where show_on_home;
create unique index specialties_sibling_order_unique on public.specialties(parent_id,navigation_order) where parent_id is not null;
alter table public.specialties enable row level security;
revoke all on public.specialties from public, anon, authenticated, service_role;
grant select on public.specialties to service_role;
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('156e2546-947e-5dd1-b6ab-fef45aeaad9a','vascular',null,'혈관중점진료','/vascular',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('c388e2c2-0745-549a-94ac-558817ed2b91','vascular-arterial','156e2546-947e-5dd1-b6ab-fef45aeaad9a','동맥질환','/vascular/arterial',true,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('5a8626a8-a44a-55a6-ad62-aa4f4f97db83','vascular-arterial-occlusion','c388e2c2-0745-549a-94ac-558817ed2b91','하지동맥폐색증','/vascular/arterial/occlusion',true,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('b87f7991-1b90-5419-b285-3f9ec3949bca','vascular-arterial-aneurysm','c388e2c2-0745-549a-94ac-558817ed2b91','대동맥류','/vascular/arterial/aneurysm',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('b3127e48-c8bf-5cf2-819a-230c6826d899','vascular-arterial-foot','c388e2c2-0745-549a-94ac-558817ed2b91','당뇨발','/vascular/arterial/foot',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('29e92940-e781-5d16-93c5-2f3fdb207a79','vascular-venous','156e2546-947e-5dd1-b6ab-fef45aeaad9a','정맥질환','/vascular/venous',true,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('72898369-51d9-5157-bab0-1005734b96fc','vascular-venous-varicose','29e92940-e781-5d16-93c5-2f3fdb207a79','하지정맥류','/vascular/venous/varicose',true,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('1efdcae4-8fe3-58b5-881b-2d8f961dc7fd','vascular-venous-pelvic','29e92940-e781-5d16-93c5-2f3fdb207a79','골반정맥류','/vascular/venous/pelvic',true,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('4079dc41-a124-52f4-982f-8ecfa0a709e0','vascular-venous-varicocele','29e92940-e781-5d16-93c5-2f3fdb207a79','정계정맥류','/vascular/venous/varicocele',true,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('217236ae-83e1-5cfb-924f-df959940274b','vascular-venous-thrombosis','29e92940-e781-5d16-93c5-2f3fdb207a79','심부정맥혈전증','/vascular/venous/thrombosis',true,4);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('98f131c6-1e76-5ee7-a998-f918893d5ad8','vascular-special','156e2546-947e-5dd1-b6ab-fef45aeaad9a','특수혈관질환','/vascular/special',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('e66eace4-ec54-5cb3-9ab7-e8fad0060aa1','vascular-special-nutcracker','98f131c6-1e76-5ee7-a998-f918893d5ad8','호두까기증후군','/vascular/special/nutcracker',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('7fb08fe8-e2cd-5464-8229-0fba89fdbde6','vascular-special-kt','98f131c6-1e76-5ee7-a998-f918893d5ad8','KT 증후군','/vascular/special/kt',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('ba9509f2-3923-5f20-8fdb-ccfd4ee47ed3','vascular-special-maythurner','98f131c6-1e76-5ee7-a998-f918893d5ad8','메이터너증후군','/vascular/special/maythurner',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('611439b0-e346-5b62-8278-7a25357b8f7c','vascular-special-raynaud','98f131c6-1e76-5ee7-a998-f918893d5ad8','레이노증후군','/vascular/special/raynaud',false,4);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('86b5b512-8ae7-5b6d-9b2f-bdf5fcbcf984','vascular-special-buerger','98f131c6-1e76-5ee7-a998-f918893d5ad8','버거씨병','/vascular/special/buerger',false,5);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('640a486f-d943-5a42-bb5b-c31085889f50','vascular-dialysis','156e2546-947e-5dd1-b6ab-fef45aeaad9a','투석혈관','/vascular/dialysis',false,4);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('1e82b5b5-9d07-51b4-869a-88a1cf9f71cd','vascular-dialysis-creation','640a486f-d943-5a42-bb5b-c31085889f50','투석혈관 조성관리','/vascular/dialysis/creation',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('5478f77f-9d1e-5ef4-aadc-6c30a7d37d31','vascular-dialysis-revision','640a486f-d943-5a42-bb5b-c31085889f50','교정술/축소술','/vascular/dialysis/revision',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('bf60b140-5900-5e0c-858b-25ca8ff7e571','vascular-dialysis-recanalization','640a486f-d943-5a42-bb5b-c31085889f50','혈관개통술','/vascular/dialysis/recanalization',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('062608ef-7fd1-529b-8966-4611f9cccedb','vascular-dialysis-catheter','640a486f-d943-5a42-bb5b-c31085889f50','펌카테터 삽입/제거술','/vascular/dialysis/catheter',false,4);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('7f03eca4-d59d-57bf-bed0-40d0f041744b','vascular-hyperbaric','156e2546-947e-5dd1-b6ab-fef45aeaad9a','고압산소치료','/vascular/hyperbaric',false,5);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('af4c71cb-bf17-57c5-b17e-67aec6fb12b2','vascular-hyperbaric-emergency','7f03eca4-d59d-57bf-bed0-40d0f041744b','응급질환','/vascular/hyperbaric/emergency',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('35790180-366e-5170-8dde-a04890490d3e','vascular-hyperbaric-regenerative','7f03eca4-d59d-57bf-bed0-40d0f041744b','면역/재생테라피','/vascular/hyperbaric/regenerative',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('210b9a21-053f-5bfd-83a8-41af1cc31795','general',null,'종합진료','/general',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('d39b5ed9-dfdf-5022-aa49-ab2934074e1a','general-gynecology','210b9a21-053f-5bfd-83a8-41af1cc31795','여성 부인과질환','/general/gynecology',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('9c79eb54-e471-5f10-b9f8-89746560fb45','general-gynecology-uterus','d39b5ed9-dfdf-5022-aa49-ab2934074e1a','자궁질환','/general/gynecology/uterus',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('2e09b7e5-12bc-5140-a6af-ee337a4ceb23','general-gynecology-ovary','d39b5ed9-dfdf-5022-aa49-ab2934074e1a','난소질환','/general/gynecology/ovary',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('b10d4245-fcca-5e3a-8812-632f67592ac7','general-gynecology-inflammation','d39b5ed9-dfdf-5022-aa49-ab2934074e1a','질염/골반염','/general/gynecology/inflammation',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('479388aa-c2cc-5cf7-845c-904700cdf0d9','general-gynecology-clinic','d39b5ed9-dfdf-5022-aa49-ab2934074e1a','여성클리닉','/general/gynecology/clinic',false,4);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('276c4bf0-36b9-5e87-b946-5dc90ec80429','general-andrology','210b9a21-053f-5bfd-83a8-41af1cc31795','남성 전립선질환','/general/andrology',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('9c406afb-3a72-56bb-ade0-316ff5d322fe','general-andrology-prostate','276c4bf0-36b9-5e87-b946-5dc90ec80429','전립선질환','/general/andrology/prostate',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('c866c598-db92-5063-8195-927a91b0684d','general-andrology-testicular','276c4bf0-36b9-5e87-b946-5dc90ec80429','고환/음낭질환','/general/andrology/testicular',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('7133731e-3266-5014-a2bb-78ff45c37128','general-andrology-clinic','276c4bf0-36b9-5e87-b946-5dc90ec80429','남성클리닉','/general/andrology/clinic',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('755c1a16-8a4f-56f6-9ebd-3b7ead531e02','general-urinary','210b9a21-053f-5bfd-83a8-41af1cc31795','남녀 비뇨기질환','/general/urinary',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('40f27d66-89f6-5896-b61c-5f3eac1d951d','general-urinary-stones','755c1a16-8a4f-56f6-9ebd-3b7ead531e02','요로결석/신장결석','/general/urinary/stones',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('fbfdb8f6-d4e0-507e-a2a7-8ca222571f5e','general-urinary-voiding','755c1a16-8a4f-56f6-9ebd-3b7ead531e02','배뇨장애','/general/urinary/voiding',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('c07ea011-a1b9-5d89-8661-f6f6d7f932b1','general-urinary-infections','755c1a16-8a4f-56f6-9ebd-3b7ead531e02','방광염/신우신염','/general/urinary/infections',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('047ade09-1556-5527-998b-9acd34f75f97','general-chronic','210b9a21-053f-5bfd-83a8-41af1cc31795','만성질환','/general/chronic',false,4);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('3e85a422-f8da-545c-8e5f-6f5f5cf2501d','general-chronic-metabolic','047ade09-1556-5527-998b-9acd34f75f97','당뇨/고혈압/고지혈증','/general/chronic/metabolic',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('07ff26fa-9f0f-50bf-a8ad-af95ccb5c9ea','general-chronic-lymphedema','047ade09-1556-5527-998b-9acd34f75f97','림프부종','/general/chronic/lymphedema',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('0ef90db4-e6a2-5b16-b596-dd9f07841355','general-chronic-gout','047ade09-1556-5527-998b-9acd34f75f97','통풍','/general/chronic/gout',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('2cf83116-16cc-5b21-a0c6-6e7d985239e1','general-chronic-thyroid-liver','047ade09-1556-5527-998b-9acd34f75f97','갑상선/지방간','/general/chronic/thyroid-liver',false,4);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('deeca429-4583-54ad-8b65-ee95b935717b','general-wellness','210b9a21-053f-5bfd-83a8-41af1cc31795','웰니스 클리닉','/general/wellness',false,5);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('e7eac10a-6992-5c5d-bbb2-a39f280cee20','general-wellness-obesity','deeca429-4583-54ad-8b65-ee95b935717b','비만클리닉','/general/wellness/obesity',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('2c4f7365-0ae5-5a86-aeda-19d4aa5f0864','general-wellness-hair','deeca429-4583-54ad-8b65-ee95b935717b','탈모치료','/general/wellness/hair',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('f1e30708-6f57-51ca-8951-a5aefaa3d560','general-wellness-infusion','deeca429-4583-54ad-8b65-ee95b935717b','수액클리닉','/general/wellness/infusion',false,3);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('d73b7b3f-629b-5249-8359-ca2c44746c07','general-wellness-hyperbaric','deeca429-4583-54ad-8b65-ee95b935717b','고압산소치료','/general/wellness/hyperbaric',false,4);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('dc4518db-152f-50bc-bfe8-63dc5eecf131','general-wellness-vaccination','deeca429-4583-54ad-8b65-ee95b935717b','예방접종','/general/wellness/vaccination',false,5);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('1b66d98e-6c0e-5dae-a8c5-4dc9667ed630','general-checkup','210b9a21-053f-5bfd-83a8-41af1cc31795','건강검진센터','/general/checkup',false,6);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('c24dd8c3-4464-5b73-8a1a-64b36b6e4e9a','general-checkup-information','1b66d98e-6c0e-5dae-a8c5-4dc9667ed630','건강검진안내','/general/checkup/information',false,1);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('1df765d6-e2db-520a-a23b-b9bba0e8d4fc','general-checkup-individual','1b66d98e-6c0e-5dae-a8c5-4dc9667ed630','개인 건강검진','/general/checkup/individual',false,2);
insert into public.specialties (id,code,parent_id,name,href,is_published,navigation_order) values ('93453717-33d4-53b2-9ecc-23a823a626ef','general-checkup-corporate','1b66d98e-6c0e-5dae-a8c5-4dc9667ed630','단체/기업 건강검진','/general/checkup/corporate',false,3);
commit;
