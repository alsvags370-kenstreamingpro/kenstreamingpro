-- Close the public admin surface. The first admin must be explicitly seeded
-- into kenstore_admin_users by project owner after creating the Auth user.

create table if not exists public.kenstore_admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.kenstore_admin_users enable row level security;
revoke all on table public.kenstore_admin_users from public, anon, authenticated;
grant select on table public.kenstore_admin_users to service_role;

create or replace function public.is_kenstore_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.kenstore_admin_users as admin_user
    where admin_user.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_kenstore_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.kenstore_licenses as license
    where license.user_id = (select auth.uid())
      and license.suspended = false
      and (
        license.expires_at is null
        or license.expires_at > (extract(epoch from now()) * 1000)::bigint
      )
  );
$$;

create or replace function public.kenstore_can_access_workspace(
  row_owner_id uuid,
  row_namespace text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) = row_owner_id
    and case
      when row_namespace = 'admin' then public.is_kenstore_admin()
      when row_namespace = 'manager' then public.is_kenstore_manager()
      when row_namespace ~ '^migration-backup-admin-[0-9]+$' then public.is_kenstore_admin()
      when row_namespace ~ '^migration-backup-manager-[0-9]+$' then public.is_kenstore_manager()
      else false
    end;
$$;

revoke all on function public.is_kenstore_admin() from public, anon;
revoke all on function public.is_kenstore_manager() from public, anon;
revoke all on function public.kenstore_can_access_workspace(uuid, text) from public, anon;
grant execute on function public.is_kenstore_admin() to authenticated;
grant execute on function public.is_kenstore_manager() to authenticated;
grant execute on function public.kenstore_can_access_workspace(uuid, text) to authenticated;

alter table public.kenstore_workspace_state enable row level security;
revoke all on table public.kenstore_workspace_state from anon;
grant select, insert, update, delete on table public.kenstore_workspace_state to authenticated;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'kenstore_workspace_state'
  loop
    execute format(
      'drop policy if exists %I on public.kenstore_workspace_state',
      existing_policy.policyname
    );
  end loop;
end;
$$;

create policy "KenStore users access only their authorized workspace"
  on public.kenstore_workspace_state
  for all to authenticated
  using (public.kenstore_can_access_workspace(owner_id, namespace))
  with check (public.kenstore_can_access_workspace(owner_id, namespace));

alter table public.kenstore_licenses enable row level security;
revoke all on table public.kenstore_licenses from anon;
revoke insert, update, delete on table public.kenstore_licenses from authenticated;
grant select on table public.kenstore_licenses to authenticated;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'kenstore_licenses'
  loop
    execute format(
      'drop policy if exists %I on public.kenstore_licenses',
      existing_policy.policyname
    );
  end loop;
end;
$$;

create policy "Managers can read their own license"
  on public.kenstore_licenses
  for select to authenticated
  using ((select auth.uid()) = user_id);

comment on table public.kenstore_admin_users is
  'Private allowlist for KenStore Panel Admin. Manage rows only as project owner/service role.';
