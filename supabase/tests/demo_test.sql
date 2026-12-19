begin;
select plan(28);

-- Fixtures (as postgres)
insert into auth.users (id, is_anonymous) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', false),  -- real owner
  ('dddddddd-0000-0000-0000-00000000000a', true),   -- demo visitor A
  ('dddddddd-0000-0000-0000-00000000000b', true),   -- demo visitor B
  ('dddddddd-0000-0000-0000-00000000000c', true),   -- demo visitor C
  ('dddddddd-0000-0000-0000-0000000000a1', true);   -- old visitor
update auth.users set created_at = now() - interval '2 days' where id = 'dddddddd-0000-0000-0000-0000000000a1';

insert into public.businesses (id, name, type) values ('aaaaaaaa-1111-0000-0000-00000000000a', 'Real Gym', 'gym');
insert into public.business_users (business_id, user_id) values ('aaaaaaaa-1111-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-00000000000a');
insert into public.plans (id, business_id, name, kind, price_paise, duration_value, duration_unit) values
  ('aaaaaaaa-2222-0000-0000-00000000000a', 'aaaaaaaa-1111-0000-0000-00000000000a', 'Monthly', 'time', 100000, 1, 'month');
insert into public.members (id, business_id, name, phone_e164, joined_on) values
  ('aaaaaaaa-3333-0000-0000-00000000000a', 'aaaaaaaa-1111-0000-0000-00000000000a', 'Real Member', '+919800000001', current_date);
insert into public.subscriptions (business_id, member_id, plan_id, plan_name, kind, price_paise, start_date, end_date) values
  ('aaaaaaaa-1111-0000-0000-00000000000a', 'aaaaaaaa-3333-0000-0000-00000000000a', 'aaaaaaaa-2222-0000-0000-00000000000a', 'Monthly', 'time', 100000, current_date, current_date + 30);
-- an old real business and an old demo business
insert into public.businesses (id, name, type, created_at) values ('aaaaaaaa-1111-0000-0000-0000000000a2', 'Old Real', 'gym', now() - interval '2 days');
insert into public.businesses (id, name, type, is_demo, created_at) values ('dddddddd-1111-0000-0000-0000000000a1', 'Old Demo', 'gym', true, now() - interval '2 days');
insert into public.business_users (business_id, user_id) values ('dddddddd-1111-0000-0000-0000000000a1', 'dddddddd-0000-0000-0000-0000000000a1');

create temp table ids (k text primary key, v uuid);
grant all on ids to authenticated;

-- Real owner is refused
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}';
select throws_ok($$select public.create_demo_business()$$, '42501', null, 'real owner cannot create a demo');
select throws_ok($$select public.reset_demo_business()$$, '42501', null, 'real owner cannot reset');
select throws_ok($$update public.businesses set is_demo = true$$, '42501', null, 'client cannot set is_demo');

-- Visitor A
set local request.jwt.claims = '{"sub":"dddddddd-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":true}';
insert into ids values ('a', public.create_demo_business());
select isnt((select v from ids where k = 'a'), null, 'demo created');
select is((select public.create_demo_business()), (select v from ids where k = 'a'), 'second call returns the same demo');
select is((select count(*)::int from public.members), 40, 'A sees its 40 members');
select throws_ok($$select public.create_business('Real','gym',null,'[]'::jsonb,'{}'::jsonb)$$, '42501', null, 'anonymous user cannot create a real business');

-- Visitor B gets a separate demo
set local request.jwt.claims = '{"sub":"dddddddd-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":true}';
insert into ids values ('b', public.create_demo_business());
select isnt((select v from ids where k = 'b'), (select v from ids where k = 'a'), 'B gets its own demo');
select is((select count(*)::int from public.members), 40, 'B sees only its own 40 members');

reset role;
set local request.jwt.claims = '';

-- Shape of A's demo (as postgres)
select is((select is_demo from public.businesses where id = (select v from ids where k = 'a')), true, 'flagged as demo');
select is((select name from public.businesses where id = (select v from ids where k = 'a')), 'FitZone Gym (demo)', 'demo name');
select is((select count(*)::int from public.plans where business_id = (select v from ids where k = 'a')), 3, '3 plans');
select is((select count(*)::int from public.subscriptions where business_id = (select v from ids where k = 'a')), 40, '40 subscriptions');
select is((select count(*)::int from public.payments where business_id = (select v from ids where k = 'a')), 40, '40 payments');
select is((select count(*)::int from public.subscriptions where business_id = (select v from ids where k = 'a')
  and end_date between (now() at time zone 'Asia/Kolkata')::date - 6 and (now() at time zone 'Asia/Kolkata')::date - 1), 6, '6 overdue');
select is((select count(*)::int from public.subscriptions where business_id = (select v from ids where k = 'a')
  and end_date between (now() at time zone 'Asia/Kolkata')::date and (now() at time zone 'Asia/Kolkata')::date + 3), 8, '8 due soon');
select is((select count(*)::int from public.subscriptions where business_id = (select v from ids where k = 'a')
  and end_date between (now() at time zone 'Asia/Kolkata')::date - 40 and (now() at time zone 'Asia/Kolkata')::date - 10), 4, '4 lapsed');

-- Cleanup ran when A/B started: old demo and its anonymous user are gone, old real business stays
select is((select count(*)::int from public.businesses where id = 'dddddddd-1111-0000-0000-0000000000a1'), 0, 'old demo cleaned up');
select is((select count(*)::int from auth.users where id = 'dddddddd-0000-0000-0000-0000000000a1'), 0, 'old anonymous user cleaned up');
select is((select count(*)::int from public.businesses where id = 'aaaaaaaa-1111-0000-0000-0000000000a2'), 1, 'old real business untouched');

-- Reset as A: refused right after the demo was made (stops reset floods), allowed a minute later
set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":true}';
select throws_ok($$select public.reset_demo_business()$$, 'P0001', null, 'reset refused within 30 seconds of the last one');
reset role;
update public.businesses set created_at = now() - interval '1 minute' where id = (select v from ids where k = 'a');
set local role authenticated;
insert into ids values ('a2', public.reset_demo_business());
reset role;
set local request.jwt.claims = '';
select isnt((select v from ids where k = 'a2'), (select v from ids where k = 'a'), 'reset makes a fresh demo');
select is((select count(*)::int from public.businesses where id = (select v from ids where k = 'a')), 0, 'old demo removed on reset');
select is((select count(*)::int from public.members where business_id = (select v from ids where k = 'a2')), 40, 'fresh demo has 40 members');

-- Demo businesses have a small member quota
select throws_ok(format($$insert into public.members (business_id, name, joined_on) select %L, 'x' || g, current_date from generate_series(1, 161) g$$, (select v from ids where k = 'a2')), 'P0001', null, 'demo capped at 200 members');

-- Demo businesses have row caps on money and history tables
select throws_ok(format($$insert into public.payments (business_id, member_id, subscription_id, amount_paise, method, paid_on)
  select s.business_id, s.member_id, s.id, 100, 'cash', current_date from public.subscriptions s, generate_series(1, 50) g
  where s.business_id = %L$$, (select v from ids where k = 'a2')), 'P0001', null, 'demo capped at 2000 payments');
select lives_ok($$insert into public.payments (business_id, member_id, subscription_id, amount_paise, method, paid_on)
  select s.business_id, s.member_id, s.id, 100, 'cash', current_date from public.subscriptions s, generate_series(1, 2100) g
  where s.business_id = 'aaaaaaaa-1111-0000-0000-00000000000a'$$, 'real businesses have no such cap');

-- Cap: with 500 live demos, a new visitor is refused
create temp table fillers as select gen_random_uuid() as uid, gen_random_uuid() as biz from generate_series(1, 500);
insert into auth.users (id, is_anonymous) select uid, true from fillers;
insert into public.businesses (id, name, type, is_demo) select biz, 'Filler', 'gym', true from fillers;
insert into public.business_users (business_id, user_id) select biz, uid from fillers;
set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-0000-0000-0000-00000000000c","role":"authenticated","is_anonymous":true}';
select throws_ok($$select public.create_demo_business()$$, 'P0001', null, 'demo cap reached');

select * from finish();
rollback;
