-- 0011: serialise each demo visitor's own demo actions.
-- Several tabs pressing "Reset demo" at the same moment could all pass the 30-second check before
-- any of them committed, so the limit did not hold and old demos were left without an owner.
-- A per-visitor transaction lock, taken before the global demo lock (always in that order, so the
-- two locks cannot deadlock), makes simultaneous presses run one after another.

create or replace function app_private.lock_demo_caller(p_uid uuid) returns void
language sql
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtextextended('duesly:demo-user:' || p_uid::text, 0));
$$;

revoke all on function app_private.lock_demo_caller(uuid) from public, anon, authenticated;

create or replace function public.create_demo_business() returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_demo_caller();
  v_biz uuid;
begin
  perform app_private.lock_demo_caller(v_uid);
  select bu.business_id into v_biz from public.business_users bu where bu.user_id = v_uid limit 1;
  if v_biz is not null then
    return v_biz;
  end if;
  perform app_private.make_room_for_demo();
  return app_private.seed_demo_business(v_uid);
end;
$$;

-- Same as 0010, with the per-visitor lock first.
create or replace function public.reset_demo_business() returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_demo_caller();
  v_phone text;
  v_biz uuid;
begin
  perform app_private.lock_demo_caller(v_uid);
  if exists (
    select 1 from public.businesses b join public.business_users bu on bu.business_id = b.id
    where bu.user_id = v_uid and b.created_at > now() - interval '30 seconds'
  ) then
    raise exception 'demo was just reset, try again in a moment' using errcode = 'P0001';
  end if;
  select b.demo_phone_e164 into v_phone
  from public.businesses b join public.business_users bu on bu.business_id = b.id
  where bu.user_id = v_uid and b.is_demo;
  -- Only a demo business is ever deleted here (cascades to every tenant table).
  delete from public.businesses b
  using public.business_users bu
  where bu.business_id = b.id and bu.user_id = v_uid and b.is_demo;
  delete from public.business_users bu where bu.user_id = v_uid;
  perform app_private.make_room_for_demo();
  v_biz := app_private.seed_demo_business(v_uid);
  update public.businesses set demo_phone_e164 = v_phone where id = v_biz;
  return v_biz;
end;
$$;

revoke all on function public.create_demo_business() from public, anon;
grant execute on function public.create_demo_business() to authenticated;
revoke all on function public.reset_demo_business() from public, anon;
grant execute on function public.reset_demo_business() to authenticated;
