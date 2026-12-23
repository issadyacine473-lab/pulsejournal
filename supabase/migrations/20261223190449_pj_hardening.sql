-- explicit, non-anonymous RLS (defense-in-depth; pj_help/pj_staff remain revoked from authenticated/anon)
drop policy if exists own_entries on public.cobalt_log;
create policy own_entries on public.cobalt_log for all to authenticated
  using ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false) = false)
  with check ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false) = false);
drop policy if exists personal on public.pj_settings;
create policy personal on public.pj_settings for all to authenticated
  using ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false) = false)
  with check ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false) = false);
drop policy if exists member on public.pj_staff;
create policy member on public.pj_staff for select to authenticated
  using ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false) = false);
drop policy if exists ask on public.pj_help;
create policy ask on public.pj_help for insert to authenticated
  with check ((select auth.uid()) = owner_id and reply is null and coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false) = false);
drop policy if exists tickets on public.pj_help;
create policy tickets on public.pj_help for select to authenticated
  using (coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false) = false and ((select auth.uid()) = owner_id
     or exists (select 1 from public.pj_staff s where s.owner_id = (select auth.uid()))));
drop policy if exists answer on public.pj_help;
create policy answer on public.pj_help for update to authenticated
  using (exists (select 1 from public.pj_staff s where s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.pj_staff s where s.owner_id = (select auth.uid())));

-- non-destructive restore (upsert instead of failing on duplicates)
create or replace function public.pj_restore(p_entries jsonb, p_settings jsonb)
returns void language plpgsql security invoker set search_path to '' as $$
begin
 if auth.uid() is null or jsonb_typeof(p_entries) is distinct from 'array'
  or jsonb_typeof(p_settings->'books') is distinct from 'array'
  or jsonb_typeof(p_settings->'templates') is distinct from 'array'
  or jsonb_typeof(p_settings->'hidden') is distinct from 'array'
 then raise exception 'Invalid restore'; end if;
 insert into public.pj_settings(owner_id,name,value)
  select auth.uid(),k,p_settings->k from unnest(array['books','templates','hidden']) as t(k)
  on conflict(owner_id,name) do update set value=excluded.value;
 insert into public.cobalt_log(id,owner_id,entry)
  select (value->>'id')::uuid,auth.uid(),value from jsonb_array_elements(p_entries)
  on conflict(id) do update set entry=excluded.entry
  where public.cobalt_log.owner_id = auth.uid();
end;$$;

-- unused legacy table (0 rows, not referenced by frontend)
drop table if exists public.entries;
