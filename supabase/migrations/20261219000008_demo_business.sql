-- 0008: a resettable demo gym for visitors who tap "Try a demo" (Supabase anonymous sign-in).
--
-- Safety rules:
--  * Only anonymous callers can create or reset a demo; real owners get 42501.
--  * Anonymous callers can never create a real business (create_business refuses them).
--  * businesses.is_demo is not in the client update grant, so it cannot be flipped.
--  * Demos and their anonymous sign-in records are deleted after 24 hours.
--  * At most 500 demos exist at once; a demo holds at most 200 members and 20 plans.

alter table public.businesses add column is_demo boolean not null default false;

create index businesses_demo_created_idx on public.businesses (created_at) where is_demo;

-- ---------------------------------------------------------------------------
-- Smaller quotas for demo businesses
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
  if exists (select 1 from public.businesses b where b.id = new.business_id and b.is_demo) then
    v_limit := least(v_limit, case when tg_table_name = 'members' then 200 else 20 end);
  end if;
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

-- ---------------------------------------------------------------------------
-- Real businesses are for real (non-anonymous) sign-ins only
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
  if coalesce((auth.jwt()->>'is_anonymous')::boolean, false)
     or exists (select 1 from auth.users u where u.id = v_uid and u.is_anonymous) then
    raise exception 'sign in to create a business' using errcode = '42501';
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
-- Seeding (private)
-- ---------------------------------------------------------------------------
create or replace function app_private.seed_demo_business(p_uid uuid) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_biz uuid;
  v_monthly uuid;
  v_quarterly uuid;
  v_pack uuid;
  v_names text[] := array[
    'Aarav Sharma', 'Priya Nair', 'Rohan Gupta', 'Ananya Reddy', 'Vikram Singh',
    'Sneha Patil', 'Arjun Mehta', 'Kavya Iyer', 'Rahul Verma', 'Divya Rao',
    'Karan Malhotra', 'Pooja Desai', 'Aditya Kulkarni', 'Meera Joshi', 'Siddharth Jain',
    'Neha Kapoor', 'Manish Yadav', 'Ritu Agarwal', 'Harsh Chauhan', 'Isha Bhat',
    'Nikhil Shetty', 'Shreya Menon', 'Amit Pandey', 'Tanvi Hegde', 'Varun Saxena',
    'Lakshmi Gowda', 'Deepak Mishra', 'Anjali Pillai', 'Suresh Kumar', 'Bhavna Thakur',
    'Gaurav Bansal', 'Nandini Murthy', 'Yash Tiwari', 'Swati Kamath', 'Rajesh Naidu',
    'Aishwarya Das', 'Pranav Bose', 'Komal Arora', 'Abhishek Rathore', 'Sanjana Shenoy'
  ];
  i int;
  v_member uuid;
  v_sub uuid;
  v_plan uuid;
  v_plan_name text;
  v_kind text;
  v_price int;
  v_months int;
  v_total int;
  v_used int;
  v_end date;
  v_start date;
begin
  insert into public.businesses (name, type, is_demo) values ('FitZone Gym (demo)', 'gym', true)
  returning id into v_biz;
  insert into public.business_users (business_id, user_id, role) values (v_biz, p_uid, 'owner');

  insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit)
  values (v_biz, 'Monthly', 'time', 150000, 1, 'month') returning id into v_monthly;
  insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit)
  values (v_biz, 'Quarterly', 'time', 400000, 3, 'month') returning id into v_quarterly;
  insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit, class_count)
  values (v_biz, '10-class pack', 'class_pack', 200000, 2, 'month', 10) returning id into v_pack;

  for i in 1..40 loop
    -- 1-6 overdue, 7-14 due within 3 days, 15-18 lapsed, 19-40 active
    v_end := case
      when i <= 6 then v_today - i
      when i <= 14 then v_today + ((i - 7) % 4)
      when i <= 18 then v_today - (10 + (i - 15) * 10)
      else v_today + 5 + ((i - 19) * 55) / 21
    end;

    if i between 19 and 21 then
      v_plan := v_pack; v_plan_name := '10-class pack'; v_kind := 'class_pack';
      v_price := 200000; v_months := 2; v_total := 10; v_used := 2 * (i - 18);
    elsif i % 5 = 0 then
      v_plan := v_quarterly; v_plan_name := 'Quarterly'; v_kind := 'time';
      v_price := 400000; v_months := 3; v_total := null; v_used := 0;
    else
      v_plan := v_monthly; v_plan_name := 'Monthly'; v_kind := 'time';
      v_price := 150000; v_months := 1; v_total := null; v_used := 0;
    end if;
    v_start := ((v_end + 1) - make_interval(months => v_months))::date;

    insert into public.members (business_id, name, phone_e164, joined_on)
    values (v_biz, v_names[i], '+91900000' || lpad(i::text, 4, '0'), v_start)
    returning id into v_member;

    insert into public.subscriptions
      (business_id, member_id, plan_id, plan_name, kind, price_paise, classes_total, classes_used, start_date, end_date)
    values (v_biz, v_member, v_plan, v_plan_name, v_kind, v_price, v_total, v_used, v_start, v_end)
    returning id into v_sub;

    insert into public.payments (business_id, member_id, subscription_id, amount_paise, method, paid_on)
    values (v_biz, v_member, v_sub, v_price, case when i % 2 = 0 then 'upi' else 'cash' end, v_start);

    if i between 22 and 31 then
      insert into public.attendance (business_id, member_id, subscription_id, attended_on)
      values (v_biz, v_member, v_sub, v_today - (i % 7));
    end if;
  end loop;

  return v_biz;
end;
$$;

revoke all on function app_private.seed_demo_business(uuid) from public, anon, authenticated;

-- Caller must be a signed-in anonymous (demo) user.
create or replace function app_private.require_demo_caller() returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null
     or not coalesce((auth.jwt()->>'is_anonymous')::boolean, false)
     or not exists (select 1 from auth.users u where u.id = v_uid and u.is_anonymous) then
    raise exception 'demo is only for visitors who are not signed in' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

revoke all on function app_private.require_demo_caller() from public, anon, authenticated;

-- Deletes expired demos and anonymous sign-ins, then enforces the live-demo cap.
create or replace function app_private.make_room_for_demo() returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('duesly:demo', 0));
  delete from public.businesses b
  where b.is_demo
    and (b.created_at < now() - interval '24 hours'
         or not exists (select 1 from public.business_users bu where bu.business_id = b.id));
  delete from auth.users u where u.is_anonymous and u.created_at < now() - interval '24 hours';
  if (select count(*) from public.businesses b where b.is_demo) >= 500 then
    raise exception 'demo is busy, try again later' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function app_private.make_room_for_demo() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Public entry points
-- ---------------------------------------------------------------------------
create or replace function public.create_demo_business() returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_demo_caller();
  v_biz uuid;
begin
  select bu.business_id into v_biz from public.business_users bu where bu.user_id = v_uid limit 1;
  if v_biz is not null then
    return v_biz;
  end if;
  perform app_private.make_room_for_demo();
  return app_private.seed_demo_business(v_uid);
end;
$$;

create or replace function public.reset_demo_business() returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_demo_caller();
begin
  -- Only a demo business is ever deleted here (cascades to every tenant table).
  delete from public.businesses b
  using public.business_users bu
  where bu.business_id = b.id and bu.user_id = v_uid and b.is_demo;
  delete from public.business_users bu where bu.user_id = v_uid;
  perform app_private.make_room_for_demo();
  return app_private.seed_demo_business(v_uid);
end;
$$;

revoke all on function public.create_demo_business() from public, anon;
revoke all on function public.reset_demo_business() from public, anon;
grant execute on function public.create_demo_business() to authenticated;
grant execute on function public.reset_demo_business() to authenticated;
