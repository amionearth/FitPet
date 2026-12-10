# M01 — Login, guest mode, onboarding
**Budget:** 0.75h  |  **Tag:** `part-1-done`  |  **Showcase:** "Secure login with an offline guest mode."

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M01 only. Then run the After-Session Protocol and stop.

## Goal
Users can sign up / log in with Supabase (email+password and Google), or continue as a guest with localStorage. After login a 3-step onboarding collects body stats and goal. The whole app works with no backend in guest mode.

## Prerequisites
M00 done. Human has a Supabase project with URL + anon key (can be added later; code must degrade to guest mode when missing).

## SQL (save as `supabase/migrations/001_profiles.sql`)
```sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text, age int, height_cm numeric, weight_kg numeric,
  goal text check (goal in ('lose_fat','build_muscle','stay_fit')),
  level text check (level in ('beginner','intermediate','advanced')) default 'beginner',
  injuries text,
  coins int not null default 0,
  streak int not null default 0,
  rest_tokens int not null default 2,
  rating int not null default 1000,
  onboarded boolean not null default false,
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "profiles select own" on public.profiles for select using (auth.uid() = id);
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)));
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
```

## Build tasks
1. `src/lib/supabase.ts`: create the client only if both env vars exist; export `isSupabaseConfigured`.
2. `src/data/supabaseStore.ts` implementing `DataStore` for profiles (more entities come in later milestones). `getStore()` returns it when signed in, else `localStore`.
3. Auth store (Zustand): session, mode (`'supabase' | 'guest' | 'none'`), actions `signUp`, `signIn`, `signInWithGoogle`, `signOut`, `continueAsGuest`.
4. Screens: Login/Signup (single screen with toggle), "Continue as guest" button, Google button (hide if not configured). Friendly error messages.
5. Route protection: unauthenticated and not-guest users go to `/login`. Guests see a small banner "Guest mode: data stays on this device."
6. Onboarding (3 steps, progress dots): (1) name, age; (2) height cm, weight kg, goal (lose fat / build muscle / stay fit), level (beginner/intermediate/advanced), optional injuries; (3) safety notice ("Stop if you feel pain or dizziness. Not medical advice.") with an "I understand" button. Save via the store, set `onboarded=true`.
7. Profile screen shows the saved info and a Sign out button. Migrating guest to account is NOT required.
8. Validate inputs with zod (age 10-100, height 100-230, weight 25-250).

## Acceptance tests
- With NO env vars: app works fully in guest mode; onboarding persists across refresh.
- With env vars: sign up, sign out, sign in works; profile row is created by the trigger; RLS blocks reading other users' rows.
- Refresh keeps the session.
- Invalid onboarding input is rejected with a clear message.

## Human steps
1. Supabase: run the SQL. Auth settings: turn email confirmation OFF (hackathon), set Site URL and Redirect URLs to your Vercel URL and `http://localhost:5173`. Enable Google provider only if you have time.
2. Vercel env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Redeploy.

## Cut list
Drop Google sign-in. Drop the guest banner. Keep email+password and guest.

## Fail-safe
If Supabase misbehaves on the day, demo guest mode and say "cloud login is wired up and works; guest mode is the offline path."
