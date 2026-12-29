begin;
create table public.doctor_positions (
 id uuid primary key default gen_random_uuid(),
 name text not null unique check (length(btrim(name)) between 1 and 120),
 sort_order integer not null check (sort_order > 0),
 is_active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.qualifications (like public.doctor_positions including all);
create table public.doctors (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(btrim(name)) between 1 and 120),
 english_name text, slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 position_id uuid references public.doctor_positions(id) on delete restrict,
 introduction text, description text,
 status text not null default 'draft' check (status in ('draft','active','retired')),
 sort_order integer check (sort_order > 0), retired_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check ((status = 'retired') = (retired_at is not null)),
 check ((status = 'active') = (sort_order is not null)),
 check (status <> 'active' or position_id is not null),
 unique (sort_order) deferrable initially immediate
);
create table public.doctor_specialties (
 doctor_id uuid not null references public.doctors(id) on delete restrict,
 specialty_id uuid not null references public.specialties(id) on delete restrict,
 sort_order integer not null check (sort_order > 0),
 primary key (doctor_id,specialty_id), unique (doctor_id,sort_order) deferrable initially immediate
);
create index doctor_specialties_specialty_idx on public.doctor_specialties(specialty_id);
create table public.doctor_qualifications (
 doctor_id uuid not null references public.doctors(id) on delete restrict,
 qualification_id uuid not null references public.qualifications(id) on delete restrict,
 sort_order integer not null check (sort_order > 0),
 primary key (doctor_id,qualification_id), unique (doctor_id,sort_order) deferrable initially immediate
);
create index doctor_qualifications_qualification_idx on public.doctor_qualifications(qualification_id);
create table public.doctor_careers (
 id uuid primary key default gen_random_uuid(),
 doctor_id uuid not null references public.doctors(id) on delete restrict,
 category text not null check (category in ('education','career','qualification','society','award','other')),
 content text not null check (length(btrim(content)) between 1 and 2000), period text,
 is_featured boolean not null default false,
 sort_order integer not null check (sort_order > 0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique (doctor_id,sort_order) deferrable initially immediate
);
create table public.doctor_assets (
 id uuid primary key default gen_random_uuid(),
 doctor_id uuid not null references public.doctors(id) on delete restrict,
 asset_type text not null check (asset_type in ('profile_desktop','profile_mobile','detail','home','motion')),
 asset_path text not null unique, mime_type text not null,
 file_size bigint not null check (file_size > 0), width integer not null check (width > 0), height integer not null check (height > 0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique (doctor_id,asset_type),
 check (asset_path ~ ('^doctors/' || case asset_type when 'profile_desktop' then 'profile/desktop' when 'profile_mobile' then 'profile/mobile' else asset_type end || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]' || case when asset_type='motion' then 'gif' else 'webp' end || '$')),
 check ((asset_type='motion' and mime_type='image/gif' and file_size <= 104857600) or (asset_type<>'motion' and mime_type='image/webp' and file_size <= 10485760))
);
create index doctors_position_idx on public.doctors(position_id);
create index doctors_status_idx on public.doctors(status,sort_order);
alter table public.doctor_positions enable row level security;
revoke all on public.doctor_positions from public, anon, authenticated, service_role;
grant select on public.doctor_positions to service_role;
create trigger touch_doctor_row before update on public.doctor_positions for each row execute function admin_private.touch_home_content();
alter table public.qualifications enable row level security;
revoke all on public.qualifications from public, anon, authenticated, service_role;
grant select on public.qualifications to service_role;
create trigger touch_doctor_row before update on public.qualifications for each row execute function admin_private.touch_home_content();
alter table public.doctors enable row level security;
revoke all on public.doctors from public, anon, authenticated, service_role;
grant select on public.doctors to service_role;
create trigger touch_doctor_row before update on public.doctors for each row execute function admin_private.touch_home_content();
alter table public.doctor_specialties enable row level security;
revoke all on public.doctor_specialties from public, anon, authenticated, service_role;
grant select on public.doctor_specialties to service_role;
alter table public.doctor_qualifications enable row level security;
revoke all on public.doctor_qualifications from public, anon, authenticated, service_role;
grant select on public.doctor_qualifications to service_role;
alter table public.doctor_careers enable row level security;
revoke all on public.doctor_careers from public, anon, authenticated, service_role;
grant select on public.doctor_careers to service_role;
create trigger touch_doctor_row before update on public.doctor_careers for each row execute function admin_private.touch_home_content();
alter table public.doctor_assets enable row level security;
revoke all on public.doctor_assets from public, anon, authenticated, service_role;
grant select on public.doctor_assets to service_role;
create trigger touch_doctor_row before update on public.doctor_assets for each row execute function admin_private.touch_home_content();
commit;
