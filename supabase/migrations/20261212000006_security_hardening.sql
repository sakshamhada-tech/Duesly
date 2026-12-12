-- 0006: security hardening (see docs/security/audit.md).
--
-- 1. Money and history tables (payments, subscriptions, attendance, audit_log) can only be
--    written through the app's database functions. RLS already keeps every business inside
--    its own rows; this also stops a signed-in owner from using the raw Data API to bypass
--    the functions' rules and audit trail (e.g. un-voiding a payment with no audit entry).
-- 2. Table privileges are cut down to what the app and functions actually use.
-- 3. Per-business quotas on members and plans, so one account cannot fill the shared database.
-- 4. Deleting an account also deletes its sign-in record (auth.users), not just the business.

-- ---------------------------------------------------------------------------
-- 1. Writes to money/history tables only via the app's functions
-- ---------------------------------------------------------------------------
-- The app's functions turn the `lekkaloop.trusted_write` setting on (below) for the rest of
-- their transaction. API clients cannot set it: PostgREST runs each request as a single
-- statement and offers no way to set a custom setting. Security-definer functions, migrations
-- and the seed run as the table owner, not as anon/authenticated, so they always pass.
create or replace function public.guard_trusted_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
     and coalesce(current_setting('lekkaloop.trusted_write', true), '') <> 'on' then
    raise exception '% can only be changed through the app', tg_table_name using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

revoke all on function public.guard_trusted_write() from public, anon, authenticated;

create trigger payments_trusted_write before insert or update or delete on public.payments
  for each row execute function public.guard_trusted_write();
create trigger subscriptions_trusted_write before insert or update or delete on public.subscriptions
  for each row execute function public.guard_trusted_write();
create trigger attendance_trusted_write before insert or update or delete on public.attendance
  for each row execute function public.guard_trusted_write();
create trigger audit_log_trusted_write before insert or update or delete on public.audit_log
  for each row execute function public.guard_trusted_write();

-- The real functions move to `app_private`, a schema the Data API does not expose, so they
-- cannot be called directly. Thin public wrappers with the same names and argument names
-- turn the trusted-write setting on and call them (RLS still applies: all are security
-- invoker). write_audit stays public and unwrapped: calling it directly through the API
-- hits the guard, so it cannot be used to forge audit entries.
create schema if not exists app_private;
revoke all on schema app_private from public, anon;
grant usage on schema app_private to authenticated;

alter function public.renew_membership(uuid, uuid, date, date, int, text, date, text, uuid) set schema app_private;
alter function public.record_payment_only(uuid, int, text, date, text, uuid) set schema app_private;
alter function public.void_payment(uuid, text, boolean) set schema app_private;
alter function public.edit_subscription(uuid, uuid, date, date, int) set schema app_private;
alter function public.cancel_subscription(uuid, text) set schema app_private;
alter function public.mark_attended(uuid, uuid, date, date, date) set schema app_private;
alter function public.undo_attendance(uuid, date) set schema app_private;
alter function public.import_members(jsonb) set schema app_private;

create function public.renew_membership(
  p_member_id uuid, p_plan_id uuid, p_start_date date, p_end_date date,
  p_amount_paise int, p_method text, p_paid_on date, p_note text, p_client_request_id uuid
) returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('lekkaloop.trusted_write', 'on', true);
  return app_private.renew_membership(p_member_id, p_plan_id, p_start_date, p_end_date,
    p_amount_paise, p_method, p_paid_on, p_note, p_client_request_id);
end $$;

create function public.record_payment_only(
  p_subscription_id uuid, p_amount_paise int, p_method text, p_paid_on date,
  p_note text, p_client_request_id uuid
) returns uuid language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('lekkaloop.trusted_write', 'on', true);
  return app_private.record_payment_only(p_subscription_id, p_amount_paise, p_method, p_paid_on, p_note, p_client_request_id);
end $$;

create function public.void_payment(p_payment_id uuid, p_reason text, p_cancel_subscription boolean)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('lekkaloop.trusted_write', 'on', true);
  perform app_private.void_payment(p_payment_id, p_reason, p_cancel_subscription);
end $$;

create function public.edit_subscription(
  p_subscription_id uuid, p_plan_id uuid, p_start_date date, p_end_date date, p_classes_used int
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('lekkaloop.trusted_write', 'on', true);
  perform app_private.edit_subscription(p_subscription_id, p_plan_id, p_start_date, p_end_date, p_classes_used);
end $$;

create function public.cancel_subscription(p_subscription_id uuid, p_reason text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('lekkaloop.trusted_write', 'on', true);
  perform app_private.cancel_subscription(p_subscription_id, p_reason);
end $$;

create function public.mark_attended(
  p_member_id uuid, p_subscription_id uuid, p_attended_on date,
  p_restart_start date, p_restart_end date
) returns uuid language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('lekkaloop.trusted_write', 'on', true);
  return app_private.mark_attended(p_member_id, p_subscription_id, p_attended_on, p_restart_start, p_restart_end);
end $$;

create function public.undo_attendance(p_attendance_id uuid, p_today date)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('lekkaloop.trusted_write', 'on', true);
  perform app_private.undo_attendance(p_attendance_id, p_today);
end $$;

create function public.import_members(p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('lekkaloop.trusted_write', 'on', true);
  return app_private.import_members(p_rows);
end $$;

-- Signed-in users only, for wrappers and the private functions they call.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace in ('public'::regnamespace, 'app_private'::regnamespace)
      and p.proname in ('renew_membership','record_payment_only','void_payment','edit_subscription',
        'cancel_subscription','mark_attended','undo_attendance','import_members')
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Least privilege for signed-in users (anon already has nothing)
-- ---------------------------------------------------------------------------
-- Nothing is ever hard-deleted by the app except attendance (undo, via its function).
revoke delete on public.members, public.plans, public.subscriptions, public.payments,
  public.reminder_log, public.audit_log, public.business_users from authenticated;
-- business_users rows are only created and removed by create_business/delete_business.
revoke insert, update on public.business_users from authenticated;
-- History is append-only.
revoke update on public.audit_log, public.reminder_log from authenticated;
-- (UPDATE stays on attendance: undo_attendance locks the row with SELECT ... FOR UPDATE,
-- which needs it. The trusted-write guard still blocks direct edits.)

-- ---------------------------------------------------------------------------
-- 3. Per-business quotas
-- ---------------------------------------------------------------------------
create or replace function public.enforce_business_quota()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit int := tg_argv[0]::int;
  v_count int;
begin
  -- serialise inserts per business so concurrent imports cannot overshoot the limit
  perform pg_advisory_xact_lock(hashtextextended(tg_table_name || ':' || new.business_id::text, 0));
  if tg_table_name = 'members' then
    select count(*) into v_count from public.members where business_id = new.business_id;
  else
    select count(*) into v_count from public.plans where business_id = new.business_id;
  end if;
  if v_count >= v_limit then
    raise exception 'limit of % % reached for this business', v_limit, tg_table_name using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_business_quota() from public, anon, authenticated;

create trigger members_quota before insert on public.members
  for each row execute function public.enforce_business_quota('10000');
create trigger plans_quota before insert on public.plans
  for each row execute function public.enforce_business_quota('200');

-- ---------------------------------------------------------------------------
-- 4. Account deletion removes the sign-in record too
-- ---------------------------------------------------------------------------
create or replace function public.delete_business() returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_biz uuid := public.my_business_id();
begin
  if v_uid is null or v_biz is null then
    raise exception 'no business for caller' using errcode = '42501';
  end if;
  delete from public.businesses where id = v_biz; -- cascades to every tenant table
  delete from public.business_users where user_id = v_uid;
  -- The Google sign-in record (email, name) and its sessions go too.
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_business() from public, anon;
grant execute on function public.delete_business() to authenticated;
