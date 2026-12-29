select p.oid is not null as rpc_exists,
 coalesce(p.prosecdef,false) as security_definer,
 coalesce(has_function_privilege('service_role',p.oid,'EXECUTE'),false) as service_role_allowed,
 coalesce(has_function_privilege('anon',p.oid,'EXECUTE'),false) as anon_allowed,
 coalesce(has_function_privilege('authenticated',p.oid,'EXECUTE'),false) as authenticated_allowed
from (select to_regprocedure('public.admin_save_doctor(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text)') as oid) f
left join pg_proc p on p.oid=f.oid;
