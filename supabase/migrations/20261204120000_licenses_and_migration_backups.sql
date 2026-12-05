alter table public.kenstore_workspace_state
  drop constraint if exists kenstore_workspace_state_namespace_check;
alter table public.kenstore_workspace_state
  add constraint kenstore_workspace_state_namespace_check
  check (namespace in ('admin', 'manager') or namespace ~ '^migration-backup-(admin|manager)-[0-9]+$');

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
