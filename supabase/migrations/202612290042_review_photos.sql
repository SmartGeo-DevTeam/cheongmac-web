-- STEP37. Remove only the SQL 039 type gate. Never rewrite review data.
do $step37$
declare
  target_name name;
  expected constant text := $expr$((kind = 'before-after'::text) OR ((before_path IS NULL) AND (after_path IS NULL) AND (diagnostic_before_path IS NULL) AND (diagnostic_after_path IS NULL)))$expr$;
begin
  perform set_config('lock_timeout','4s',true);
  lock table public.patient_reviews in access exclusive mode;
  if to_regclass('public.patient_review_terms') is null then
    raise exception 'Apply migration 040 first';
  end if;
  select conname into target_name from pg_constraint
    where conrelid='public.patient_reviews'::regclass and contype='c'
      and pg_get_expr(conbin,conrelid)=expected;
  if found then
    execute format('alter table public.patient_reviews drop constraint %I',target_name);
  end if;
  if exists (select 1 from pg_constraint where conrelid='public.patient_reviews'::regclass
    and contype='c' and pg_get_expr(conbin,conrelid) like '%kind%'
    and pg_get_expr(conbin,conrelid) like '%_path%') then
    raise exception 'Unexpected photo constraint. Review schema before retrying';
  end if;
  if (select count(*) from pg_constraint where conrelid='public.patient_reviews'::regclass
    and contype='c' and pg_get_expr(conbin,conrelid) like '%patient-reviews/%') <> 5 then
    raise exception 'Unexpected image path checks';
  end if;
end $step37$;

select not exists(select from pg_constraint where conrelid='public.patient_reviews'::regclass
  and contype='c' and pg_get_expr(conbin,conrelid) like '%kind%' and pg_get_expr(conbin,conrelid) like '%_path%') as photos_unlocked,
  (select count(*) from pg_constraint where conrelid='public.patient_reviews'::regclass
    and contype='c' and pg_get_expr(conbin,conrelid) like '%patient-reviews/%') as path_checks,
  relrowsecurity as rls_on, (select count(*) from public.patient_reviews) as reviews
from pg_class where oid='public.patient_reviews'::regclass;
