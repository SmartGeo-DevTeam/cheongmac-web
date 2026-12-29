select (select count(*) from public.doctor_positions where color is null or color !~ '^#[0-9a-fA-F]{6}$') as invalid_colors,
has_function_privilege('service_role','public.admin_save_doctor_lookup_v2(uuid,text,uuid,timestamptz,text,boolean,text)','EXECUTE') as lookup_service,
has_function_privilege('anon','public.admin_save_doctor_lookup_v2(uuid,text,uuid,timestamptz,text,boolean,text)','EXECUTE') as lookup_anon,
has_function_privilege('authenticated','public.admin_save_doctor_lookup_v2(uuid,text,uuid,timestamptz,text,boolean,text)','EXECUTE') as lookup_authenticated,
has_function_privilege('service_role','public.admin_save_doctor_with_relations(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text,jsonb)','EXECUTE') as editor_service,
has_function_privilege('anon','public.admin_save_doctor_with_relations(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text,jsonb)','EXECUTE') as editor_anon,
has_function_privilege('authenticated','public.admin_save_doctor_with_relations(uuid,uuid,timestamptz,text,text,text,uuid,text,text,text,jsonb)','EXECUTE') as editor_authenticated;
