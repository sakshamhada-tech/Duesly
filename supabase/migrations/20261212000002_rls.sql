-- 0002: row level security.

create or replace function public.my_business_id()
returns uuid
language sql
security definer
stable
set search_path = ''
as $$
  select bu.business_id from public.business_users bu where bu.user_id = auth.uid()
$$;

revoke all on function public.my_business_id() from public;
grant execute on function public.my_business_id() to anon, authenticated;

alter table public.businesses enable row level security;
alter table public.business_users enable row level security;
alter table public.plans enable row level security;
alter table public.members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.attendance enable row level security;
alter table public.reminder_log enable row level security;
alter table public.audit_log enable row level security;

create policy businesses_own on public.businesses
  for all to authenticated
  using (id = (select public.my_business_id()))
  with check (id = (select public.my_business_id()));

-- Own rows only; no client insert/update/delete (rows are created by create_business).
create policy business_users_select_own on public.business_users
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy plans_own on public.plans
  for all to authenticated
  using (business_id = (select public.my_business_id()))
  with check (business_id = (select public.my_business_id()));

create policy members_own on public.members
  for all to authenticated
  using (business_id = (select public.my_business_id()))
  with check (business_id = (select public.my_business_id()));

create policy subscriptions_own on public.subscriptions
  for all to authenticated
  using (business_id = (select public.my_business_id()))
  with check (business_id = (select public.my_business_id()));

create policy attendance_own on public.attendance
  for all to authenticated
  using (business_id = (select public.my_business_id()))
  with check (business_id = (select public.my_business_id()));

create policy reminder_log_own on public.reminder_log
  for all to authenticated
  using (business_id = (select public.my_business_id()))
  with check (business_id = (select public.my_business_id()));

-- payments: no delete policy (never hard-deleted by clients).
create policy payments_select on public.payments
  for select to authenticated using (business_id = (select public.my_business_id()));
create policy payments_insert on public.payments
  for insert to authenticated with check (business_id = (select public.my_business_id()));
create policy payments_update on public.payments
  for update to authenticated
  using (business_id = (select public.my_business_id()))
  with check (business_id = (select public.my_business_id()));

-- audit_log: select + insert only.
create policy audit_log_select on public.audit_log
  for select to authenticated using (business_id = (select public.my_business_id()));
create policy audit_log_insert on public.audit_log
  for insert to authenticated with check (business_id = (select public.my_business_id()));
