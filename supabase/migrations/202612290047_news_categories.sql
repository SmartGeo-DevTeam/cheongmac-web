begin;
create table if not exists public.news_categories (
 code text primary key default gen_random_uuid()::text,
 name text not null unique check(name=btrim(name) and length(name) between 1 and 40),
 color text not null check(color ~ '^#[0-9a-f]{6}$'),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
alter table public.news_categories enable row level security;
revoke all on public.news_categories from public,anon,authenticated,service_role;
grant select on public.news_categories to service_role;

insert into public.news_categories(code,name,color) values
 ('notice','공지사항','#2563eb'),('news','청맥 뉴스','#166534'),('inside','원내 소식','#075985'),
 ('press','언론 보도','#6b21a8'),('social','사회공헌','#115e59')
on conflict(code) do nothing;
alter table public.community_news_content drop constraint if exists community_news_content_category_check;
do $$ begin
 if not exists(select 1 from pg_constraint where conrelid='public.community_news_content'::regclass and conname='news_category_fk') then
  alter table public.community_news_content add constraint news_category_fk foreign key(category) references public.news_categories(code);
 end if;
end $$;

create or replace function public.admin_news_category(p_actor uuid,p_code text,p_version timestamptz,p_name text,p_color text)
returns public.news_categories language plpgsql security definer set search_path='' as $$
declare prev public.news_categories; result public.news_categories;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not found or not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then
  raise exception 'Forbidden' using errcode='42501';
 end if;
 if p_code is null and p_version is null then
  insert into public.news_categories(name,color) values(btrim(p_name),lower(p_color)) returning * into result;
 else
  select * into prev from public.news_categories where code=p_code and updated_at=p_version for update;
  if not found then raise exception 'Conflict' using errcode='40001';end if;
  update public.news_categories set name=btrim(p_name),color=lower(p_color),updated_at=clock_timestamp() where code=p_code returning * into result;
 end if;
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data)
 values(p_actor,'news_categories',result.code,case when p_code is null then 'INSERT' else 'UPDATE' end,case when p_code is not null then to_jsonb(prev) end,to_jsonb(result));
 return result;
end $$;
revoke all on function public.admin_news_category(uuid,text,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.admin_news_category(uuid,text,timestamptz,text,text) to service_role;
notify pgrst,'reload schema';
commit;
select g.code,g.name,g.color,count(n.id) as articles from public.news_categories g
left join public.community_news_content n on n.category=g.code group by g.code order by g.created_at;
