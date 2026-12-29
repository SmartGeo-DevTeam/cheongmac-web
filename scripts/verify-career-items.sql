select count(*) as career_links, count(distinct c.career_item_id) as linked_items,
 count(*) filter (where i.id is null or (c.category,c.content) is distinct from (i.category,i.content)) as invalid_links
from public.doctor_careers c left join public.career_items i on i.id=c.career_item_id;
