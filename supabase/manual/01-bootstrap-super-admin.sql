-- Run only AFTER STEP 05 Google OAuth has created the intended user.
-- Replace the UUID with Authentication > Users > intended user ID.
begin;
do $$
declare target uuid := '00000000-0000-0000-0000-000000000000';
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if exists(select 1 from public.admin_users) then raise exception 'Bootstrap is only for an empty admin table'; end if;
 if not exists(select 1 from auth.users u join auth.identities i on i.user_id=u.id where u.id=target and u.email_confirmed_at is not null and i.provider='google') then
   raise exception 'Confirmed Google identity required';
 end if;
 insert into public.admin_users(user_id,role) values(target,'super_admin');
end $$;
commit;
