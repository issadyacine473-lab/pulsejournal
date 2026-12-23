-- 1. app_config
create table public.app_config (
  key text primary key,
  value jsonb not null
);
insert into public.app_config (key, value) values
  ('billing_enabled', 'false'::jsonb),
  ('email_signup_enabled', 'false'::jsonb),
  ('pro_price_eur', '5'::jsonb),
  ('trial_days', '7'::jsonb)
on conflict (key) do nothing;
alter table public.app_config enable row level security;
revoke all on public.app_config from public, anon, authenticated;
grant select on public.app_config to anon, authenticated;
create policy app_config_read on public.app_config for select to anon, authenticated using (true);

-- 2. profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or length(display_name) <= 80),
  avatar_url text check (avatar_url is null or length(avatar_url) <= 500),
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  currency text not null default 'EUR' check (length(currency) = 3),
  reduced_motion boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, update (display_name, avatar_url, locale, currency, reduced_motion) on public.profiles to authenticated;
create policy profiles_own on public.profiles for select to authenticated
  using ((select auth.uid()) = id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);
create policy profiles_update_own on public.profiles for update to authenticated
  using ((select auth.uid()) = id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false)
  with check ((select auth.uid()) = id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

-- 3. journals
create table public.journals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 60),
  currency text not null default 'EUR' check (length(currency) = 3),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index journals_owner_idx on public.journals(owner_id);
alter table public.journals enable row level security;
revoke all on public.journals from public, anon, authenticated;
grant select, insert, update, delete on public.journals to authenticated;
create policy journals_own on public.journals for all to authenticated
  using ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false)
  with check ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

-- 4. trades
create table public.trades (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  journal_id uuid not null references public.journals(id) on delete cascade,
  symbol text not null check (length(btrim(symbol)) between 1 and 24),
  side text not null check (side in ('long', 'short')),
  opened_at timestamptz,
  closed_at timestamptz not null,
  entry_price numeric,
  exit_price numeric,
  quantity numeric,
  fees numeric not null default 0,
  pnl numeric not null,
  risk numeric,
  setup text check (setup is null or length(setup) <= 60),
  tags text[] not null default '{}',
  emotion text check (emotion is null or length(emotion) <= 40),
  mistakes text[] not null default '{}',
  notes text check (notes is null or length(notes) <= 8000),
  screenshot_path text check (screenshot_path is null or length(screenshot_path) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index trades_owner_closed_idx on public.trades(owner_id, closed_at desc);
create index trades_journal_idx on public.trades(journal_id);
alter table public.trades enable row level security;
revoke all on public.trades from public, anon, authenticated;
grant select, insert, update, delete on public.trades to authenticated;
create policy trades_own_select on public.trades for select to authenticated
  using ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);
create policy trades_own_insert on public.trades for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false
    and exists (
      select 1 from public.journals j
      where j.id = journal_id and j.owner_id = (select auth.uid())
    )
  );
create policy trades_own_update on public.trades for update to authenticated
  using ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false)
  with check (
    (select auth.uid()) = owner_id
    and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false
    and exists (
      select 1 from public.journals j
      where j.id = journal_id and j.owner_id = (select auth.uid())
    )
  );
create policy trades_own_delete on public.trades for delete to authenticated
  using ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger trades_set_updated_at before update on public.trades
  for each row execute function public.set_updated_at();

-- 5. note_templates
create table public.note_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 60),
  body text not null check (length(body) <= 4000),
  created_at timestamptz not null default now()
);
create index note_templates_owner_idx on public.note_templates(owner_id);
alter table public.note_templates enable row level security;
revoke all on public.note_templates from public, anon, authenticated;
grant select, insert, update, delete on public.note_templates to authenticated;
create policy note_templates_own on public.note_templates for all to authenticated
  using ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false)
  with check ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

-- 6. subscriptions
create table public.subscriptions (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  status text,
  price_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
revoke all on public.subscriptions from public, anon, authenticated;
grant select on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;
create policy subscriptions_own_read on public.subscriptions for select to authenticated
  using ((select auth.uid()) = owner_id and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

-- 7. analytics_events
create table public.analytics_events (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('pageview', 'error')),
  path text not null check (length(path) <= 200),
  detail text check (detail is null or length(detail) <= 2000),
  session text not null check (length(session) between 1 and 64),
  owner_id uuid
);
create index analytics_events_created_idx on public.analytics_events(created_at desc);
create index analytics_events_session_created_idx on public.analytics_events(session, created_at desc);
alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from public, anon, authenticated;
grant all on public.analytics_events to service_role;

-- 8. Functions & triggers
create or replace function public.is_pro(uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when coalesce((select (value)::boolean from public.app_config where key = 'billing_enabled'), false) = false
      then true
    when uid is null
      then false
    else exists (
      select 1 from public.subscriptions s
      where s.owner_id = uid
        and s.status in ('active', 'trialing')
        and (s.current_period_end is null or s.current_period_end > now())
    )
  end;
$$;
revoke all on function public.is_pro(uuid) from public, anon, authenticated;
grant execute on function public.is_pro(uuid) to service_role;

create or replace function public.is_pro_self()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_pro(auth.uid());
$$;
revoke all on function public.is_pro_self() from public, anon;
grant execute on function public.is_pro_self() to authenticated, service_role;

create or replace function public.my_plan()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pro', public.is_pro(auth.uid()),
    'billing_enabled', coalesce((select (value)::boolean from public.app_config where key = 'billing_enabled'), false),
    'status', (select status from public.subscriptions where owner_id = auth.uid()),
    'current_period_end', (select current_period_end from public.subscriptions where owner_id = auth.uid()),
    'cancel_at_period_end', coalesce((select cancel_at_period_end from public.subscriptions where owner_id = auth.uid()), false),
    'trades_this_month', (
      select count(*)::int from public.trades
      where owner_id = auth.uid()
        and created_at >= date_trunc('month', now())
    ),
    'journals', (
      select count(*)::int from public.journals
      where owner_id = auth.uid()
        and archived = false
    )
  );
$$;
revoke all on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated, service_role;

create or replace function public.track_event(
  kind text,
  path text,
  detail text default null,
  session text default null
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_session text;
  v_path text;
  v_detail text;
  v_recent int;
begin
  if kind is null or kind not in ('pageview', 'error') then
    return false;
  end if;
  v_session := left(coalesce(nullif(btrim(session), ''), 'anon'), 64);
  v_path := left(coalesce(path, '/'), 200);
  v_detail := case when detail is null then null else left(detail, 2000) end;

  select count(*) into v_recent
  from public.analytics_events e
  where e.session = v_session
    and e.created_at > now() - interval '1 hour';

  if v_recent >= 300 then
    return false;
  end if;

  insert into public.analytics_events (kind, path, detail, session, owner_id)
  values (kind, v_path, v_detail, v_session, auth.uid());

  if random() < 0.01 then
    delete from public.analytics_events where created_at < now() - interval '90 days';
  end if;

  return true;
end;
$$;
revoke all on function public.track_event(text, text, text, text) from public;
grant execute on function public.track_event(text, text, text, text) to anon, authenticated, service_role;

-- Free plan limit triggers
create or replace function public.enforce_journal_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
begin
  if new.archived = false and not public.is_pro(new.owner_id) then
    select count(*) into v_count
    from public.journals
    where owner_id = new.owner_id and archived = false;
    if v_count >= 1 then
      raise exception 'plan_limit' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_journal_limit() from public, anon, authenticated;
create trigger journals_enforce_limit before insert on public.journals
  for each row execute function public.enforce_journal_limit();

create or replace function public.enforce_trade_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
begin
  if not public.is_pro(new.owner_id) then
    if tg_op = 'INSERT' then
      select count(*) into v_count
      from public.trades
      where owner_id = new.owner_id
        and created_at >= date_trunc('month', now());
      if v_count >= 30 then
        raise exception 'plan_limit' using errcode = 'P0001';
      end if;
    end if;
    if new.screenshot_path is not null then
      raise exception 'plan_limit' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_trade_limit() from public, anon, authenticated;
create trigger trades_enforce_limit before insert or update on public.trades
  for each row execute function public.enforce_trade_limit();

-- handle_new_user trigger + backfill
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_avatar text;
begin
  v_name := left(coalesce(
    nullif(btrim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data->>'name'), ''),
    split_part(coalesce(new.email, 'trader'), '@', 1)
  ), 80);
  v_avatar := left(coalesce(
    nullif(btrim(new.raw_user_meta_data->>'avatar_url'), ''),
    nullif(btrim(new.raw_user_meta_data->>'picture'), '')
  ), 500);

  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, v_name, v_avatar)
  on conflict (id) do nothing;

  if not exists (select 1 from public.journals where owner_id = new.id) then
    insert into public.journals (owner_id, name, currency)
    values (new.id, 'Mon journal', 'EUR');
  end if;

  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill existing users
insert into public.profiles (id, display_name, avatar_url)
select
  u.id,
  left(coalesce(
    nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(u.raw_user_meta_data->>'name'), ''),
    split_part(coalesce(u.email, 'trader'), '@', 1)
  ), 80),
  left(coalesce(
    nullif(btrim(u.raw_user_meta_data->>'avatar_url'), ''),
    nullif(btrim(u.raw_user_meta_data->>'picture'), '')
  ), 500)
from auth.users u
on conflict (id) do nothing;

insert into public.journals (owner_id, name, currency)
select u.id, 'Mon journal', 'EUR'
from auth.users u
where not exists (select 1 from public.journals j where j.owner_id = u.id);

-- 9. Storage bucket & policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('screenshots', 'screenshots', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists screenshots_select_own on storage.objects;
drop policy if exists screenshots_insert_own on storage.objects;
drop policy if exists screenshots_update_own on storage.objects;
drop policy if exists screenshots_delete_own on storage.objects;

create policy screenshots_select_own on storage.objects for select to authenticated
  using (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy screenshots_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_pro_self());
create policy screenshots_update_own on storage.objects for update to authenticated
  using (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy screenshots_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 10. Admin overview view
create or replace view public.pj_admin_overview with (security_invoker = true) as
select
  (select count(*) from auth.users) as users,
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.subscriptions where status in ('active', 'trialing') and (current_period_end is null or current_period_end > now())) as active_pros,
  (select count(*) from public.trades) as trades,
  (select count(*) from public.journals) as journals,
  (select count(*) from public.analytics_events where kind = 'pageview' and created_at > now() - interval '7 days') as pageviews_7d,
  (select count(*) from public.analytics_events where kind = 'error' and created_at > now() - interval '7 days') as errors_7d;
revoke all on public.pj_admin_overview from public, anon, authenticated;
grant select on public.pj_admin_overview to service_role;
