-- Who agreed to which version of the Terms of Use and Privacy Policy, and when.
-- Clients can read only their own rows and can never write: rows are added by accept_terms().
create table public.terms_acceptances (
  user_id uuid not null references auth.users (id) on delete cascade,
  version text not null check (version ~ '^\d{4}-\d{2}-\d{2}$'),
  accepted_at timestamptz not null default now(),
  primary key (user_id, version)
);

alter table public.terms_acceptances enable row level security;
revoke all on public.terms_acceptances from public, anon, authenticated;
grant select on public.terms_acceptances to authenticated;
create policy "own acceptances" on public.terms_acceptances
  for select to authenticated using (user_id = (select auth.uid()));

-- Records that the signed-in user (owner or demo visitor) agreed to p_version.
create or replace function public.accept_terms(p_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_version is null or p_version !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'bad terms version' using errcode = '22023';
  end if;
  insert into public.terms_acceptances (user_id, version) values (v_uid, p_version)
  on conflict (user_id, version) do nothing;
end;
$$;

create or replace function public.has_accepted_terms(p_version text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.terms_acceptances where user_id = (select auth.uid()) and version = p_version
  );
$$;

revoke all on function public.accept_terms(text) from public, anon;
revoke all on function public.has_accepted_terms(text) from public, anon;
grant execute on function public.accept_terms(text) to authenticated;
grant execute on function public.has_accepted_terms(text) to authenticated;
