create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Trainer' check (char_length(display_name) between 1 and 40),
  age smallint check (age between 10 and 100),
  height_cm numeric(5,2) check (height_cm between 100 and 230),
  weight_kg numeric(5,2) check (weight_kg between 25 and 250),
  goal text check (goal in ('lose_fat','build_muscle','stay_fit')),
  fitness_level text check (fitness_level in ('beginner','intermediate','advanced')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_fitpet_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,display_name)
  values(new.id,coalesce(nullif(left(new.raw_user_meta_data->>'display_name',40),''),'Trainer'))
  on conflict(id) do nothing;
  return new;
end; $$;

drop trigger if exists on_fitpet_user_created on auth.users;
create trigger on_fitpet_user_created after insert on auth.users
for each row execute function public.handle_new_fitpet_user();

alter table public.profiles enable row level security;
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid())=id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid())=id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);

grant select,insert,update on public.profiles to authenticated;
revoke all on public.profiles from anon;
