-- EMPEREUR CRIMSON multi-tenant data model (Supabase/PostgreSQL)
-- Apply only after selecting and activating the dedicated Empereur Supabase project.
-- Baileys authentication files MUST remain in private encrypted worker storage,
-- never in these tables or in browser-accessible Storage buckets.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create a basic profile automatically after Supabase Auth signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    'user'
  )
  on conflict (id) do nothing;

  -- Give every new account the public free plan; paid entitlements remain server-managed.
  insert into public.subscriptions (user_id, plan_key, status, starts_at)
  select new.id, 'free', 'active', now()
  where exists (
    select 1 from public.plan_catalog
    where plan_key = 'free' and is_public = true
  )
  and not exists (
    select 1 from public.subscriptions
    where user_id = new.id and status = 'active'
      and (ends_at is null or ends_at > now())
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.plan_catalog (
  plan_key text primary key,
  display_name text not null,
  max_whatsapp_sessions integer not null check (max_whatsapp_sessions >= 0),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_key text not null references public.plan_catalog(plan_key),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'past_due', 'cancelled', 'expired')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_user_status_idx
  on public.subscriptions(user_id, status);

create table if not exists public.whatsapp_instances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'WhatsApp',
  phone_number text,
  connection_status text not null default 'not_connected'
    check (connection_status in ('not_connected', 'pairing', 'connected', 'reconnecting', 'logged_out', 'error')),
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists whatsapp_instances_user_idx
  on public.whatsapp_instances(user_id);

create table if not exists public.bot_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  command_prefix text not null default '!' check (length(command_prefix) between 1 and 4),
  language text not null default 'fr' check (language in ('fr', 'en', 'es', 'pt')),
  welcome_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  units integer not null default 1 check (units > 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists usage_events_user_created_idx
  on public.usage_events(user_id, created_at desc);

-- Enable row-level security on every exposed table.
alter table public.profiles enable row level security;
alter table public.plan_catalog enable row level security;
alter table public.subscriptions enable row level security;
alter table public.whatsapp_instances enable row level security;
alter table public.bot_preferences enable row level security;
alter table public.usage_events enable row level security;

-- A user can read their profile but cannot grant themselves admin privileges.
drop policy if exists "profile_read_own" on public.profiles;
create policy "profile_read_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profile_insert_own_user" on public.profiles;
create policy "profile_insert_own_user" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id and role = 'user');

drop policy if exists "profile_update_own_user" on public.profiles;
create policy "profile_update_own_user" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id and role = 'user')
  with check ((select auth.uid()) = id and role = 'user');

-- Only public plans are visible to signed-in users; plan writes are server-only.
drop policy if exists "plans_read_public" on public.plan_catalog;
create policy "plans_read_public" on public.plan_catalog
  for select to authenticated using (is_public = true);

-- Subscription status and entitlements are written only by trusted server code.
drop policy if exists "subscriptions_read_own" on public.subscriptions;
create policy "subscriptions_read_own" on public.subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

-- Session metadata is readable by its owner. All writes go through the trusted
-- backend so users cannot forge a connected state or bypass plan limits.
drop policy if exists "instances_read_own" on public.whatsapp_instances;
create policy "instances_read_own" on public.whatsapp_instances
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "preferences_read_own" on public.bot_preferences;
create policy "preferences_read_own" on public.bot_preferences
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "preferences_insert_own" on public.bot_preferences;
create policy "preferences_insert_own" on public.bot_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "preferences_update_own" on public.bot_preferences;
create policy "preferences_update_own" on public.bot_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "usage_read_own" on public.usage_events;
create policy "usage_read_own" on public.usage_events
  for select to authenticated using ((select auth.uid()) = user_id);

-- Seed a free tier only. Paid tiers and prices must be chosen before being added.
insert into public.plan_catalog (plan_key, display_name, max_whatsapp_sessions, is_public)
values ('free', 'Gratuit', 1, true)
on conflict (plan_key) do nothing;

comment on table public.whatsapp_instances is
  'Non-secret connection metadata only. Never store Baileys auth credentials or QR codes here.';
comment on table public.subscriptions is
  'Entitlements are server-managed. Do not allow client-side inserts or updates.';
comment on table public.usage_events is
  'Usage ledger is written by trusted backend services only.';
