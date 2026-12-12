begin;
select plan(9);

-- Fixtures (as postgres)
insert into auth.users (id) values
  ('dddddddd-0000-0000-0000-000000000001'),
  ('eeeeeeee-0000-0000-0000-000000000001');
insert into public.businesses (id, name, type) values
  ('dddddddd-1111-0000-0000-000000000001', 'Quota Gym', 'gym'),
  ('eeeeeeee-1111-0000-0000-000000000001', 'Other Gym', 'gym');
insert into public.business_users (business_id, user_id) values
  ('dddddddd-1111-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000001'),
  ('eeeeeeee-1111-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000001');

-- 199 plans: one short of the 200-plan limit
insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit)
select 'dddddddd-1111-0000-0000-000000000001', 'Plan ' || g, 'time', 100, 1, 'month' from generate_series(1, 199) g;

set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-0000-0000-0000-000000000001","role":"authenticated"}';

-- Per-business quota
select lives_ok($$insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit) values ('dddddddd-1111-0000-0000-000000000001','Plan 200','time',100,1,'month')$$, 'the 200th plan is allowed');
select throws_ok($$insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit) values ('dddddddd-1111-0000-0000-000000000001','Plan 201','time',100,1,'month')$$, 'P0001', null, 'the 201st plan is refused');

-- The real functions are not reachable as public RPCs; the wrappers are
select is((select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'renew_membership')::int, 1, 'one public renew_membership (the wrapper)');
select ok(not has_schema_privilege('anon', 'app_private', 'usage'), 'anon cannot use app_private');
select ok(not has_function_privilege('anon', 'public.renew_membership(uuid, uuid, date, date, int, text, date, text, uuid)', 'execute'), 'anon cannot call renew_membership');

-- Account deletion removes the business and the sign-in record, nothing else
select lives_ok($$select public.delete_business()$$, 'owner can delete their account');
reset role;
select is((select count(*) from auth.users where id = 'dddddddd-0000-0000-0000-000000000001')::int, 0, 'sign-in record deleted');
select is((select count(*) from public.plans where business_id = 'dddddddd-1111-0000-0000-000000000001')::int, 0, 'business data deleted');
select is((select count(*) from auth.users where id = 'eeeeeeee-0000-0000-0000-000000000001')::int, 1, 'other owners untouched');

select * from finish();
rollback;
