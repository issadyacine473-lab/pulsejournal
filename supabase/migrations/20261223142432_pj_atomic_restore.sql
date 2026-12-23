create or replace function public.pj_restore(p_entries jsonb, p_settings jsonb)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or jsonb_typeof(p_entries) is distinct from 'array'
 or jsonb_typeof(p_settings->'books') is distinct from 'array'
 or jsonb_typeof(p_settings->'templates') is distinct from 'array'
 or jsonb_typeof(p_settings->'hidden') is distinct from 'array'
 then raise exception 'Invalid restore';end if;
 insert into public.pj_settings(owner_id,name,value)
 select auth.uid(),k,p_settings->k from unnest(array['books','templates','hidden']) as t(k)
 on conflict(owner_id,name) do update set value=excluded.value;
 insert into public.cobalt_log(id,owner_id,entry)
 select (value->>'id')::uuid,auth.uid(),value from jsonb_array_elements(p_entries);
end;$$;
revoke all on function public.pj_restore(jsonb,jsonb) from public,anon;
grant execute on function public.pj_restore(jsonb,jsonb) to authenticated;
create or replace view public.pj_overview with (security_invoker = true) as
select (select count(*) from public.cobalt_log) as entries,
 (select count(distinct owner_id) from public.cobalt_log) as journals_with_entries,
 (select count(*) from public.pj_settings where name='templates') as accounts_with_templates,
 (select count(*) from public.pj_help where reply is null) as unanswered;
revoke all on public.pj_overview from public,anon,authenticated;
grant select on public.pj_overview to service_role;
