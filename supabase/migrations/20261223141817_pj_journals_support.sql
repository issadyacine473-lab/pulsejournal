create table public.pj_settings(
 owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 name text not null check(length(name) between 1 and 64),
 value jsonb not null check(octet_length(value::text)<240000),
 primary key(owner_id,name));
create table public.pj_staff(
 owner_id uuid primary key references auth.users on delete cascade);
create table public.pj_help(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 created timestamptz not null default now(), question text not null check(length(trim(question)) between 3 and 1800),
 reply text check(length(trim(reply)) between 1 and 3500));
create index pj_help_owner on public.pj_help(owner_id,created);
alter table public.pj_settings enable row level security;
alter table public.pj_staff enable row level security;
alter table public.pj_help enable row level security;
revoke all on public.pj_settings,public.pj_help,public.pj_staff from public,anon,authenticated;
grant select,insert,update on public.pj_settings to authenticated;
grant select on public.pj_staff to authenticated;
grant select,insert(question),update(reply) on public.pj_help to authenticated;
create policy personal on public.pj_settings for all to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create policy member on public.pj_staff for select to authenticated using ((select auth.uid())=owner_id);
create policy tickets on public.pj_help for select to authenticated using ((select auth.uid())=owner_id or exists(select 1 from public.pj_staff));
create policy ask on public.pj_help for insert to authenticated with check ((select auth.uid())=owner_id and reply is null);
create policy answer on public.pj_help for update to authenticated using (exists(select 1 from public.pj_staff)) with check (exists(select 1 from public.pj_staff));
