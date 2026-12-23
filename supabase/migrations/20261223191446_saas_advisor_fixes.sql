-- Make my_plan and is_pro_self security invoker (authenticated has SELECT on app_config, own subscriptions/journals/trades)
create or replace function public.is_pro_self()
returns boolean language sql stable security invoker set search_path = '' as $$
  select case
    when coalesce((select (value)::boolean from public.app_config where key = 'billing_enabled'), false) = false
      then true
    when auth.uid() is null
      then false
    else exists (
      select 1 from public.subscriptions s
      where s.owner_id = auth.uid()
        and s.status in ('active', 'trialing')
        and (s.current_period_end is null or s.current_period_end > now())
    )
  end;
$$;

create or replace function public.my_plan()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'pro', public.is_pro_self(),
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

-- Guard storage.objects policies against anonymous JWTs
drop policy if exists screenshots_select_own on storage.objects;
drop policy if exists screenshots_insert_own on storage.objects;
drop policy if exists screenshots_update_own on storage.objects;
drop policy if exists screenshots_delete_own on storage.objects;

create policy screenshots_select_own on storage.objects for select to authenticated
  using (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);
create policy screenshots_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false and public.is_pro_self());
create policy screenshots_update_own on storage.objects for update to authenticated
  using (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false)
  with check (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);
create policy screenshots_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'screenshots' and (storage.foldername(name))[1] = (select auth.uid())::text and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

-- Guard pj_help answer policy against anonymous JWTs (table remains revoked from authenticated/anon)
drop policy if exists answer on public.pj_help;
create policy answer on public.pj_help for update to authenticated
  using (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false and exists (select 1 from public.pj_staff s where s.owner_id = (select auth.uid())))
  with check (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false and exists (select 1 from public.pj_staff s where s.owner_id = (select auth.uid())));
