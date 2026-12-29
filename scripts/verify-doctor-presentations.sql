select count(*) as presentations from public.doctor_presentations;
select count(*) as links from public.doctor_presentation_links;
select count(*) as unassigned from public.doctor_presentations p where not exists(select 1 from public.doctor_presentation_links l where l.presentation_id=p.id);
select has_function_privilege('service_role','public.admin_delete_doctor_common(uuid,text,uuid,timestamptz)','execute') as service,has_function_privilege('anon','public.admin_delete_doctor_common(uuid,text,uuid,timestamptz)','execute') as anon,has_function_privilege('authenticated','public.admin_delete_doctor_common(uuid,text,uuid,timestamptz)','execute') as authenticated;
