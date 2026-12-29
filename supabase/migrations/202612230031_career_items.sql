begin;
-- Compatibility phase: retain existing columns and RPC contract.
update admin_private.guard set revision=revision+1 where id=1;
lock table public.doctor_careers in share row exclusive mode;
create table public.career_items (
 id uuid primary key default gen_random_uuid(),
 category text not null check (category in ('education','career','qualification','society','award','other')),
 content text not null check (length(btrim(content)) between 1 and 2000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(category,content)
);
alter table public.career_items enable row level security;
revoke all on public.career_items from public,anon,authenticated,service_role;
grant select on public.career_items to service_role;
create trigger touch_career_item before update on public.career_items for each row execute function admin_private.touch_home_content();
insert into public.career_items(category,content) select distinct category,content from public.doctor_careers;
alter table public.doctor_careers add column career_item_id uuid references public.career_items(id) on delete restrict;
update public.doctor_careers c set career_item_id=i.id from public.career_items i where i.category=c.category and i.content=c.content;
alter table public.doctor_careers alter column career_item_id set not null;
create index doctor_careers_item_idx on public.doctor_careers(career_item_id);
-- Old RPC continues to write category/content; resolve the shared ID on every write.
create function admin_private.resolve_doctor_career_item() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.career_items(category,content) values(new.category,new.content) on conflict(category,content) do nothing;
 select id into strict new.career_item_id from public.career_items where category=new.category and content=new.content;
 return new;
end $$;
revoke all on function admin_private.resolve_doctor_career_item() from public,anon,authenticated,service_role;
create trigger resolve_doctor_career_item before insert or update of category,content,career_item_id on public.doctor_careers for each row execute function admin_private.resolve_doctor_career_item();
commit;
