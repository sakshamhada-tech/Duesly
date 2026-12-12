begin;
select plan(46);

-- Fixtures (as postgres, bypasses RLS)
insert into auth.users (id) values
  ('aaaaaaaa-0000-0000-0000-000000000001'),
  ('bbbbbbbb-0000-0000-0000-000000000001');

insert into public.businesses (id, name, type) values
  ('aaaaaaaa-1111-0000-0000-000000000001', 'Biz A', 'gym'),
  ('bbbbbbbb-1111-0000-0000-000000000001', 'Biz B', 'yoga');

insert into public.business_users (business_id, user_id) values
  ('aaaaaaaa-1111-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001');

insert into public.plans (id, business_id, name, kind, price_paise, duration_value, duration_unit) values
  ('aaaaaaaa-2222-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000001', 'Monthly', 'time', 150000, 1, 'month'),
  ('bbbbbbbb-2222-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001', 'Monthly', 'time', 100000, 1, 'month');

insert into public.members (id, business_id, name, phone_e164, joined_on) values
  ('aaaaaaaa-3333-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000001', 'Asha', '+919876543210', '2026-12-01'),
  ('aaaaaaaa-3333-0000-0000-000000000002', 'aaaaaaaa-1111-0000-0000-000000000001', 'Asha2', '+919876543212', '2026-12-01'),
  ('bbbbbbbb-3333-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001', 'Bala', '+919876543211', '2026-12-01');

insert into public.subscriptions (id, business_id, member_id, plan_id, plan_name, kind, price_paise, start_date, end_date) values
  ('aaaaaaaa-4444-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000001', 'aaaaaaaa-3333-0000-0000-000000000001', 'aaaaaaaa-2222-0000-0000-000000000001', 'Monthly', 'time', 150000, '2026-12-01', '2026-12-31'),
  ('bbbbbbbb-4444-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-3333-0000-0000-000000000001', 'bbbbbbbb-2222-0000-0000-000000000001', 'Monthly', 'time', 100000, '2026-12-01', '2026-12-31');

insert into public.payments (id, business_id, member_id, subscription_id, amount_paise, method, paid_on) values
  ('aaaaaaaa-5555-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000001', 'aaaaaaaa-3333-0000-0000-000000000001', 'aaaaaaaa-4444-0000-0000-000000000001', 150000, 'cash', '2026-12-01'),
  ('bbbbbbbb-5555-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-3333-0000-0000-000000000001', 'bbbbbbbb-4444-0000-0000-000000000001', 100000, 'upi', '2026-12-01');

insert into public.attendance (business_id, member_id, subscription_id, attended_on) values
  ('bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-3333-0000-0000-000000000001', 'bbbbbbbb-4444-0000-0000-000000000001', '2026-12-02');

insert into public.reminder_log (business_id, member_id, subscription_id, trigger) values
  ('bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-3333-0000-0000-000000000001', 'bbbbbbbb-4444-0000-0000-000000000001', 'before_expiry');

insert into public.audit_log (business_id, actor_user_id, entity, entity_id, action) values
  ('bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'member', 'bbbbbbbb-3333-0000-0000-000000000001', 'create');

-- Defaults
select is((select tier from public.businesses where name = 'Biz A'), 'beta', 'tier defaults to beta');
select is((select overdue_reminder_days from public.businesses where name = 'Biz A'), '{0,3,7}'::int[], 'overdue_reminder_days default');
select is((select remind_days_before || '/' || lapse_after_days || '/' || low_classes_threshold from public.businesses where name = 'Biz A'), '3/7/2', 'reminder defaults');

-- Check constraints (as postgres)
select throws_ok($$update public.businesses set upi_id = '  ' where name = 'Biz A'$$, '23514', null, 'blank upi_id rejected');
select throws_ok($$insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit, class_count) values ('aaaaaaaa-1111-0000-0000-000000000001','x','time',100,1,'month',5)$$, '23514', null, 'time plan cannot have class_count');
select throws_ok($$insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit) values ('aaaaaaaa-1111-0000-0000-000000000001','x','class_pack',100,1,'month')$$, '23514', null, 'class pack needs class_count');
select throws_ok($$insert into public.plans (business_id, name, kind, price_paise, duration_value, duration_unit) values ('aaaaaaaa-1111-0000-0000-000000000001','x','time',-1,1,'month')$$, '23514', null, 'negative price rejected');
select throws_ok($$insert into public.payments (business_id, member_id, subscription_id, amount_paise, method, paid_on) values ('aaaaaaaa-1111-0000-0000-000000000001','aaaaaaaa-3333-0000-0000-000000000001','aaaaaaaa-4444-0000-0000-000000000001',0,'cash','2026-12-01')$$, '23514', null, 'zero payment rejected');
select throws_ok($$update public.subscriptions set end_date = '2026-11-30' where id = 'aaaaaaaa-4444-0000-0000-000000000001'$$, '23514', null, 'end before start rejected');
select throws_ok($$update public.subscriptions set classes_used = -1 where id = 'aaaaaaaa-4444-0000-0000-000000000001'$$, '23514', null, 'negative classes_used rejected');
select throws_ok($$update public.subscriptions set exhausted_on = '2026-12-10' where id = 'aaaaaaaa-4444-0000-0000-000000000001'$$, '23514', null, 'exhausted_on must be null for time subs');
select throws_ok($$insert into public.members (business_id, name, phone_e164, joined_on) values ('aaaaaaaa-1111-0000-0000-000000000001','Dup','+919876543210','2026-12-01')$$, '23505', null, 'phone unique per business');
select throws_ok($$insert into public.attendance (business_id, member_id, attended_on) values ('bbbbbbbb-1111-0000-0000-000000000001','bbbbbbbb-3333-0000-0000-000000000001','2026-12-02')$$, '23505', null, 'attendance unique per member/day');
select throws_ok($$insert into public.business_users (business_id, user_id) values ('bbbbbbbb-1111-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001')$$, '23505', null, 'one business per user');

-- Authenticated as A
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';

select is((select public.my_business_id()), 'aaaaaaaa-1111-0000-0000-000000000001'::uuid, 'my_business_id resolves A');
select is((select count(*) from public.businesses)::int, 1, 'A sees exactly 1 business');
select is((select count(*) from public.members where business_id = 'bbbbbbbb-1111-0000-0000-000000000001')::int, 0, 'A sees none of B members');
select is((select count(*) from public.members)::int, 2, 'A sees own members');
select is((select count(*) from public.payments)::int, 1, 'A sees only own payments');
select is((select count(*) from public.business_users)::int, 1, 'A sees only own business_users row');
select is((select count(*) from public.attendance)::int + (select count(*) from public.reminder_log)::int + (select count(*) from public.audit_log)::int, 0, 'A sees none of B attendance/reminders/audit');

select throws_ok($$insert into public.members (business_id, name, phone_e164, joined_on) values ('bbbbbbbb-1111-0000-0000-000000000001','Evil','+919000000000','2026-12-01')$$, '42501', null, 'A cannot insert into B business');
select throws_ok($$insert into public.business_users (business_id, user_id) values ('aaaaaaaa-1111-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001')$$, '42501', null, 'client cannot insert business_users');

with u as (update public.members set name = 'Hacked' where id = 'bbbbbbbb-3333-0000-0000-000000000001' returning 1)
select is((select count(*) from u)::int, 0, 'update of B member affects 0 rows');

select throws_ok($$delete from public.members where id = 'bbbbbbbb-3333-0000-0000-000000000001'$$, '42501', null, 'client cannot delete B member');

select throws_ok($$delete from public.payments$$, '42501', null, 'client cannot delete payments');

select throws_ok($$insert into public.audit_log (business_id, actor_user_id, entity, entity_id, action) values ('aaaaaaaa-1111-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','member','aaaaaaaa-3333-0000-0000-000000000001','edit')$$, '42501', null, 'client cannot write audit_log directly');
select throws_ok($$select public.write_audit('member', 'aaaaaaaa-3333-0000-0000-000000000001', 'edit', null, null)$$, '42501', null, 'client cannot forge audit rows via write_audit');

select throws_ok($$update public.audit_log set action = 'erase'$$, '42501', null, 'audit_log cannot be updated');
select throws_ok($$delete from public.audit_log$$, '42501', null, 'audit_log cannot be deleted');

-- Money and history tables: only through the app's functions, never the raw API
select throws_ok($$update public.payments set voided_at = null, amount_paise = 1$$, '42501', null, 'client cannot edit payments directly');
select throws_ok($$insert into public.payments (business_id, member_id, subscription_id, amount_paise, method, paid_on) values ('aaaaaaaa-1111-0000-0000-000000000001','aaaaaaaa-3333-0000-0000-000000000001','aaaaaaaa-4444-0000-0000-000000000001',100,'cash','2026-12-01')$$, '42501', null, 'client cannot insert payments directly');
select throws_ok($$update public.subscriptions set end_date = '2030-01-01'$$, '42501', null, 'client cannot extend a subscription directly');
select throws_ok($$insert into public.attendance (business_id, member_id, attended_on) values ('aaaaaaaa-1111-0000-0000-000000000001','aaaaaaaa-3333-0000-0000-000000000001','2026-12-09')$$, '42501', null, 'client cannot insert attendance directly');


-- Cross-tenant / structural integrity (as A). The trusted-write flag is set here only to get
-- past the guard and prove the foreign keys hold on their own.
set local lekkaloop.trusted_write = 'on';
select throws_ok($$insert into public.subscriptions (business_id, member_id, plan_id, plan_name, kind, price_paise, start_date, end_date) values ('aaaaaaaa-1111-0000-0000-000000000001','bbbbbbbb-3333-0000-0000-000000000001','aaaaaaaa-2222-0000-0000-000000000001','Monthly','time',1,'2026-12-01','2026-12-31')$$, '23503', null, 'subscription cannot reference B member');
select throws_ok($$insert into public.subscriptions (business_id, member_id, plan_id, plan_name, kind, price_paise, start_date, end_date) values ('aaaaaaaa-1111-0000-0000-000000000001','aaaaaaaa-3333-0000-0000-000000000001','bbbbbbbb-2222-0000-0000-000000000001','Monthly','time',1,'2026-12-01','2026-12-31')$$, '23503', null, 'subscription cannot reference B plan');
select throws_ok($$insert into public.attendance (business_id, member_id, attended_on) values ('aaaaaaaa-1111-0000-0000-000000000001','bbbbbbbb-3333-0000-0000-000000000001','2026-12-05')$$, '23503', null, 'attendance cannot reference B member');
select throws_ok($$insert into public.payments (business_id, member_id, subscription_id, amount_paise, method, paid_on) values ('aaaaaaaa-1111-0000-0000-000000000001','aaaaaaaa-3333-0000-0000-000000000002','aaaaaaaa-4444-0000-0000-000000000001',100,'cash','2026-12-01')$$, '23503', null, 'payment subscription must belong to same member');
set local lekkaloop.trusted_write = '';

select throws_ok($$delete from public.members where id = 'aaaaaaaa-3333-0000-0000-000000000001'$$, '42501', null, 'client cannot delete own member');
select throws_ok($$delete from public.subscriptions where id = 'aaaaaaaa-4444-0000-0000-000000000001'$$, '42501', null, 'client cannot delete own subscription');
select throws_ok($$delete from public.plans where id = 'aaaaaaaa-2222-0000-0000-000000000001'$$, '42501', null, 'client cannot delete own plan');
select throws_ok($$delete from public.businesses$$, '42501', null, 'client cannot delete own business');
select is((select count(*) from public.payments)::int, 1, 'A payments intact after delete attempts');
select throws_ok($$update public.members set business_id = 'bbbbbbbb-1111-0000-0000-000000000001' where id = 'aaaaaaaa-3333-0000-0000-000000000001'$$, '42501', null, 'cannot move member to B business');

-- Anon sees nothing
reset role;
set local request.jwt.claims = '';
set local role anon;
select is(
  (select count(*) from unnest(array['businesses','business_users','plans','members','subscriptions','payments','attendance','reminder_log','audit_log']) t
   where has_table_privilege('anon', 'public.' || t, 'select'))::int,
  0, 'anon cannot read any table');

reset role;
-- Postgres: payments survive
select is((select count(*) from public.payments)::int, 2, 'payments intact');

select * from finish();
rollback;
