begin;
create table if not exists public.organization_kinds(
 code text primary key default gen_random_uuid()::text,
 name text not null unique check(length(btrim(name)) between 1 and 50),
 color text not null check(color ~ '^#[0-9a-f]{6}$'),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
alter table public.organization_kinds enable row level security;
revoke all on public.organization_kinds from public,anon,authenticated,service_role;
grant select on public.organization_kinds to service_role;
do $$ begin
 if not exists(select from pg_constraint where conrelid='public.common_organizations'::regclass and conname='organization_kind_fk') then
  insert into public.organization_kinds(code,name,color) values ('press','언론사','#374151'),('medical','진료협약','#2563eb'),('support','제휴/지원','#166534');
  alter table public.common_organizations add constraint organization_kind_fk foreign key(kind) references public.organization_kinds(code) on delete restrict;
  alter table public.common_organizations drop constraint common_organizations_kind_check;
 end if;
end $$;
create or replace function public.admin_partner_kind(p_actor uuid,p_code text,p_version timestamptz,p_delete boolean,p_name text,p_color text)
returns void language plpgsql security definer set search_path='' as $$
declare prev public.organization_kinds; r public.organization_kinds;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_delete is null or p_code='press' or (p_code is null)<>(p_version is null) or (p_delete and p_code is null) then raise exception 'Invalid' using errcode='22023'; end if;
 if p_code is null then
  insert into public.organization_kinds(name,color) values(btrim(p_name),lower(p_color)) returning * into r;
 else
  select * into prev from public.organization_kinds where code=p_code and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001'; end if;
  if p_delete then delete from public.organization_kinds where code=p_code;
  else update public.organization_kinds set name=btrim(p_name),color=lower(p_color),updated_at=clock_timestamp() where code=p_code returning * into r; end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'organization_kinds',coalesce(p_code,r.code),case when p_delete then 'DELETE' when p_code is null then 'INSERT' else 'UPDATE' end,case when p_code is not null then to_jsonb(prev) end,case when not p_delete then to_jsonb(r) end);
end $$;
revoke all on function public.admin_partner_kind(uuid,text,timestamptz,boolean,text,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_partner_kind(uuid,text,timestamptz,boolean,text,text) to service_role;

alter table public.doctors add column if not exists youtube_ids text[] not null default array['','','','']::text[]
 check(array_dims(youtube_ids) is not distinct from '[1:4]' and array_position(youtube_ids,null) is null
 and youtube_ids[1] ~ '^([A-Za-z0-9_-]{11})?$' and youtube_ids[2] ~ '^([A-Za-z0-9_-]{11})?$'
 and youtube_ids[3] ~ '^([A-Za-z0-9_-]{11})?$' and youtube_ids[4] ~ '^([A-Za-z0-9_-]{11})?$');
create or replace function public.admin_save_doctor_media(p_actor uuid,p_id uuid,p_version timestamptz,p_name text,p_english_name text,p_slug text,p_position_id uuid,p_introduction text,p_description text,p_status text,p_relations jsonb,p_videos text[])
returns void language plpgsql security definer set search_path='' as $$
declare v jsonb; doc uuid; prev text[];
begin
 v:=public.admin_save_doctor_with_relations(p_actor,p_id,p_version,p_name,p_english_name,p_slug,p_position_id,p_introduction,p_description,p_status,p_relations);
 doc:=(v->>'id')::uuid;
 select youtube_ids into strict prev from public.doctors where id=doc for update;
 if p_videos is not null and prev is distinct from p_videos then
  update public.doctors set youtube_ids=p_videos,updated_at=clock_timestamp() where id=doc;
  insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
  values(p_actor,'doctors',doc::text,'UPDATE',jsonb_build_object('youtube_ids',prev),jsonb_build_object('youtube_ids',p_videos));
 end if;
end $$;
revoke all on function public.admin_save_doctor_media(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text,jsonb,text[]) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_doctor_media(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text,jsonb,text[]) to service_role;
notify pgrst,'reload schema';
commit;
select (select count(*) from public.organization_kinds where code<>'press') partner_kinds,
 (select count(*) from public.common_organizations where kind<>'press') partners,
 (select count(*) from public.common_organizations o left join public.organization_kinds k on o.kind=k.code where k.code is null) broken_links,
 (select count(*) from public.doctors where cardinality(youtube_ids)=4) doctors;
