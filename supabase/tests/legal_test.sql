begin;
select plan(9);

insert into auth.users (id, is_anonymous) values
  ('aaaaaaaa-0000-0000-0000-0000000000a7', false),
  ('bbbbbbbb-0000-0000-0000-0000000000a7', false);

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a7","role":"authenticated"}';
select is(public.has_accepted_terms('2026-12-19'), false, 'nothing accepted yet');
select lives_ok($$select public.accept_terms('2026-12-19')$$, 'owner accepts');
select is(public.has_accepted_terms('2026-12-19'), true, 'acceptance recorded');
select is(public.has_accepted_terms('2027-01-01'), false, 'a newer version needs a new acceptance');
select lives_ok($$select public.accept_terms('2026-12-19')$$, 'accepting twice is harmless');
select throws_ok($$select public.accept_terms('not a version')$$, '22023', null, 'bad version refused');
select throws_ok($$insert into public.terms_acceptances (user_id, version) values ('bbbbbbbb-0000-0000-0000-0000000000a7', '2026-12-19')$$, '42501', null, 'client cannot write acceptances directly');

-- Another user sees only their own record
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-0000000000a7","role":"authenticated"}';
select is((select count(*)::int from public.terms_acceptances), 0, 'other users cannot see it');

-- Deleting the sign-in removes the record
reset role;
delete from auth.users where id = 'aaaaaaaa-0000-0000-0000-0000000000a7';
select is((select count(*)::int from public.terms_acceptances), 0, 'removed with the account');

select * from finish();
rollback;
