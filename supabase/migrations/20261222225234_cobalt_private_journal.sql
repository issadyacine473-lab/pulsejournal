create table public.cobalt_log (
id uuid primary key, owner_id uuid not null default auth.uid() references auth.users on delete cascade,
entry jsonb not null check(jsonb_typeof(entry)='object' and octet_length(entry::text)<1600000));
create index cobalt_owner on public.cobalt_log(owner_id);
alter table public.cobalt_log enable row level security;
revoke all on public.cobalt_log from public,anon,authenticated;
grant select,insert,delete,update(entry) on public.cobalt_log to authenticated;
create policy own_entries on public.cobalt_log for all to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
