# M09 — Death, revival, challenges, recommendations
**Budget:** 0.5h  |  **Tag:** `part-9-done`  |  **Showcase:** "Stop moving and your pet dies; revive it with a real challenge."

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M09 only. Then run the After-Session Protocol and stop.

## Goal
Add the stakes and the daily hook: inactivity states, a death countdown, rest-day tokens, a memorial, revival challenges scaled to level, daily challenges, and a simple rule-based recommender.

## Prerequisites
M04 done (hunger, streak). M05 helps for the run challenge.

## SQL (`supabase/migrations/006_challenges.sql`)
```sql
create table public.memorials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_name text not null, species text not null, stage text not null,
  days_lived int not null, total_xp numeric not null,
  created_at timestamptz default now()
);
create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('daily','revival')),
  spec jsonb not null,            -- e.g. {"exerciseId":"squat","target":80} or a mixed list
  progress jsonb not null default '{}',
  status text not null default 'active' check (status in ('active','done','expired')),
  expires_at timestamptz,
  created_at timestamptz default now()
);
alter table public.memorials enable row level security;
alter table public.challenges enable row level security;
create policy "memorials own all" on public.memorials for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "challenges own all" on public.challenges for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

## Build tasks
1. `src/lib/lifecycle.ts` (pure, tested): from `last_active_at`, rest tokens and now, return the pet state: `fine | hungry | weak | critical | dead` per REFERENCE.md section 6 (1-2 days hungry, 3-4 weak with -20% stats while weak, 5 days critical with a 48 h countdown, then dead). Rest Day token (2/month): pauses for 24 h; track usage. Tested with fake clocks.
2. On app open and after each workout, re-evaluate the state. Persist `critical_until`, `alive`, `died_at`. Show state banners and a countdown on Home when critical.
3. Death flow: mark the pet dead, write a memorial row, show a memorial screen (name, species, stage reached, days lived, total XP) with a respectful tone and a "Revive" call to action.
4. Revival challenges (REFERENCE.md section 10), scaled by the profile level; progress is counted ONLY from real tracked activities created after the challenge started (camera, GPS or manual); allow splitting across the day. Completing it creates a new Egg (character select again) with the legacy bonus applied to the first XP gains.
5. Daily challenge generator (`src/lib/challenges.ts`): one challenge per day, deterministic per (user, date), from the recommender; reward 25 coins and bonus XP; shows on Home with progress.
6. `src/lib/recommend.ts`: rule-based `recommend(history, goal, level)` -> picks the least-trained stat of the last 7 days, avoids the same stat two days in a row, respects level volume caps, outputs 3 suggested exercises with targets. Tested.
7. Debug controls (`?debug=1`): "advance 1 day", "advance 6 days" to demo critical and death quickly; "complete revival" to test the flow.
8. Safety: show the safety line on revival and challenge screens; never imply the user must push through pain; mention Rest Day tokens.

## Acceptance tests
- Unit tests: lifecycle transitions across a simulated 7 days; rest token pauses the clock; revival target scaling by level; recommender avoids repeating the same stat.
- Debug: advance 6 days -> critical with countdown -> advance 3 more days -> dead -> memorial -> complete the challenge -> new Egg with the legacy bonus.
- Challenge progress only counts real activities (a unit test with a fake activity list).

## Human steps
Run SQL. Walk through the death and revival flow once with the debug controls. Record M09.mp4.

## Cut list
Drop the legacy bonus, drop mixed challenges (keep run and push-ups), drop daily challenge rewards (keep the display).

## Fail-safe
The debug "advance days" controls make this demoable in 30 seconds.
