begin;
select plan(93);

-- Fixtures (as postgres, bypasses RLS)
insert into auth.users (id) values
  ('aaaaaaaa-0000-0000-0000-000000000001'),
  ('bbbbbbbb-0000-0000-0000-000000000001'),
  ('cccccccc-0000-0000-0000-000000000001');

insert into public.businesses (id, name, type) values
  ('aaaaaaaa-1111-0000-0000-000000000001', 'Biz A', 'gym'),
  ('bbbbbbbb-1111-0000-0000-000000000001', 'Biz B', 'yoga');

insert into public.business_users (business_id, user_id) values
  ('aaaaaaaa-1111-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001');

insert into public.plans (id, business_id, name, kind, price_paise, duration_value, duration_unit, class_count) values
  ('aaaaaaaa-2222-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000001', 'Monthly', 'time', 150000, 1, 'month', null),
  ('aaaaaaaa-2222-0000-0000-000000000002', 'aaaaaaaa-1111-0000-0000-000000000001', 'Pack 10', 'class_pack', 100000, 60, 'day', 10),
  ('bbbbbbbb-2222-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001', 'Monthly', 'time', 100000, 1, 'month', null);

-- members: M1 renewals, M2 attendance (pack), M3 erasure, M4 time-plan attendance, M5 restart, M6 edits/void
insert into public.members (id, business_id, name, phone_e164, notes, joined_on) values
  ('aaaaaaaa-3333-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000001', 'M1', '+919800000001', null, '2026-12-01'),
  ('aaaaaaaa-3333-0000-0000-000000000002', 'aaaaaaaa-1111-0000-0000-000000000001', 'M2', '+919800000002', null, '2026-12-01'),
  ('aaaaaaaa-3333-0000-0000-000000000003', 'aaaaaaaa-1111-0000-0000-000000000001', 'Secret Name', '+919800000003', 'private note', '2026-12-01'),
  ('aaaaaaaa-3333-0000-0000-000000000004', 'aaaaaaaa-1111-0000-0000-000000000001', 'M4', '+919800000004', null, '2026-12-01'),
  ('aaaaaaaa-3333-0000-0000-000000000005', 'aaaaaaaa-1111-0000-0000-000000000001', 'M5', '+919800000005', null, '2026-12-01'),
  ('aaaaaaaa-3333-0000-0000-000000000006', 'aaaaaaaa-1111-0000-0000-000000000001', 'M6', '+919800000006', null, '2026-12-01'),
  ('bbbbbbbb-3333-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001', 'Bala', '+919800000099', null, '2026-12-01');

insert into public.subscriptions (id, business_id, member_id, plan_id, plan_name, kind, price_paise, start_date, end_date) values
  ('bbbbbbbb-4444-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-3333-0000-0000-000000000001', 'bbbbbbbb-2222-0000-0000-000000000001', 'Monthly', 'time', 100000, '2026-12-01', '2026-12-31');
insert into public.payments (id, business_id, member_id, subscription_id, amount_paise, method, paid_on) values
  ('bbbbbbbb-5555-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-3333-0000-0000-000000000001', 'bbbbbbbb-4444-0000-0000-000000000001', 100000, 'upi', '2026-12-01');

-- ===== User C: no business =====
set local role authenticated;
set local request.jwt.claims = '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}';

select throws_ok($$select public.renew_membership('aaaaaaaa-3333-0000-0000-000000000001','aaaaaaaa-2222-0000-0000-000000000001','2027-01-01','2027-01-31',150000,'cash','2027-01-01',null,null)$$, null, null, 'renew without a business raises');
select throws_ok($$select public.erase_member('aaaaaaaa-3333-0000-0000-000000000001')$$, null, null, 'erase_member without a business raises');
select throws_ok($$select public.delete_business()$$, null, null, 'delete_business without a business raises');

-- create_business
create temp table cb as select public.create_business(
  'Fit Club', 'gym', '   ',
  '[{"name":"Monthly","kind":"time","pricePaise":150000,"durationValue":1,"durationUnit":"month","classCount":null},
    {"name":"10 classes","kind":"class_pack","pricePaise":100000,"durationValue":60,"durationUnit":"day","classCount":10}]'::jsonb,
  '{"expiring":"E {name}","overdue":"O {name}","lowClasses":"L {name}"}'::jsonb
) as id;
grant select on cb to public;

select is((select name from public.businesses), 'Fit Club', 'create_business: caller sees new business');
select is((select upi_id from public.businesses), null, 'create_business: blank upi becomes null');
select is((select count(*) from public.plans)::int, 2, 'create_business: plans inserted');
select is((select price_paise::text || '/' || coalesce(class_count::text,'-') from public.plans where name = '10 classes'), '100000/10', 'create_business: plan fields mapped');
select is((select template_expiring || template_overdue || template_low_classes from public.businesses), 'E {name}O {name}L {name}', 'create_business: templates mapped');
select is((select role from public.business_users), 'owner', 'create_business: owner row');
select is((select id from cb), (select public.my_business_id()), 'create_business: returns the caller business id');
select throws_ok($$select public.create_business('Again','gym',null,'[]'::jsonb,'{}'::jsonb)$$, null, null, 'create_business twice raises');

-- delete_business (C), then check B and A untouched
select lives_ok($$select public.delete_business()$$, 'delete_business works for owner');
select is((select count(*) from public.businesses)::int, 0, 'delete_business: business gone');
reset role;
select is((select count(*) from public.business_users where user_id = 'cccccccc-0000-0000-0000-000000000001')::int, 0, 'delete_business: business_users row gone');
select is((select count(*) from public.businesses where id in ('aaaaaaaa-1111-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001'))::int, 2, 'delete_business: other businesses untouched');
select is((select count(*) from public.plans where business_id = (select id from cb))::int, 0, 'delete_business: cascade removed plans');

-- ===== User A =====
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';

select throws_ok($$select public.create_business('Another','gym',null,'[]'::jsonb,'{}'::jsonb)$$, null, null, 'create_business raises if caller already has a business');

-- renew_membership idempotency
create temp table r1 as select public.renew_membership(
  'aaaaaaaa-3333-0000-0000-000000000001','aaaaaaaa-2222-0000-0000-000000000001','2027-01-01','2027-01-31',
  140000,'upi','2027-01-01','first','11111111-1111-1111-1111-111111111111') as r;
create temp table r2 as select public.renew_membership(
  'aaaaaaaa-3333-0000-0000-000000000001','aaaaaaaa-2222-0000-0000-000000000001','2027-01-01','2027-01-31',
  140000,'upi','2027-01-01','first','11111111-1111-1111-1111-111111111111') as r;
select is((select r from r1), (select r from r2), 'renew twice with same request id returns same ids');
select is((select count(*) from public.subscriptions where member_id = 'aaaaaaaa-3333-0000-0000-000000000001')::int, 1, 'renew twice: 1 subscription');
select is((select count(*) from public.payments where member_id = 'aaaaaaaa-3333-0000-0000-000000000001')::int, 1, 'renew twice: 1 payment');
select is((select plan_name || '/' || kind || '/' || price_paise from public.subscriptions where member_id = 'aaaaaaaa-3333-0000-0000-000000000001'), 'Monthly/time/150000', 'renew snapshots the plan');
select is((select amount_paise from public.payments where member_id = 'aaaaaaaa-3333-0000-0000-000000000001'), 140000, 'renew records the amount paid');
select is((select count(*) from public.audit_log where entity in ('subscription','payment') and action = 'create' and actor_user_id = 'aaaaaaaa-0000-0000-0000-000000000001')::int, 2, 'renew writes 2 audit rows with actor');
select throws_ok($$select public.renew_membership('aaaaaaaa-3333-0000-0000-000000000001','bbbbbbbb-2222-0000-0000-000000000001','2027-02-01','2027-02-28',1,'cash','2027-02-01',null,null)$$, null, null, 'renew with another business plan raises');
select throws_ok($$select public.renew_membership('bbbbbbbb-3333-0000-0000-000000000001','aaaaaaaa-2222-0000-0000-000000000001','2027-02-01','2027-02-28',1,'cash','2027-02-01',null,null)$$, null, null, 'renew for another business member raises');

-- record_payment_only idempotency
create temp table p1 as select public.record_payment_only(
  (select (r->>'subscription_id')::uuid from r1), 10000, 'cash', '2027-01-05', 'late', '22222222-2222-2222-2222-222222222222') as id;
create temp table p2 as select public.record_payment_only(
  (select (r->>'subscription_id')::uuid from r1), 10000, 'cash', '2027-01-05', 'late', '22222222-2222-2222-2222-222222222222') as id;
select is((select id from p1), (select id from p2), 'record_payment_only twice returns same id');
select is((select count(*) from public.payments where member_id = 'aaaaaaaa-3333-0000-0000-000000000001')::int, 2, 'record_payment_only twice adds 1 payment');

-- void_payment with cancel
select lives_ok($$select public.void_payment((select (r->>'payment_id')::uuid from r1), 'wrong amount', true)$$, 'void_payment with cancel runs');
select is((select voided_at is not null from public.payments where id = (select (r->>'payment_id')::uuid from r1)), true, 'void_payment sets voided_at');
select is((select void_reason from public.payments where id = (select (r->>'payment_id')::uuid from r1)), 'wrong amount', 'void_payment stores reason');
select is((select cancelled_at is not null from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r1)), true, 'void with cancel cancels the subscription');
select is((select count(*) from public.audit_log where action in ('void','cancel'))::int, 2, 'void with cancel writes 2 audit rows');
select is((select before->>'voided_at' is null and after->>'voided_at' is not null from public.audit_log where action = 'void'), true, 'void audit has before/after');
select throws_ok($$select public.mark_attended('aaaaaaaa-3333-0000-0000-000000000001', (select (r->>'subscription_id')::uuid from r1), '2027-01-05', null, null)$$, 'P0001', 'subscription is cancelled', 'mark_attended rejects a cancelled subscription');
select is((select count(*) from public.attendance where member_id = 'aaaaaaaa-3333-0000-0000-000000000001')::int, 0, 'rejected attendance leaves no row');

-- cancel_subscription
create temp table r6 as select public.renew_membership(
  'aaaaaaaa-3333-0000-0000-000000000006','aaaaaaaa-2222-0000-0000-000000000001','2027-01-01','2027-01-31',150000,'cash','2027-01-01',null,null) as r;
select lives_ok($$select public.cancel_subscription((select (r->>'subscription_id')::uuid from r6), 'moved away')$$, 'cancel_subscription runs');
select is((select cancel_reason from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r6)), 'moved away', 'cancel_subscription stores reason');
select is((select count(*) from public.audit_log where action = 'cancel' and entity_id = (select (r->>'subscription_id')::uuid from r6))::int, 1, 'cancel_subscription audited');

-- edit_subscription: plan change re-snapshots, audit before/after, exhausted_on recompute
create temp table r7 as select public.renew_membership(
  'aaaaaaaa-3333-0000-0000-000000000006','aaaaaaaa-2222-0000-0000-000000000001','2027-03-01','2027-03-31',150000,'cash','2027-03-01',null,null) as r;
select lives_ok($$select public.edit_subscription((select (r->>'subscription_id')::uuid from r7), 'aaaaaaaa-2222-0000-0000-000000000002', '2027-03-02', '2027-05-01', 10)$$, 'edit_subscription runs');
select is((select plan_name || '/' || kind || '/' || price_paise || '/' || classes_total || '/' || start_date || '/' || end_date from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r7)), 'Pack 10/class_pack/100000/10/2027-03-02/2027-05-01', 're-snapshots on plan change');
select isnt((select exhausted_on from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r7)), null, 'edit to classes_used = total sets exhausted_on');
select is((select before->>'plan_name' || '>' || (after->>'plan_name') from public.audit_log where action = 'edit' and entity = 'subscription' and entity_id = (select (r->>'subscription_id')::uuid from r7)), 'Monthly>Pack 10', 'edit audit has before/after');
select lives_ok($$select public.edit_subscription((select (r->>'subscription_id')::uuid from r7), 'aaaaaaaa-2222-0000-0000-000000000002', '2027-03-02', '2027-05-01', 3)$$, 'edit classes_used down');
select is((select exhausted_on from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r7)), null, 'exhausted_on cleared when classes are left');
select is((select count(*) from public.audit_log where action = 'edit' and entity = 'subscription')::int, 2, 'each edit audited');

-- mark_attended on class pack
create temp table r2m as select public.renew_membership(
  'aaaaaaaa-3333-0000-0000-000000000002','aaaaaaaa-2222-0000-0000-000000000002','2027-01-01','2027-03-01',100000,'cash','2027-01-01',null,null) as r;
create temp table a1 as select public.mark_attended('aaaaaaaa-3333-0000-0000-000000000002', (select (r->>'subscription_id')::uuid from r2m), '2027-01-01', null, null) as id;
create temp table a2 as select public.mark_attended('aaaaaaaa-3333-0000-0000-000000000002', (select (r->>'subscription_id')::uuid from r2m), '2027-01-01', null, null) as id;
select is((select id from a1), (select id from a2), 'mark_attended twice same day returns same id');
select is((select count(*) from public.attendance where member_id = 'aaaaaaaa-3333-0000-0000-000000000002')::int, 1, 'mark_attended twice: 1 attendance row');
select is((select classes_used from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r2m)), 1, 'mark_attended twice: classes_used +1 only');
select is((select exhausted_on from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r2m)), null, 'not exhausted after 1 class');
select is((select count(*) from public.audit_log where entity = 'subscription' and action = 'edit' and entity_id = (select (r->>'subscription_id')::uuid from r2m))::int, 1, 'first attendance audited once; already-attended no-op adds none');
select lives_ok($$select public.mark_attended('aaaaaaaa-3333-0000-0000-000000000002', (select (r->>'subscription_id')::uuid from r2m), d::date, null, null) from (select d from generate_series('2027-01-02'::date,'2027-01-10','1 day') d order by d) s$$, 'mark 9 more classes');
select is((select classes_used from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r2m)), 10, '10 classes used');
select is((select exhausted_on from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r2m)), '2027-01-10'::date, '10th class sets exhausted_on');

select is((select count(*) from public.audit_log where entity = 'subscription' and action = 'edit' and entity_id = (select (r->>'subscription_id')::uuid from r2m))::int, 10, 'each counted attendance wrote one subscription edit audit row');
select is((select (before->>'classes_used') || '>' || (after->>'classes_used') from public.audit_log where entity = 'subscription' and action = 'edit' and entity_id = (select (r->>'subscription_id')::uuid from r2m) and after->>'classes_used' = '10'), '9>10', 'attendance audit has before/after classes_used');
-- undo_attendance
select throws_ok($$select public.undo_attendance((select id from public.attendance where member_id = 'aaaaaaaa-3333-0000-0000-000000000002' and attended_on = '2027-01-10'), '2020-01-01')$$, null, null, 'undo with a different day raises');
select is((select classes_used from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r2m)), 10, 'failed undo changes nothing');
select lives_ok($$select public.undo_attendance((select id from public.attendance where member_id = 'aaaaaaaa-3333-0000-0000-000000000002' and attended_on = '2027-01-10'), (now() at time zone 'Asia/Kolkata')::date)$$, 'undo same day works');
select is((select classes_used from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r2m)), 9, 'undo decrements classes_used');
select is((select exhausted_on from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r2m)), null, 'undo clears exhausted_on');
select is((select count(*) from public.attendance where member_id = 'aaaaaaaa-3333-0000-0000-000000000002')::int, 9, 'undo deletes the attendance row');
select is((select count(*) from public.audit_log where entity = 'subscription' and action = 'edit' and entity_id = (select (r->>'subscription_id')::uuid from r2m))::int, 11, 'undo wrote exactly one more audit row');
select is((select (before->>'classes_used') || '>' || (after->>'classes_used') from public.audit_log where entity = 'subscription' and action = 'edit' and entity_id = (select (r->>'subscription_id')::uuid from r2m) and after->>'classes_used' = '9' and before->>'classes_used' = '10'), '10>9', 'undo audit has before/after classes_used');

-- time plan: attendance recorded, no increment
create temp table r4 as select public.renew_membership(
  'aaaaaaaa-3333-0000-0000-000000000004','aaaaaaaa-2222-0000-0000-000000000001','2027-01-01','2027-01-31',150000,'cash','2027-01-01',null,null) as r;
select lives_ok($$select public.mark_attended('aaaaaaaa-3333-0000-0000-000000000004', (select (r->>'subscription_id')::uuid from r4), '2027-01-02', null, null)$$, 'mark_attended on a time plan');
select is((select classes_used from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r4)), 0, 'time plan classes_used unchanged');

-- restart dates
create temp table r5 as select public.renew_membership(
  'aaaaaaaa-3333-0000-0000-000000000005','aaaaaaaa-2222-0000-0000-000000000002','2027-02-01','2027-04-01',100000,'cash','2027-01-20',null,null) as r;
select lives_ok($$select public.mark_attended('aaaaaaaa-3333-0000-0000-000000000005', (select (r->>'subscription_id')::uuid from r5), '2027-01-25', '2027-01-25', '2027-03-25')$$, 'mark_attended with restart dates');
select is((select start_date || '/' || end_date || '/' || classes_used from public.subscriptions where id = (select (r->>'subscription_id')::uuid from r5)), '2027-01-25/2027-03-25/1', 'restart moves dates then increments');
select throws_ok($$select public.mark_attended('aaaaaaaa-3333-0000-0000-000000000005', (select (r->>'subscription_id')::uuid from r5), '2027-01-26', '2027-01-26', null)$$, null, null, 'restart needs both dates');

-- import_members
create temp table imp as select public.import_members(
  '[{"rowIndex":0,"ok":true,"errors":[],"member":{"name":"New One","phoneE164":"+919811111111"},"subscription":{"planId":"aaaaaaaa-2222-0000-0000-000000000001","startDate":"2027-01-01","endDate":"2027-01-31","classesUsed":0}},
    {"rowIndex":1,"ok":true,"errors":[],"member":{"name":"New Two","phoneE164":"+919822222222"}},
    {"rowIndex":2,"ok":true,"errors":[],"member":{"name":"Dup","phoneE164":"+919800000001"}},
    {"rowIndex":3,"ok":false,"errors":["bad"]}]'::jsonb) as r;
select is((select r from imp), '{"created":2,"skipped":2}'::jsonb, 'import_members counts created/skipped');
select is((select count(*) from public.subscriptions s join public.members m on m.id = s.member_id where m.name = 'New One')::int, 1, 'import creates subscription for row with plan');
select is((select count(*) from public.members where name = 'Dup')::int, 0, 'import skips phone conflicts');

-- erase_member
insert into public.attendance (business_id, member_id, attended_on) values ('aaaaaaaa-1111-0000-0000-000000000001','aaaaaaaa-3333-0000-0000-000000000003','2027-01-02');
create temp table r3 as select public.renew_membership(
  'aaaaaaaa-3333-0000-0000-000000000003','aaaaaaaa-2222-0000-0000-000000000001','2027-01-01','2027-01-31',150000,'cash','2027-01-01',null,null) as r;
insert into public.reminder_log (business_id, member_id, subscription_id, trigger) values ('aaaaaaaa-1111-0000-0000-000000000001','aaaaaaaa-3333-0000-0000-000000000003',(select (r->>'subscription_id')::uuid from r3),'before_expiry');
insert into public.audit_log (business_id, entity, entity_id, action, before, after) values ('aaaaaaaa-1111-0000-0000-000000000001','member','aaaaaaaa-3333-0000-0000-000000000003','edit','{"name":"Secret Name","phone_e164":"+919800000003"}','{"name":"Secret Name"}');

select lives_ok($$select public.void_payment((select (r->>'payment_id')::uuid from r3), 'Ann dad +919800000003', true)$$, 'void payment with PII reason');
update public.payments set note = 'Ann paid via her dad +919800000003' where id = (select (r->>'payment_id')::uuid from r3);
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok($$select public.erase_member('aaaaaaaa-3333-0000-0000-000000000003')$$, null, null, 'B cannot erase A member');
select throws_ok($$select public.void_payment('aaaaaaaa-5555-0000-0000-000000000001', null, false)$$, null, null, 'B voiding a nonexistent/foreign payment raises');
select throws_ok($$select public.void_payment((select (r->>'payment_id')::uuid from r3), null, false)$$, null, null, 'B cannot void A payment');
select is((select voided_at from public.payments where id = (select (r->>'payment_id')::uuid from r3)), null, 'A payment untouched by B void attempt');

set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$select public.erase_member('aaaaaaaa-3333-0000-0000-000000000003')$$, 'erase_member works for owner');
select is((select name || '/' || coalesce(phone_e164,'null') || '/' || coalesce(notes,'null') || '/' || (archived_at is not null) from public.members where id = 'aaaaaaaa-3333-0000-0000-000000000003'), 'Erased member/null/null/true', 'erase anonymises and archives');
select is((select count(*) from public.payments where member_id = 'aaaaaaaa-3333-0000-0000-000000000003')::int, 1, 'erase keeps payments');
select is((select amount_paise from public.payments where member_id = 'aaaaaaaa-3333-0000-0000-000000000003'), 150000, 'erase keeps payment amount');
select is((select count(*) from public.payments where member_id = 'aaaaaaaa-3333-0000-0000-000000000003' and (note is not null or void_reason is not null))::int, 0, 'erase clears payment note and void_reason');
select is((select count(*) from public.subscriptions where member_id = 'aaaaaaaa-3333-0000-0000-000000000003' and cancel_reason is not null)::int, 0, 'erase clears cancel_reason');
select is((select count(*) from public.audit_log where entity in ('payment','subscription') and entity_id in ((select (r->>'payment_id')::uuid from r3), (select (r->>'subscription_id')::uuid from r3)) and (coalesce(before::text,'') || coalesce(after::text,'')) ~ 'Ann|dad|9198000|"note"|void_reason|cancel_reason')::int, 0, 'no free text left in payment/subscription audit rows');
select is((select count(*) from public.subscriptions where member_id = 'aaaaaaaa-3333-0000-0000-000000000003')::int, 1, 'erase keeps subscriptions');
select is((select count(*) from public.attendance where member_id = 'aaaaaaaa-3333-0000-0000-000000000003')::int + (select count(*) from public.reminder_log where member_id = 'aaaaaaaa-3333-0000-0000-000000000003')::int, 0, 'erase deletes attendance and reminders');
select is((select count(*) from public.audit_log where entity = 'member' and action = 'erase' and entity_id = 'aaaaaaaa-3333-0000-0000-000000000003')::int, 1, 'erase audited');
select is((select count(*) from public.audit_log where entity_id = 'aaaaaaaa-3333-0000-0000-000000000003' and (coalesce(before::text,'') || coalesce(after::text,'')) ~ 'Secret|9198000')::int, 0, 'audit trail holds no PII of erased member');

-- Ruling 4/3: tier locked, actor not forgeable
select throws_ok($$update public.businesses set tier = 'pro'$$, '42501', null, 'client cannot update tier');
select lives_ok($$update public.businesses set name = 'Biz A renamed'$$, 'client can update name');
select throws_ok($$insert into public.audit_log (business_id, actor_user_id, entity, entity_id, action) values ('aaaaaaaa-1111-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','member','aaaaaaaa-3333-0000-0000-000000000001','edit')$$, '42501', null, 'client cannot forge audit actor');
set local duesly.trusted_write = 'on'; -- as inside the app's functions
select lives_ok($$insert into public.audit_log (business_id, entity, entity_id, action) values ('aaaaaaaa-1111-0000-0000-000000000001','member','aaaaaaaa-3333-0000-0000-000000000001','edit')$$, 'audit insert defaults actor to caller');
set local duesly.trusted_write = '';
set local lekkaloop.trusted_write = 'on'; -- the name from before the rename no longer opens the guard
select throws_ok($$insert into public.audit_log (business_id, entity, entity_id, action) values ('aaaaaaaa-1111-0000-0000-000000000001','member','aaaaaaaa-3333-0000-0000-000000000001','edit')$$, '42501', null, 'old setting name is ignored');
set local lekkaloop.trusted_write = '';
select is((select actor_user_id from public.audit_log where entity_id = 'aaaaaaaa-3333-0000-0000-000000000001' and entity = 'member' and action = 'edit'), 'aaaaaaaa-0000-0000-0000-000000000001'::uuid, 'default actor is auth.uid()');

select * from finish();
rollback;
