-- 0001: schema. Money is integer paise; dates are IST calendar dates.

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  type text not null check (type in ('gym', 'library', 'yoga', 'dance', 'other')),
  upi_id text check (upi_id is null or btrim(upi_id) <> ''),
  tier text not null default 'beta',
  remind_days_before int not null default 3 check (remind_days_before >= 0),
  overdue_reminder_days int[] not null default '{0,3,7}',
  lapse_after_days int not null default 7 check (lapse_after_days >= 0),
  low_classes_threshold int not null default 2 check (low_classes_threshold >= 0),
  template_expiring text,
  template_overdue text,
  template_low_classes text,
  created_at timestamptz not null default now()
);

create table public.business_users (
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner')),
  created_at timestamptz not null default now(),
  primary key (business_id, user_id),
  unique (user_id) -- one business per user in v1
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  kind text not null check (kind in ('time', 'class_pack')),
  price_paise int not null check (price_paise >= 0),
  duration_value int not null check (duration_value > 0),
  duration_unit text not null check (duration_unit in ('day', 'week', 'month', 'year')),
  class_count int,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'class_pack' and class_count is not null and class_count > 0) or (kind = 'time' and class_count is null)),
  unique (business_id, id)
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  phone_e164 text,
  notes text,
  joined_on date not null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (business_id, phone_e164),
  unique (business_id, id)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  member_id uuid not null,
  plan_id uuid not null,
  plan_name text not null,
  kind text not null check (kind in ('time', 'class_pack')),
  price_paise int not null check (price_paise >= 0),
  classes_total int,
  classes_used int not null default 0 check (classes_used >= 0),
  start_date date not null,
  end_date date not null,
  exhausted_on date,
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date),
  check ((kind = 'class_pack' and classes_total is not null and classes_total > 0) or (kind = 'time' and classes_total is null)),
  check (exhausted_on is null or kind = 'class_pack'),
  unique (business_id, member_id, id),
  foreign key (business_id, member_id) references public.members (business_id, id) on delete cascade,
  foreign key (business_id, plan_id) references public.plans (business_id, id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  member_id uuid not null,
  subscription_id uuid not null,
  amount_paise int not null check (amount_paise > 0),
  method text not null check (method in ('cash', 'upi', 'bank', 'other')),
  paid_on date not null,
  note text,
  client_request_id uuid unique,
  voided_at timestamptz,
  void_reason text,
  created_at timestamptz not null default now(),
  foreign key (business_id, member_id) references public.members (business_id, id) on delete cascade,
  foreign key (business_id, member_id, subscription_id) references public.subscriptions (business_id, member_id, id) on delete cascade
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  member_id uuid not null,
  subscription_id uuid,
  attended_on date not null,
  created_at timestamptz not null default now(),
  unique (member_id, attended_on),
  foreign key (business_id, member_id) references public.members (business_id, id) on delete cascade,
  foreign key (business_id, member_id, subscription_id) references public.subscriptions (business_id, member_id, id) on delete set null (subscription_id)
);

create table public.reminder_log (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  member_id uuid not null,
  subscription_id uuid not null,
  trigger text not null check (trigger ~ '^(before_expiry|expiry_day|overdue_[0-9]+|low_classes)$'),
  sent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (business_id, member_id) references public.members (business_id, id) on delete cascade,
  foreign key (business_id, member_id, subscription_id) references public.subscriptions (business_id, member_id, id) on delete cascade
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  entity text not null check (entity in ('payment', 'subscription', 'member')),
  entity_id uuid not null,
  action text not null check (action in ('create', 'edit', 'void', 'cancel', 'erase')),
  before jsonb,
  after jsonb,
  at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Indexes (business_id on every table; composite where member_id exists)
create index plans_business_id_idx on public.plans (business_id);
create index members_business_id_idx on public.members (business_id);
create index subscriptions_business_id_idx on public.subscriptions (business_id);
create index subscriptions_business_member_idx on public.subscriptions (business_id, member_id);
create index payments_business_id_idx on public.payments (business_id);
create index payments_business_member_idx on public.payments (business_id, member_id);
create index payments_subscription_id_idx on public.payments (subscription_id);
create index attendance_business_id_idx on public.attendance (business_id);
create index attendance_business_member_idx on public.attendance (business_id, member_id);
create index reminder_log_business_id_idx on public.reminder_log (business_id);
create index reminder_log_business_member_idx on public.reminder_log (business_id, member_id);
create index audit_log_business_id_idx on public.audit_log (business_id);
create index audit_log_entity_idx on public.audit_log (business_id, entity, entity_id);
