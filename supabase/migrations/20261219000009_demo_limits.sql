-- 0009: more limits for anonymous demos (from the pitch-kit security review).
--  * reset_demo_business is refused within 30 seconds of the caller's last demo, so one session
--    cannot loop resets to churn the database.
--  * demo businesses can hold at most 2000 rows each of payments, subscriptions, attendance,
--    reminder_log and audit_log. Real businesses are unaffected.

create or replace function public.reset_demo_business() returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_demo_caller();
begin
  if exists (
    select 1 from public.businesses b join public.business_users bu on bu.business_id = b.id
    where bu.user_id = v_uid and b.created_at > now() - interval '30 seconds'
  ) then
    raise exception 'demo was just reset, try again in a moment' using errcode = 'P0001';
  end if;
  -- Only a demo business is ever deleted here (cascades to every tenant table).
  delete from public.businesses b
  using public.business_users bu
  where bu.business_id = b.id and bu.user_id = v_uid and b.is_demo;
  delete from public.business_users bu where bu.user_id = v_uid;
  perform app_private.make_room_for_demo();
  return app_private.seed_demo_business(v_uid);
end;
$$;

create or replace function public.enforce_demo_row_cap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit int := tg_argv[0]::int;
  v_count int;
begin
  if not exists (select 1 from public.businesses b where b.id = new.business_id and b.is_demo) then
    return new; -- real businesses: no cap
  end if;
  perform pg_advisory_xact_lock(hashtextextended(tg_table_name || ':' || new.business_id::text, 0));
  execute format('select count(*) from public.%I where business_id = $1', tg_table_name)
    into v_count using new.business_id;
  if v_count >= v_limit then
    raise exception 'limit of % % reached for this demo', v_limit, tg_table_name using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_demo_row_cap() from public, anon, authenticated;

create trigger payments_demo_cap before insert on public.payments
  for each row execute function public.enforce_demo_row_cap('2000');
create trigger subscriptions_demo_cap before insert on public.subscriptions
  for each row execute function public.enforce_demo_row_cap('2000');
create trigger attendance_demo_cap before insert on public.attendance
  for each row execute function public.enforce_demo_row_cap('2000');
create trigger reminder_log_demo_cap before insert on public.reminder_log
  for each row execute function public.enforce_demo_row_cap('2000');
create trigger audit_log_demo_cap before insert on public.audit_log
  for each row execute function public.enforce_demo_row_cap('2000');
