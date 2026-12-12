-- 0003: transactional functions, audit actor hardening, tier lock.

-- ---------------------------------------------------------------------------
-- Hardening: audit actor and businesses.tier
-- ---------------------------------------------------------------------------
alter table public.audit_log alter column actor_user_id set default auth.uid();

drop policy audit_log_insert on public.audit_log;
create policy audit_log_insert on public.audit_log
  for insert to authenticated
  with check (
    business_id = (select public.my_business_id())
    and actor_user_id = (select auth.uid())
  );

revoke update on public.businesses from authenticated, anon;
grant update (
  name, type, upi_id, remind_days_before, overdue_reminder_days, lapse_after_days,
  low_classes_threshold, template_expiring, template_overdue, template_low_classes
) on public.businesses to authenticated;

-- ---------------------------------------------------------------------------
-- Internal helper: audit row for the caller's business (security invoker; RLS applies)
-- ---------------------------------------------------------------------------
create or replace function public.write_audit(
  p_entity text, p_entity_id uuid, p_action text, p_before jsonb, p_after jsonb
) returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.audit_log (business_id, actor_user_id, entity, entity_id, action, before, after)
  values ((select public.my_business_id()), (select auth.uid()), p_entity, p_entity_id, p_action, p_before, p_after)
$$;

-- ---------------------------------------------------------------------------
-- create_business (security definer, keyed on auth.uid())
-- ---------------------------------------------------------------------------
create or replace function public.create_business(
  p_name text, p_type text, p_upi_id text, p_plans jsonb, p_templates jsonb
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_biz uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if exists (select 1 from public.business_users bu where bu.user_id = v_uid) then
    raise exception 'user already has a business' using errcode = 'P0001';
  end if;

  insert into public.businesses (name, type, upi_id, template_expiring, template_overdue, template_low_classes)
  values (
    p_name, p_type, nullif(btrim(p_upi_id), ''),
    p_templates->>'expiring', p_templates->>'overdue', p_templates->>'lowClasses'
  )
  returning id into v_biz;

  insert into public.business_users (business_id, user_id, role) values (v_biz, v_uid, 'owner');

  insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit, class_count)
  select v_biz, x.name, x.kind, x."pricePaise", x."durationValue", x."durationUnit", x."classCount"
  from jsonb_to_recordset(coalesce(p_plans, '[]'::jsonb)) as x(
    name text, kind text, "pricePaise" int, "durationValue" int, "durationUnit" text, "classCount" int
  );

  return v_biz;
end;
$$;

-- ---------------------------------------------------------------------------
-- renew_membership
-- ---------------------------------------------------------------------------
create or replace function public.renew_membership(
  p_member_id uuid, p_plan_id uuid, p_start_date date, p_end_date date,
  p_amount_paise int, p_method text, p_paid_on date, p_note text, p_client_request_id uuid
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_biz uuid := public.my_business_id();
  v_plan public.plans;
  v_sub public.subscriptions;
  v_pay public.payments;
begin
  if v_biz is null then
    raise exception 'no business for caller' using errcode = '42501';
  end if;

  if p_client_request_id is not null then
    -- serialise concurrent submits of the same request
    perform pg_advisory_xact_lock(hashtextextended(p_client_request_id::text, 0));
    select * into v_pay from public.payments where client_request_id = p_client_request_id;
    if found then
      return jsonb_build_object('subscription_id', v_pay.subscription_id, 'payment_id', v_pay.id);
    end if;
  end if;

  select * into v_plan from public.plans where id = p_plan_id;
  if not found then
    raise exception 'plan not found' using errcode = 'P0002';
  end if;
  perform 1 from public.members where id = p_member_id;
  if not found then
    raise exception 'member not found' using errcode = 'P0002';
  end if;

  begin
    insert into public.subscriptions (
      business_id, member_id, plan_id, plan_name, kind, price_paise, classes_total, start_date, end_date
    ) values (
      v_biz, p_member_id, v_plan.id, v_plan.name, v_plan.kind, v_plan.price_paise,
      case when v_plan.kind = 'class_pack' then v_plan.class_count end, p_start_date, p_end_date
    ) returning * into v_sub;

    insert into public.payments (
      business_id, member_id, subscription_id, amount_paise, method, paid_on, note, client_request_id
    ) values (
      v_biz, p_member_id, v_sub.id, p_amount_paise, p_method, p_paid_on, p_note, p_client_request_id
    )
    on conflict (client_request_id) do nothing
    returning * into v_pay;

    if v_pay.id is null then
      raise exception 'duplicate request' using errcode = 'RN001';
    end if;
  exception when sqlstate 'RN001' then
    -- lost a race: the subtransaction rolled the new subscription back; return the winner
    select * into v_pay from public.payments where client_request_id = p_client_request_id;
    if not found then
      raise exception 'client_request_id already used' using errcode = '23505';
    end if;
    return jsonb_build_object('subscription_id', v_pay.subscription_id, 'payment_id', v_pay.id);
  end;

  perform public.write_audit('subscription', v_sub.id, 'create', null, to_jsonb(v_sub));
  perform public.write_audit('payment', v_pay.id, 'create', null, to_jsonb(v_pay));

  return jsonb_build_object('subscription_id', v_sub.id, 'payment_id', v_pay.id);
end;
$$;

-- ---------------------------------------------------------------------------
-- record_payment_only
-- ---------------------------------------------------------------------------
create or replace function public.record_payment_only(
  p_subscription_id uuid, p_amount_paise int, p_method text, p_paid_on date,
  p_note text, p_client_request_id uuid
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_biz uuid := public.my_business_id();
  v_sub public.subscriptions;
  v_pay public.payments;
begin
  if v_biz is null then
    raise exception 'no business for caller' using errcode = '42501';
  end if;

  if p_client_request_id is not null then
    perform pg_advisory_xact_lock(hashtextextended(p_client_request_id::text, 0));
    select * into v_pay from public.payments where client_request_id = p_client_request_id;
    if found then
      return v_pay.id;
    end if;
  end if;

  select * into v_sub from public.subscriptions where id = p_subscription_id;
  if not found then
    raise exception 'subscription not found' using errcode = 'P0002';
  end if;

  insert into public.payments (
    business_id, member_id, subscription_id, amount_paise, method, paid_on, note, client_request_id
  ) values (
    v_biz, v_sub.member_id, v_sub.id, p_amount_paise, p_method, p_paid_on, p_note, p_client_request_id
  )
  on conflict (client_request_id) do nothing
  returning * into v_pay;

  if v_pay.id is null then
    select * into v_pay from public.payments where client_request_id = p_client_request_id;
    if not found then
      raise exception 'client_request_id already used' using errcode = '23505';
    end if;
    return v_pay.id;
  end if;

  perform public.write_audit('payment', v_pay.id, 'create', null, to_jsonb(v_pay));
  return v_pay.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- void_payment
-- ---------------------------------------------------------------------------
create or replace function public.void_payment(
  p_payment_id uuid, p_reason text, p_cancel_subscription boolean
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old public.payments;
  v_new public.payments;
  v_sub_old public.subscriptions;
  v_sub_new public.subscriptions;
begin
  select * into v_old from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'payment not found' using errcode = 'P0002';
  end if;
  if v_old.voided_at is not null then
    return; -- already voided: idempotent
  end if;

  update public.payments set voided_at = now(), void_reason = p_reason
  where id = p_payment_id returning * into v_new;
  perform public.write_audit('payment', v_new.id, 'void', to_jsonb(v_old), to_jsonb(v_new));

  if coalesce(p_cancel_subscription, false) then
    select * into v_sub_old from public.subscriptions where id = v_old.subscription_id for update;
    if found and v_sub_old.cancelled_at is null then
      update public.subscriptions
      set cancelled_at = now(), cancel_reason = coalesce(nullif(btrim(p_reason), ''), 'Payment voided')
      where id = v_sub_old.id returning * into v_sub_new;
      perform public.write_audit('subscription', v_sub_new.id, 'cancel', to_jsonb(v_sub_old), to_jsonb(v_sub_new));
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- edit_subscription
-- ---------------------------------------------------------------------------
create or replace function public.edit_subscription(
  p_subscription_id uuid, p_plan_id uuid, p_start_date date, p_end_date date, p_classes_used int
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old public.subscriptions;
  v_new public.subscriptions;
  v_plan public.plans;
  v_used int;
begin
  select * into v_old from public.subscriptions where id = p_subscription_id for update;
  if not found then
    raise exception 'subscription not found' using errcode = 'P0002';
  end if;

  v_new := v_old;
  if p_plan_id is not null and p_plan_id <> v_old.plan_id then
    select * into v_plan from public.plans where id = p_plan_id;
    if not found then
      raise exception 'plan not found' using errcode = 'P0002';
    end if;
    v_new.plan_id := v_plan.id;
    v_new.plan_name := v_plan.name;
    v_new.kind := v_plan.kind;
    v_new.price_paise := v_plan.price_paise;
    v_new.classes_total := case when v_plan.kind = 'class_pack' then v_plan.class_count end;
  end if;
  v_new.start_date := coalesce(p_start_date, v_old.start_date);
  v_new.end_date := coalesce(p_end_date, v_old.end_date);
  v_used := coalesce(p_classes_used, v_old.classes_used);

  if v_new.kind = 'class_pack' and v_used >= v_new.classes_total then
    v_new.exhausted_on := coalesce(v_old.exhausted_on, (now() at time zone 'Asia/Kolkata')::date);
  else
    v_new.exhausted_on := null;
  end if;

  update public.subscriptions
  set plan_id = v_new.plan_id, plan_name = v_new.plan_name, kind = v_new.kind,
      price_paise = v_new.price_paise, classes_total = v_new.classes_total,
      start_date = v_new.start_date, end_date = v_new.end_date,
      classes_used = v_used, exhausted_on = v_new.exhausted_on
  where id = v_old.id
  returning * into v_new;

  perform public.write_audit('subscription', v_new.id, 'edit', to_jsonb(v_old), to_jsonb(v_new));
end;
$$;

-- ---------------------------------------------------------------------------
-- cancel_subscription
-- ---------------------------------------------------------------------------
create or replace function public.cancel_subscription(p_subscription_id uuid, p_reason text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old public.subscriptions;
  v_new public.subscriptions;
begin
  select * into v_old from public.subscriptions where id = p_subscription_id for update;
  if not found then
    raise exception 'subscription not found' using errcode = 'P0002';
  end if;
  if v_old.cancelled_at is not null then
    return;
  end if;
  update public.subscriptions set cancelled_at = now(), cancel_reason = p_reason
  where id = v_old.id returning * into v_new;
  perform public.write_audit('subscription', v_new.id, 'cancel', to_jsonb(v_old), to_jsonb(v_new));
end;
$$;

-- ---------------------------------------------------------------------------
-- mark_attended / undo_attendance
-- ---------------------------------------------------------------------------
create or replace function public.mark_attended(
  p_member_id uuid, p_subscription_id uuid, p_attended_on date,
  p_restart_start date, p_restart_end date
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_biz uuid := public.my_business_id();
  v_sub public.subscriptions;
  v_new public.subscriptions;
  v_att uuid;
  v_used int;
begin
  if v_biz is null then
    raise exception 'no business for caller' using errcode = '42501';
  end if;
  if (p_restart_start is null) <> (p_restart_end is null) then
    raise exception 'restart start and end must be given together' using errcode = '22023';
  end if;

  if p_subscription_id is not null then
    select * into v_sub from public.subscriptions
    where id = p_subscription_id and member_id = p_member_id for update;
    if not found then
      raise exception 'subscription not found' using errcode = 'P0002';
    end if;
  end if;

  insert into public.attendance (business_id, member_id, subscription_id, attended_on)
  values (v_biz, p_member_id, p_subscription_id, p_attended_on)
  on conflict (member_id, attended_on) do nothing
  returning id into v_att;

  if v_att is null then
    select id into v_att from public.attendance
    where member_id = p_member_id and attended_on = p_attended_on;
    if v_att is null then
      raise exception 'member not found' using errcode = 'P0002';
    end if;
    return v_att; -- already marked: change nothing
  end if;

  if p_subscription_id is not null then
    v_new := v_sub;
    if p_restart_start is not null then
      v_new.start_date := p_restart_start;
      v_new.end_date := p_restart_end;
    end if;
    if v_sub.kind = 'class_pack' then
      v_used := v_sub.classes_used + 1;
      v_new.classes_used := v_used;
      if v_used >= v_sub.classes_total and v_sub.exhausted_on is null then
        v_new.exhausted_on := p_attended_on;
      end if;
    end if;

    if v_new is distinct from v_sub then
      update public.subscriptions
      set start_date = v_new.start_date, end_date = v_new.end_date,
          classes_used = v_new.classes_used, exhausted_on = v_new.exhausted_on
      where id = v_sub.id;
      select * into v_new from public.subscriptions where id = v_sub.id;
      perform public.write_audit('subscription', v_sub.id, 'edit', to_jsonb(v_sub), to_jsonb(v_new));
    end if;
  end if;

  return v_att;
end;
$$;

create or replace function public.undo_attendance(p_attendance_id uuid, p_today date)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_att public.attendance;
  v_sub public.subscriptions;
  v_new public.subscriptions;
begin
  select * into v_att from public.attendance where id = p_attendance_id for update;
  if not found then
    raise exception 'attendance not found' using errcode = 'P0002';
  end if;
  if (v_att.created_at at time zone 'Asia/Kolkata')::date <> p_today then
    raise exception 'attendance can only be undone on the same day' using errcode = 'P0001';
  end if;

  if v_att.subscription_id is not null then
    select * into v_sub from public.subscriptions where id = v_att.subscription_id for update;
    if found and v_sub.kind = 'class_pack' and v_sub.classes_used > 0 then
      update public.subscriptions
      set classes_used = classes_used - 1,
          exhausted_on = case when classes_used - 1 < classes_total then null else exhausted_on end
      where id = v_sub.id
      returning * into v_new;
      perform public.write_audit('subscription', v_sub.id, 'edit', to_jsonb(v_sub), to_jsonb(v_new));
    end if;
  end if;

  delete from public.attendance where id = v_att.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- import_members
-- ---------------------------------------------------------------------------
create or replace function public.import_members(p_rows jsonb) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_biz uuid := public.my_business_id();
  v_row jsonb;
  v_member public.members;
  v_plan public.plans;
  v_sub public.subscriptions;
  v_created int := 0;
  v_skipped int := 0;
  v_start date;
  v_end date;
  v_used int;
begin
  if v_biz is null then
    raise exception 'no business for caller' using errcode = '42501';
  end if;

  for v_row in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    if coalesce((v_row->>'ok')::boolean, false) is not true or v_row->'member' is null then
      v_skipped := v_skipped + 1;
      continue;
    end if;

    v_member := null;
    v_start := (v_row->'subscription'->>'startDate')::date;
    insert into public.members (business_id, name, phone_e164, joined_on)
    values (
      v_biz, v_row->'member'->>'name', v_row->'member'->>'phoneE164',
      coalesce(v_start, (now() at time zone 'Asia/Kolkata')::date)
    )
    on conflict (business_id, phone_e164) do nothing
    returning * into v_member;

    if v_member.id is null then
      v_skipped := v_skipped + 1;
      continue;
    end if;
    v_created := v_created + 1;
    perform public.write_audit('member', v_member.id, 'create', null, jsonb_build_object('source', 'import'));

    if v_row->'subscription' is not null then
      select * into v_plan from public.plans where id = (v_row->'subscription'->>'planId')::uuid;
      if not found then
        raise exception 'plan not found for import row %', v_row->>'rowIndex' using errcode = 'P0002';
      end if;
      v_end := (v_row->'subscription'->>'endDate')::date;
      v_used := coalesce((v_row->'subscription'->>'classesUsed')::int, 0);
      insert into public.subscriptions (
        business_id, member_id, plan_id, plan_name, kind, price_paise, classes_total,
        classes_used, start_date, end_date, exhausted_on
      ) values (
        v_biz, v_member.id, v_plan.id, v_plan.name, v_plan.kind, v_plan.price_paise,
        case when v_plan.kind = 'class_pack' then v_plan.class_count end,
        case when v_plan.kind = 'class_pack' then v_used else 0 end,
        v_start, v_end,
        case when v_plan.kind = 'class_pack' and v_used >= v_plan.class_count
             then least(v_end, (now() at time zone 'Asia/Kolkata')::date) end
      ) returning * into v_sub;
      perform public.write_audit('subscription', v_sub.id, 'create', null, to_jsonb(v_sub));
    end if;
  end loop;

  return jsonb_build_object('created', v_created, 'skipped', v_skipped);
end;
$$;

-- ---------------------------------------------------------------------------
-- erase_member (security definer; scoped to caller's business)
-- ---------------------------------------------------------------------------
create or replace function public.erase_member(p_member_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_biz uuid := public.my_business_id();
begin
  if v_biz is null then
    raise exception 'no business for caller' using errcode = '42501';
  end if;
  perform 1 from public.members where id = p_member_id and business_id = v_biz for update;
  if not found then
    raise exception 'member not found' using errcode = 'P0002';
  end if;

  update public.members
  set name = 'Erased member', phone_e164 = null, notes = null,
      archived_at = coalesce(archived_at, now())
  where id = p_member_id and business_id = v_biz;

  delete from public.attendance where member_id = p_member_id and business_id = v_biz;
  delete from public.reminder_log where member_id = p_member_id and business_id = v_biz;

  -- free-text fields on kept payments/subscriptions may name people
  update public.payments set note = null, void_reason = null
  where member_id = p_member_id and business_id = v_biz;
  update public.subscriptions set cancel_reason = null
  where member_id = p_member_id and business_id = v_biz;
  update public.audit_log
  set before = before - 'note' - 'void_reason' - 'cancel_reason',
      after = after - 'note' - 'void_reason' - 'cancel_reason'
  where business_id = v_biz
    and ((entity = 'payment' and entity_id in (select id from public.payments where member_id = p_member_id and business_id = v_biz))
      or (entity = 'subscription' and entity_id in (select id from public.subscriptions where member_id = p_member_id and business_id = v_biz)));

  -- earlier audit rows about this member may carry personal data: blank them
  update public.audit_log set before = null, after = null
  where business_id = v_biz and entity = 'member' and entity_id = p_member_id;

  insert into public.audit_log (business_id, actor_user_id, entity, entity_id, action, before, after)
  values (v_biz, auth.uid(), 'member', p_member_id, 'erase', jsonb_build_object('erased', true), null);
end;
$$;

-- ---------------------------------------------------------------------------
-- delete_business (security definer; scoped to caller's business)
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
end;
$$;

-- ---------------------------------------------------------------------------
-- Execute privileges: signed-in users only
-- ---------------------------------------------------------------------------
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('write_audit','create_business','renew_membership','record_payment_only',
        'void_payment','edit_subscription','cancel_subscription','mark_attended',
        'undo_attendance','import_members','erase_member','delete_business')
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
