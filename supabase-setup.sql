-- Almacena las copias de las dos aplicaciones privadas por usuario autenticado.
-- Ejecutar una vez en Supabase > SQL Editor.
create table if not exists public.kenstore_workspace_state (
  owner_id uuid not null references auth.users(id) on delete cascade,
  namespace text not null check (namespace in ('admin', 'manager')),
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner_id, namespace)
);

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
