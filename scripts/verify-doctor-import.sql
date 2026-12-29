select d.slug,d.name,d.status,p.name as position,
 (select string_agg(q.name, ', ' order by r.sort_order) from public.doctor_qualifications r join public.qualifications q on q.id=r.qualification_id where r.doctor_id=d.id) as qualifications,
 (select count(*) from public.doctor_careers c where c.doctor_id=d.id) as careers,
 (select count(*) from public.doctor_specialties s where s.doctor_id=d.id) as specialties,
 (select count(*) from public.doctor_assets a where a.doctor_id=d.id) as assets
from public.doctors d left join public.doctor_positions p on p.id=d.position_id order by case d.slug when 'bak' then 1 when 'jeon' then 2 when 'jang' then 3 when 'byun' then 4 when 'bae' then 5 when 'kim' then 6 else 7 end;
