-- Free plan: limits apply to new content only, never to what the user already owns.
-- 1. Restoring a backup upserts trades that still exist; they no longer count as new.
-- 2. After a downgrade, trades that already have a screenshot can still be edited.
create or replace function public.enforce_trade_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
  v_exists boolean := tg_op = 'UPDATE';
  v_screenshot text;
begin
  if tg_op = 'UPDATE' then
    v_screenshot := old.screenshot_path;
  end if;

  if auth.uid() is not null then
    if tg_op = 'INSERT' then
      new.created_at := now();
    else
      new.created_at := old.created_at;
    end if;
  end if;

  if not public.is_pro(new.owner_id) then
    if tg_op = 'INSERT' then
      perform pg_advisory_xact_lock(hashtextextended('plan_limit:' || new.owner_id::text, 0));
      -- An existing id means an upsert that ends as an update (or a primary key error).
      select true, t.screenshot_path into v_exists, v_screenshot
      from public.trades t
      where t.id = new.id and t.owner_id = new.owner_id;
      if v_exists is not true then
        select count(*) into v_count
        from public.trades
        where owner_id = new.owner_id
          and created_at >= date_trunc('month', now());
        if v_count >= 30 then
          raise exception 'plan_limit' using errcode = 'P0001';
        end if;
      end if;
    end if;
    if new.screenshot_path is not null and new.screenshot_path is distinct from v_screenshot then
      raise exception 'plan_limit' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
