begin;
-- Only restore questions the author made public. Existing hidden rows stay private.
do $$
begin
 if not exists(select from information_schema.columns where table_schema='public' and table_name='medical_consultations' and column_name='public_consent') then
  alter table public.medical_consultations add column public_consent boolean not null default false;
  update public.medical_consultations set public_consent=true where is_public;
  alter table public.medical_consultations add constraint consultation_consent check(not is_public or public_consent);
 end if;
end $$;
create or replace function admin_private.record_consultation_visibility()
returns trigger language plpgsql set search_path='' as $$
begin new.public_consent:=new.is_public; return new;end $$;
drop trigger if exists initial_visibility on public.medical_consultations;
create trigger initial_visibility before insert on public.medical_consultations for each row execute function admin_private.record_consultation_visibility();
create or replace function public.consultation_write(actor uuid,cid integer,version_at timestamptz,op text,doctor uuid,body jsonb)
returns void language plpgsql security definer set search_path='' as $fn$
declare prev public.medical_consultations;
begin
 select * into strict prev from public.medical_consultations where id=cid and updated_at=version_at for update;
 if op='reply' then
  perform 1 from public.clinician_accounts a join public.doctors d on d.id=a.doctor_id
   where a.user_id=actor and a.doctor_id=prev.doctor_id and d.status='active' for share;
  if not found or body is null or prev.is_demo or (prev.answer is not null and prev.answered_by is distinct from actor) then raise exception 'Forbidden';end if;
  update public.medical_consultations set answer=body,answered_at=now(),answered_by=actor,updated_at=clock_timestamp() where id=cid;
 else
  if not exists(select from public.admin_users where user_id=actor and role in ('admin','super_admin') and is_active) then raise exception 'Forbidden';end if;
  if op='assign' and prev.answer is null and not prev.is_demo then
   if doctor is not null and not exists(select from public.clinician_accounts a join public.doctors d on d.id=a.doctor_id where d.id=doctor and d.status='active') then raise exception 'Inactive';end if;
   update public.medical_consultations set doctor_id=doctor,updated_at=clock_timestamp() where id=cid;
  elsif op='show' and prev.public_consent then update public.medical_consultations set is_public=true,updated_at=clock_timestamp() where id=cid;
  elsif op='hide' then update public.medical_consultations set is_public=false,updated_at=clock_timestamp() where id=cid;
  elsif op='delete' then delete from public.medical_consultations where id=cid;
  else raise exception 'Invalid';end if;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(actor,'medical_consultations',cid::text,case when op='delete' then 'DELETE' else 'UPDATE' end,jsonb_build_object('doctor_id',prev.doctor_id),jsonb_build_object('operation',op,'doctor_id',case when op='assign' then doctor else prev.doctor_id end));
end $fn$;
revoke all on function public.link_clinician(uuid,uuid,uuid,uuid),public.consultation_write(uuid,integer,timestamptz,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.link_clinician(uuid,uuid,uuid,uuid),public.consultation_write(uuid,integer,timestamptz,text,uuid,jsonb) to service_role;


create table if not exists public.feedback_categories(
 code text primary key check(code in ('praise','suggestion','complaint')),
 name text not null check(length(btrim(name)) between 1 and 30) unique,
 color text not null check(color ~ '^#[0-9a-fA-F]{6}$'),
 updated_at timestamptz not null default now()
);
alter table public.feedback_categories enable row level security;
revoke all on public.feedback_categories from public,anon,authenticated,service_role;
grant select on public.feedback_categories to service_role;
insert into public.feedback_categories(code,name,color) values
 ('praise','칭찬/감사','#166534'),('suggestion','건의사항','#2563eb'),('complaint','불만/고충','#9b3824') on conflict(code) do nothing;
alter table public.community_feedback drop constraint if exists feedback_category_fk;
alter table public.community_feedback add constraint feedback_category_fk foreign key(category) references public.feedback_categories(code);
create or replace function public.admin_feedback_category(p_actor uuid,p_code text,p_version timestamptz,p_name text,p_color text)
returns void language plpgsql security definer set search_path='' as $$
declare prev public.feedback_categories; r public.feedback_categories;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden';end if;
 select * into strict prev from public.feedback_categories where code=p_code and updated_at=p_version for update;
 update public.feedback_categories set name=btrim(p_name),color=lower(p_color),updated_at=clock_timestamp() where code=p_code returning * into r;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'feedback_categories',p_code,'UPDATE',to_jsonb(prev),to_jsonb(r));
end $$;
revoke all on function public.admin_feedback_category(uuid,text,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.admin_feedback_category(uuid,text,timestamptz,text,text) to service_role;
create or replace function public.admin_feedback_write(p_actor uuid,p_id uuid,p_version timestamptz,p_delete boolean,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $fn$
declare prev public.community_feedback; r public.community_feedback; op text:=p_data->>'op';
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden';end if;
 select * into strict prev from public.community_feedback where id=p_id and updated_at=p_version for update;
 if p_delete then delete from public.community_feedback where id=p_id;
 elsif op='edit' then
  update public.community_feedback set title=btrim(p_data->>'title'),content=btrim(p_data->>'content'),
   public_title=case when published then btrim(p_data->>'title') else public_title end,
   public_text=case when published then btrim(p_data->>'content') else public_text end,
   updated_at=clock_timestamp() where id=p_id returning * into r;
 elsif op='publish' and prev.category='praise' and (prev.consent or prev.is_demo) then
  update public.community_feedback set published=true,public_title=title,public_text=content,updated_at=clock_timestamp() where id=p_id returning * into r;
 elsif op='hide' then
  update public.community_feedback set published=false,updated_at=clock_timestamp() where id=p_id returning * into r;
 else raise exception 'Invalid operation';end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'community_feedback',p_id::text,case when p_delete then 'DELETE' else 'UPDATE' end,
 jsonb_build_object('published',prev.published),case when not p_delete then jsonb_build_object('operation',op,'published',r.published) end);
end $fn$;
revoke all on function public.admin_feedback_write(uuid,uuid,timestamptz,boolean,jsonb) from public,anon,authenticated;
grant execute on function public.admin_feedback_write(uuid,uuid,timestamptz,boolean,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
select code,name,color from public.feedback_categories order by code;
