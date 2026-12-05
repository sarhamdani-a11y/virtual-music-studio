-- =============================================================================
-- Phase 1: identity, settings, plans, subscriptions, usage and audit tables.
--
-- Security model
--   * RLS is enabled on every table. Users can only reach their own rows.
--   * Table privileges are revoked from the API roles first, then granted back
--     per table and per column, so a missing policy fails closed.
--   * Plan, subscription, payment and usage data are written only by the server
--     (service role, from verified payment webhooks), never by users.
--   * Projects, recordings and storage policies arrive with Phase 3.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- plans: catalogue of plans and their limits (read-only for everyone)
-- Limits are placeholders until pricing is validated; change them by migration.
-- -----------------------------------------------------------------------------
create table public.plans (
  id text primary key check (id in ('free', 'pro', 'studio')),
  name text not null check (char_length(name) between 1 and 40),
  limits jsonb not null,
  features text[] not null default '{}',
  is_public boolean not null default true,
  sort_order smallint not null default 0
);

alter table public.plans enable row level security;
revoke all on table public.plans from anon, authenticated;
grant select on table public.plans to anon, authenticated;

create policy "Public plans are readable by everyone"
  on public.plans for select
  to anon, authenticated
  using (is_public);

insert into public.plans (id, name, limits, features, is_public, sort_order) values
  ('free', 'Free',
    '{"storage_mb": 50, "recording_seconds_per_month": 1800, "max_recording_seconds": 300}',
    array['basic_instruments', 'basic_tools'], true, 0),
  ('pro', 'Pro',
    '{"storage_mb": 2048, "recording_seconds_per_month": 36000, "max_recording_seconds": 1800}',
    array['all_instruments', 'basic_tools', 'no_ads', 'wav_export', 'advanced_instrument_settings'], true, 1),
  -- Studio stays hidden until its features exist (approved decision 4).
  ('studio', 'Studio',
    '{"storage_mb": 10240, "recording_seconds_per_month": 108000, "max_recording_seconds": 3600}',
    array['all_instruments', 'basic_tools', 'no_ads', 'wav_export', 'advanced_instrument_settings', 'multitrack', 'effects', 'midi_advanced'],
    false, 2);

-- -----------------------------------------------------------------------------
-- profiles: one row per user, created by trigger
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 1 and 60),
  avatar_path text check (avatar_path is null or char_length(avatar_path) <= 255),
  age_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
-- Column-level grant: users may edit only presentational fields.
grant update (display_name, avatar_path) on table public.profiles to authenticated;

create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- -----------------------------------------------------------------------------
-- user_settings: preferences owned and fully managed by the user
-- -----------------------------------------------------------------------------
create table public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  default_instrument text check (default_instrument is null or default_instrument ~ '^[a-z0-9-]{1,64}$'),
  key_maps jsonb not null default '{}'::jsonb check (jsonb_typeof(key_maps) = 'object' and pg_column_size(key_maps) <= 16384),
  midi_prefs jsonb not null default '{}'::jsonb check (jsonb_typeof(midi_prefs) = 'object' and pg_column_size(midi_prefs) <= 4096),
  updated_at timestamptz not null default now()
);

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;
revoke all on table public.user_settings from anon, authenticated;
grant select, insert, delete on table public.user_settings to authenticated;
grant update (theme, default_instrument, key_maps, midi_prefs) on table public.user_settings to authenticated;

create policy "Users can read their own settings"
  on public.user_settings for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own settings"
  on public.user_settings for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own settings"
  on public.user_settings for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own settings"
  on public.user_settings for delete to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- subscriptions: written only by the server from verified payment webhooks
-- -----------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  plan_id text not null references public.plans (id),
  status text not null check (status in ('trialing', 'active', 'past_due', 'paused', 'canceled')),
  provider text not null check (provider in ('paddle', 'creem', 'polar', 'manual')),
  provider_customer_id text check (provider_customer_id is null or char_length(provider_customer_id) <= 128),
  provider_subscription_id text unique check (provider_subscription_id is null or char_length(provider_subscription_id) <= 128),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

alter table public.subscriptions enable row level security;
revoke all on table public.subscriptions from anon, authenticated;
grant select on table public.subscriptions to authenticated;

create policy "Users can read their own subscription"
  on public.subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- payment_events: raw, verified webhook events. Server only.
-- The unique (provider, event_id) key gives idempotency and replay protection.
-- -----------------------------------------------------------------------------
create table public.payment_events (
  id bigint generated always as identity primary key,
  provider text not null check (provider in ('paddle', 'creem', 'polar')),
  event_id text not null check (char_length(event_id) between 1 and 128),
  event_type text not null check (char_length(event_type) between 1 and 128),
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_id)
);

alter table public.payment_events enable row level security;
revoke all on table public.payment_events from anon, authenticated;
-- No policies: only the service role (which bypasses RLS) can access it.

-- -----------------------------------------------------------------------------
-- usage_counters: quota accounting, maintained by the server
-- -----------------------------------------------------------------------------
create table public.usage_counters (
  user_id uuid primary key references auth.users (id) on delete cascade,
  storage_bytes bigint not null default 0 check (storage_bytes >= 0),
  recording_seconds_month integer not null default 0 check (recording_seconds_month >= 0),
  period_start date not null default (date_trunc('month', now()))::date,
  updated_at timestamptz not null default now()
);

create trigger usage_counters_set_updated_at
  before update on public.usage_counters
  for each row execute function public.set_updated_at();

alter table public.usage_counters enable row level security;
revoke all on table public.usage_counters from anon, authenticated;
grant select on table public.usage_counters to authenticated;

create policy "Users can read their own usage"
  on public.usage_counters for select to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- audit_logs: security-relevant events. Server only.
-- actor_id is kept (set null) when a user is deleted so the trail survives.
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (char_length(action) between 1 and 64),
  target text check (target is null or char_length(target) <= 256),
  ip_hash text check (ip_hash is null or char_length(ip_hash) <= 128),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_actor_created_idx on public.audit_logs (actor_id, created_at desc);

alter table public.audit_logs enable row level security;
revoke all on table public.audit_logs from anon, authenticated;

-- -----------------------------------------------------------------------------
-- my_plan(): the single source of truth for the caller's entitlements.
-- Takes no user id argument, so it can never reveal another user's plan.
-- past_due keeps access during the provider's retry period; canceled or
-- expired subscriptions fall back to free.
-- -----------------------------------------------------------------------------
create or replace function public.my_plan()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select s.plan_id
      from public.subscriptions s
      where s.user_id = (select auth.uid())
        and s.status in ('trialing', 'active', 'past_due')
        and (s.current_period_end is null or s.current_period_end > now())
      limit 1
    ),
    'free'
  );
$$;

revoke execute on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;

-- -----------------------------------------------------------------------------
-- New-user bootstrap: create owned rows when an auth user is created.
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, age_confirmed_at)
  values (
    new.id,
    case when (new.raw_user_meta_data ->> 'age_confirmed') = 'true' then now() else null end
  );
  insert into public.user_settings (user_id) values (new.id);
  insert into public.usage_counters (user_id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
