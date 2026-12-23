create table public.cobalt_recovery (
 uid uuid primary key references auth.users on delete cascade,
 handle text unique not null, digest text not null);
create table public.cobalt_limits (bucket text primary key, hits int not null, expires timestamptz not null);
alter table public.cobalt_recovery enable row level security;
alter table public.cobalt_limits enable row level security;
revoke all on public.cobalt_limits,public.cobalt_recovery from anon, authenticated, public;
grant all on public.cobalt_limits,public.cobalt_recovery to service_role;
create function public.cobalt_attempt(k text) returns boolean language plpgsql security invoker set search_path='' as $$
declare n int;
begin
delete from public.cobalt_limits where expires<now();
insert into public.cobalt_limits values(k,1,now()+interval '15 minutes')
on conflict(bucket) do update set hits=cobalt_limits.hits+1 returning hits into n;
return n<=12;
end;$$;
revoke execute on function public.cobalt_attempt(text) from public,anon,authenticated;
grant execute on function public.cobalt_attempt(text) to service_role;
