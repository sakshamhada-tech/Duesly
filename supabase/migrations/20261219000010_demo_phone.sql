-- 0010: demo visitors can send the demo's reminders to their own WhatsApp.
-- The visitor's number is stored on their demo business only, set through set_demo_phone (demo
-- callers only, Indian mobiles only), and kept when the demo is reset. Sample members' numbers
-- are still never used in links.

alter table public.businesses
  add column demo_phone_e164 text
  check (demo_phone_e164 is null or (is_demo and demo_phone_e164 ~ '^\+91[6-9][0-9]{9}$'));

create or replace function public.set_demo_phone(p_phone text) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_demo_caller();
  v_phone text := nullif(btrim(p_phone), '');
begin
  if v_phone is not null and v_phone !~ '^\+91[6-9][0-9]{9}$' then
    raise exception 'not an Indian mobile number' using errcode = '22023';
  end if;
  update public.businesses b set demo_phone_e164 = v_phone
  from public.business_users bu
  where bu.business_id = b.id and bu.user_id = v_uid and b.is_demo;
end;
$$;

revoke all on function public.set_demo_phone(text) from public, anon;
grant execute on function public.set_demo_phone(text) to authenticated;

-- Same as 0009, but the visitor's own number carries over to the fresh demo.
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
