-- Close two ways around the Free plan limits.
-- The advisory locks serialize concurrent requests of one user, which could otherwise
-- each read the same count and all pass.

-- 1. Unarchiving a journal now counts against the limit, like creating one.
--    Other updates (rename, archive) stay allowed for users over the limit after a downgrade.
create or replace function public.enforce_journal_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
begin
  if tg_op = 'UPDATE' and old.archived = false then
    return new;
  end if;
  if new.archived = false and not public.is_pro(new.owner_id) then
    perform pg_advisory_xact_lock(hashtextextended('plan_limit:' || new.owner_id::text, 0));
    select count(*) into v_count
    from public.journals
    where owner_id = new.owner_id and archived = false and id <> new.id;
    if v_count >= 1 then
      raise exception 'plan_limit' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists journals_enforce_limit on public.journals;
create trigger journals_enforce_limit before insert or update on public.journals
  for each row execute function public.enforce_journal_limit();

-- 2. The monthly trade count relies on created_at, so users can no longer choose it.
--    Requests without a user (service role, SQL console) keep the value they provide.
create or replace function public.enforce_trade_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
begin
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
