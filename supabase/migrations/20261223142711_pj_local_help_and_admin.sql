-- Support runs locally. No user-facing API for staff or tickets.
revoke all privileges on public.pj_help,public.pj_staff from anon,authenticated,public;
revoke insert(question),update(reply) on public.pj_help from anon,authenticated,public;
create or replace view public.pj_overview with (security_invoker = true) as
select (select count(*) from public.cobalt_log) as entries,
 (select count(distinct owner_id) from public.cobalt_log) as journals_with_entries,
 (select count(*) from public.pj_settings where name='templates') as accounts_with_templates,
 (select count(*) from public.pj_help where reply is null) as unanswered,
 (select count(*) from public.pj_settings where name='profile') as profiles,
 (select count(*) from public.cobalt_log where length(entry->>'image')>0) as screenshots;
revoke all on public.pj_overview from public,anon,authenticated;
grant select on public.pj_overview to service_role;
