-- mark_attended rejects a cancelled subscription (attendance must not count against a voided period).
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
    if v_sub.cancelled_at is not null then
      raise exception 'subscription is cancelled' using errcode = 'P0001';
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
