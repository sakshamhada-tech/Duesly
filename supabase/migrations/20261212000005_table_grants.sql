-- Explicit table privileges for the Data API roles.
--
-- Newer hosted Supabase projects no longer grant the API roles access to new
-- tables by default, while the local stack still grants everything. This
-- migration makes both identical: start from nothing, then grant exactly what
-- the app needs. Row Level Security remains the gate on which rows a user can
-- touch (no core table has a DELETE policy, so DELETE is refused there even
-- where it is granted). TRUNCATE is never granted (it bypasses RLS).
-- anon (signed-out visitors) gets no table access at all.

revoke all on table
  public.businesses,
  public.business_users,
  public.members,
  public.plans,
  public.subscriptions,
  public.payments,
  public.attendance,
  public.reminder_log,
  public.audit_log
from authenticated, anon;

grant select, insert, update, delete on table
  public.members,
  public.plans,
  public.subscriptions,
  public.payments,
  public.attendance,
  public.reminder_log,
  public.business_users,
  public.audit_log
to authenticated;

-- businesses: read, plus updates to the owner-editable columns only (same list
-- as 20261212000003_functions.sql). Creation and deletion go through the
-- create_business / delete_business functions.
grant select on table public.businesses to authenticated;
grant update (
  name, type, upi_id, remind_days_before, overdue_reminder_days, lapse_after_days,
  low_classes_threshold, template_expiring, template_overdue, template_low_classes
) on public.businesses to authenticated;
