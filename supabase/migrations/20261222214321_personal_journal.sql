create table public.entries (
 id uuid primary key,
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<12000)
);
create index entries_owner on public.entries(owner);
alter table public.entries enable row level security;
revoke all on public.entries from anon, public;
grant select,insert,update,delete on public.entries to authenticated;
create policy personal_entries on public.entries for all to authenticated using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
