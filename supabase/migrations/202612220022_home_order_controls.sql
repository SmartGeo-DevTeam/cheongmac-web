begin;
lock table public.specialties in access exclusive mode;
drop index public.specialties_home_order_unique;
alter table public.specialties add constraint specialties_home_order_unique unique(home_order) deferrable initially deferred;
create function public.admin_move_home_order(p_actor uuid,p_kind text,p_id text,p_version timestamptz,p_other text,p_other_version timestamptz,p_direction integer) returns void language plpgsql security definer set search_path='' as $$
declare tbl text; ord text; predicate text; entity_name text; a jsonb; b jsonb; neighbor text; ao integer; bo integer; item jsonb; after_row jsonb;
begin
 update admin_private.guard set revision=revision+1 where id=1;
 if not exists(select 1 from public.admin_users where user_id=p_actor and is_active and role in ('admin','super_admin')) then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_direction is null or p_direction not in (-1,1) or p_id is null or p_other is null or p_id=p_other then raise exception 'Invalid move'; end if;
 case p_kind
 when 'popups' then tbl:='home_cover_popups';ord:='sort_order';predicate:='is_active';entity_name:=tbl;
 when 'slides' then tbl:='home_hero_slides';ord:='sort_order';predicate:='is_active';entity_name:=tbl;
 when 'specialties' then tbl:='specialties';ord:='home_order';predicate:='show_on_home and is_active and is_published';entity_name:='home_specialties';
 else raise exception 'Invalid kind'; end case;
 execute format('lock table public.%I in share row exclusive mode',tbl);
 execute format('select to_jsonb(t) from public.%I t where id::text=$1 and updated_at=$2 and (%s)',tbl,predicate) into a using p_id,p_version;
 execute format('select to_jsonb(t) from public.%I t where id::text=$1 and updated_at=$2 and (%s)',tbl,predicate) into b using p_other,p_other_version;
 if a is null or b is null then raise exception 'Conflict'; end if;
 ao:=(a->>ord)::integer;bo:=(b->>ord)::integer;
 execute format('select id::text from public.%I where (%s) and %I %s $1 order by %I %s limit 1',tbl,predicate,ord,case when p_direction=-1 then '<' else '>' end,ord,case when p_direction=-1 then 'desc' else 'asc' end) into neighbor using ao;
 if neighbor is distinct from p_other then raise exception 'Conflict'; end if;
 execute format('update public.%I set %I=case when id::text=$1 then $3 else $4 end,updated_at=clock_timestamp() where id::text in ($1,$2)',tbl,ord) using p_id,p_other,bo,ao;
 for item in select value from jsonb_array_elements(jsonb_build_array(a,b)) loop
 execute format('select to_jsonb(t) from public.%I t where id::text=$1',tbl) into after_row using item->>'id';
 insert into public.admin_content_audit_logs(actor_user_id,entity,entity_id,action,before_data,after_data) values(p_actor,entity_name,item->>'id','UPDATE',item,after_row);
 end loop;
end $$;
revoke all on function public.admin_move_home_order(uuid,text,text,timestamptz,text,timestamptz,integer) from public,anon,authenticated,service_role;
grant execute on function public.admin_move_home_order(uuid,text,text,timestamptz,text,timestamptz,integer) to service_role;
commit;
