-- Almacena las copias de las dos aplicaciones privadas por usuario autenticado.
-- Ejecutar una vez en Supabase > SQL Editor.
create table if not exists public.kenstore_workspace_state (
  owner_id uuid not null references auth.users(id) on delete cascade,
  namespace text not null check (namespace in ('admin', 'manager')),
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner_id, namespace)
);

alter table public.kenstore_workspace_state
  drop constraint if exists kenstore_workspace_state_namespace_check;
alter table public.kenstore_workspace_state
  add constraint kenstore_workspace_state_namespace_check
  check (namespace in ('admin', 'manager') or namespace ~ '^migration-backup-(admin|manager)-[0-9]+$');

alter table public.kenstore_workspace_state enable row level security;
revoke all on table public.kenstore_workspace_state from anon;
grant select, insert, update, delete on table public.kenstore_workspace_state to authenticated;

drop policy if exists "Users can read their own KenStore state" on public.kenstore_workspace_state;
create policy "Users can read their own KenStore state"
  on public.kenstore_workspace_state for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Users can insert their own KenStore state" on public.kenstore_workspace_state;
create policy "Users can insert their own KenStore state"
  on public.kenstore_workspace_state for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can update their own KenStore state" on public.kenstore_workspace_state;
create policy "Users can update their own KenStore state"
  on public.kenstore_workspace_state for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can delete their own KenStore state" on public.kenstore_workspace_state;
create policy "Users can delete their own KenStore state"
  on public.kenstore_workspace_state for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- Una fila privada por licencia. El usuario solo puede leer su propia licencia;
-- el alta y los cambios los realiza la Edge Function con credenciales de servidor.
create table if not exists public.kenstore_licenses (
  user_id uuid primary key references auth.users(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  account_id text not null,
  email text not null,
  name text not null default '',
  whatsapp text not null default '',
  plan text not null,
  expires_at bigint,
  suspended boolean not null default false,
  password_version bigint not null default 0,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (owner_id, account_id)
);

alter table public.kenstore_licenses enable row level security;
revoke all on table public.kenstore_licenses from anon;
revoke insert, update, delete on table public.kenstore_licenses from authenticated;
grant select on table public.kenstore_licenses to authenticated;

drop policy if exists "Users can read their own KenStore license" on public.kenstore_licenses;
create policy "Users can read their own KenStore license"
  on public.kenstore_licenses for select to authenticated
  using ((select auth.uid()) = user_id);


-- Security hardening, kept in sync with the admin lockdown migration.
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

