-- 0007: rename the trusted-write setting from `lekkaloop.trusted_write` to `duesly.trusted_write`
-- (the app was renamed from LekkaLoop to Duesly). Same logic as 0006, only the setting's name
-- changes. `create or replace` keeps each function's owner and grants, and the triggers keep
-- pointing at the same guard function.

create or replace function public.guard_trusted_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
     and coalesce(current_setting('duesly.trusted_write', true), '') <> 'on' then
    raise exception '% can only be changed through the app', tg_table_name using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create or replace function public.renew_membership(
  p_member_id uuid, p_plan_id uuid, p_start_date date, p_end_date date,
  p_amount_paise int, p_method text, p_paid_on date, p_note text, p_client_request_id uuid
) returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('duesly.trusted_write', 'on', true);
  return app_private.renew_membership(p_member_id, p_plan_id, p_start_date, p_end_date,
    p_amount_paise, p_method, p_paid_on, p_note, p_client_request_id);
end $$;

create or replace function public.record_payment_only(
  p_subscription_id uuid, p_amount_paise int, p_method text, p_paid_on date,
  p_note text, p_client_request_id uuid
) returns uuid language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('duesly.trusted_write', 'on', true);
  return app_private.record_payment_only(p_subscription_id, p_amount_paise, p_method, p_paid_on, p_note, p_client_request_id);
end $$;

create or replace function public.void_payment(p_payment_id uuid, p_reason text, p_cancel_subscription boolean)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('duesly.trusted_write', 'on', true);
  perform app_private.void_payment(p_payment_id, p_reason, p_cancel_subscription);
end $$;

create or replace function public.edit_subscription(
  p_subscription_id uuid, p_plan_id uuid, p_start_date date, p_end_date date, p_classes_used int
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('duesly.trusted_write', 'on', true);
  perform app_private.edit_subscription(p_subscription_id, p_plan_id, p_start_date, p_end_date, p_classes_used);
end $$;

create or replace function public.cancel_subscription(p_subscription_id uuid, p_reason text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('duesly.trusted_write', 'on', true);
  perform app_private.cancel_subscription(p_subscription_id, p_reason);
end $$;

create or replace function public.mark_attended(
  p_member_id uuid, p_subscription_id uuid, p_attended_on date,
  p_restart_start date, p_restart_end date
) returns uuid language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('duesly.trusted_write', 'on', true);
  return app_private.mark_attended(p_member_id, p_subscription_id, p_attended_on, p_restart_start, p_restart_end);
end $$;

create or replace function public.undo_attendance(p_attendance_id uuid, p_today date)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('duesly.trusted_write', 'on', true);
  perform app_private.undo_attendance(p_attendance_id, p_today);
end $$;

create or replace function public.import_members(p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  perform set_config('duesly.trusted_write', 'on', true);
  return app_private.import_members(p_rows);
end $$;
