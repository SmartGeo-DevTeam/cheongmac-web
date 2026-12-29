select user_id from public.admin_users where is_active and role='super_admin' and (select count(*) from public.admin_users where is_active and role='super_admin')=1;
