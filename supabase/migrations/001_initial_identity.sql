-- RIPPLE by DIMA: initial identity and institution foundation
-- Apply in Supabase SQL Editor or through the Supabase migrations workflow.
-- Privileged roles and institution memberships are provisioned by trusted administrators only.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_ripple on auth.users;
create trigger on_auth_user_created_ripple
after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

create table if not exists public.institution_memberships (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','educator','learner','guardian')),
  status text not null default 'active' check (status in ('invited','active','suspended')),
  created_at timestamptz not null default now(),
  unique (institution_id, user_id)
);

create index if not exists institution_memberships_user_idx
  on public.institution_memberships(user_id, status);
create index if not exists institution_memberships_institution_idx
  on public.institution_memberships(institution_id, role, status);

-- This table is managed by trusted server-side administration, never by browser users.
create table if not exists public.platform_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('platform_admin','support','moderator')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.is_institution_manager(target_institution uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.institution_memberships m
    where m.institution_id = target_institution
      and m.user_id = auth.uid()
      and m.status = 'active'
      and m.role in ('owner','admin')
  );
$$;

alter table public.profiles enable row level security;
alter table public.institutions enable row level security;
alter table public.institution_memberships enable row level security;
alter table public.platform_roles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select to authenticated using (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "institutions_select_for_members" on public.institutions;
create policy "institutions_select_for_members" on public.institutions
for select to authenticated using (
  exists (
    select 1 from public.institution_memberships m
    where m.institution_id = institutions.id
      and m.user_id = auth.uid()
      and m.status = 'active'
  )
);

drop policy if exists "memberships_select_self_or_managers" on public.institution_memberships;
create policy "memberships_select_self_or_managers" on public.institution_memberships
for select to authenticated using (
  user_id = auth.uid() or public.is_institution_manager(institution_id)
);

drop policy if exists "memberships_manage_by_managers" on public.institution_memberships;
create policy "memberships_manage_by_managers" on public.institution_memberships
for all to authenticated
using (public.is_institution_manager(institution_id))
with check (public.is_institution_manager(institution_id));

drop policy if exists "platform_roles_select_self" on public.platform_roles;
create policy "platform_roles_select_self" on public.platform_roles
for select to authenticated using (user_id = auth.uid());

-- No browser-facing INSERT/DELETE policies are granted for profiles, institutions or platform_roles.
-- Provision initial platform administrators and institution owners with a trusted admin process.
revoke insert, update, delete on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;
grant select on public.institutions to authenticated;
grant select, insert, update, delete on public.institution_memberships to authenticated;
grant select on public.platform_roles to authenticated;
