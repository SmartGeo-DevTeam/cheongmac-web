select status,count(*) as doctors from public.doctors group by status order by status;
