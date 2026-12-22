begin;
do $$
declare actor uuid; r public.specialties; target text; n integer;
begin
 select u.id into strict actor from auth.users u join public.admin_users a on a.user_id=u.id where lower(u.email)='smartgeo.dev@gmail.com' and a.is_active and a.role='super_admin';
 update admin_private.guard set revision=revision+1 where id=1;
 lock table public.specialties in share row exclusive mode;
 foreach target in array array['/vascular/special','/vascular/dialysis','/vascular/hyperbaric'] loop
  select * into strict r from public.specialties where href=target and parent_id is not null;
  if r.image_asset_path is null or r.image_asset_path !~ '^specialties/home/[0-9a-f-]{36}\.webp$' then raise exception 'Missing image: %',target; end if;
  if not r.show_on_home then
   select coalesce(max(home_order),0)+1 into n from public.specialties where show_on_home;
   perform public.admin_save_home_specialty(actor,r.id,r.updated_at,true,n,r.image_asset_path);
  end if;
 end loop;
end $$;
commit;
select name,href,show_on_home,home_order,is_active,is_published from public.specialties where show_on_home order by home_order;
