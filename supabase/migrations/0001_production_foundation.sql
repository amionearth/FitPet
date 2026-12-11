create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Trainer' check (char_length(display_name) between 1 and 40),
  avatar_url text,
  age smallint check (age between 10 and 100),
  height_cm numeric(5,2) check (height_cm between 100 and 230),
  weight_kg numeric(5,2) check (weight_kg between 25 and 250),
  fitness_goal text check (fitness_goal in ('lose_fat','build_muscle','stay_fit')),
  fitness_level text check (fitness_level in ('beginner','intermediate','advanced')),
  preferred_activities text[] not null default '{}',
  daily_step_target integer check (daily_step_target between 100 and 50000),
  preferred_workout_days smallint[] not null default '{}',
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cardinality(preferred_activities) <= 8),
  check (cardinality(preferred_workout_days) <= 7),
  check (preferred_workout_days <@ array[0,1,2,3,4,5,6]::smallint[])
);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_fitpet_user()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(nullif(left(new.raw_user_meta_data->>'display_name', 40), ''), 'Trainer'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_fitpet_user_created on auth.users;
create trigger on_fitpet_user_created after insert on auth.users
for each row execute function public.handle_new_fitpet_user();

alter table public.profiles enable row level security;
revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated
using ((select auth.uid()) = id);
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated
with check ((select auth.uid()) = id);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- This table preserves a guest journey without turning client-reported rewards into verified game state.
create table if not exists public.guest_import_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  client_migration_id uuid not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  verification_status text not null default 'unverified' check (verification_status = 'unverified'),
  imported_at timestamptz not null default now()
);
alter table public.guest_import_snapshots enable row level security;
revoke all on public.guest_import_snapshots from anon, authenticated;
grant select on public.guest_import_snapshots to authenticated;
drop policy if exists guest_snapshots_select_own on public.guest_import_snapshots;
create policy guest_snapshots_select_own on public.guest_import_snapshots for select to authenticated
using ((select auth.uid()) = user_id);

create or replace function public.import_guest_snapshot(p_client_migration_id uuid, p_payload jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  current_user_id uuid := auth.uid();
  inserted_rows integer;
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_client_migration_id is null or p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Invalid guest snapshot' using errcode = '22023';
  end if;
  if octet_length(p_payload::text) > 2000000 then
    raise exception 'Guest snapshot exceeds the 2 MB limit' using errcode = '22023';
  end if;
  if jsonb_typeof(p_payload->'activities') = 'array' and jsonb_array_length(p_payload->'activities') > 1000 then
    raise exception 'Guest snapshot exceeds the activity limit' using errcode = '22023';
  end if;
  insert into public.guest_import_snapshots(user_id, client_migration_id, payload)
  values (current_user_id, p_client_migration_id, p_payload)
  on conflict (user_id) do nothing;
  get diagnostics inserted_rows = row_count;
  if inserted_rows = 1 then return 'imported_unverified'; end if;
  return 'already_imported';
end;
$$;
revoke all on function public.import_guest_snapshot(uuid, jsonb) from public, anon;
grant execute on function public.import_guest_snapshot(uuid, jsonb) to authenticated;
