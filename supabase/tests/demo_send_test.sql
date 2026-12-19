begin;
select plan(9);

insert into auth.users (id, is_anonymous) values
  ('aaaaaaaa-0000-0000-0000-0000000000f1', false),
  ('dddddddd-0000-0000-0000-0000000000f1', true);
insert into public.businesses (id, name, type) values ('aaaaaaaa-1111-0000-0000-0000000000f1', 'Real Gym', 'gym');
insert into public.business_users (business_id, user_id) values ('aaaaaaaa-1111-0000-0000-0000000000f1', 'aaaaaaaa-0000-0000-0000-0000000000f1');

create temp table ids (k text primary key, v uuid);
grant all on ids to authenticated;

-- A real owner cannot use it
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000f1","role":"authenticated","is_anonymous":false}';
select throws_ok($$select public.set_demo_phone('+919876543210')$$, '42501', null, 'real owner cannot set a demo number');
select throws_ok($$update public.businesses set demo_phone_e164 = '+919876543210'$$, '42501', null, 'client cannot write the column directly');

-- A demo visitor sets their own number
set local request.jwt.claims = '{"sub":"dddddddd-0000-0000-0000-0000000000f1","role":"authenticated","is_anonymous":true}';
insert into ids values ('a', public.create_demo_business());
select lives_ok($$select public.set_demo_phone('+919876543210')$$, 'demo visitor sets their number');
select is((select demo_phone_e164 from public.businesses), '+919876543210', 'number saved on the demo');
select throws_ok($$select public.set_demo_phone('12345')$$, '22023', null, 'bad number refused');
select throws_ok($$select public.set_demo_phone('+14155550100')$$, '22023', null, 'only Indian mobiles');
select lives_ok($$select public.set_demo_phone(null)$$, 'number can be cleared');
select public.set_demo_phone('+919876543210');

-- Reset keeps the visitor's number
reset role;
update public.businesses set created_at = now() - interval '1 minute' where id = (select v from ids where k = 'a');
set local role authenticated;
insert into ids values ('a2', public.reset_demo_business());
select is((select demo_phone_e164 from public.businesses), '+919876543210', 'reset keeps the number');
reset role;
select is((select demo_phone_e164 from public.businesses where id = 'aaaaaaaa-1111-0000-0000-0000000000f1'), null, 'real business untouched');

select * from finish();
rollback;
