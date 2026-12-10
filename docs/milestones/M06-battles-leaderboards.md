# M06 — Battles + leaderboards
**Budget:** 1.25h  |  **Tag:** `part-6-done`  |  **Showcase:** "Same abilities, different power: training decides the build."

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M06 only. Then run the After-Session Protocol and stop.

## Goal
Async pet battles against other players' saved pets or seeded fake players, with a deterministic simulation and an animated replay. Rating changes, coin rewards, and two leaderboards (pet rating, weekly XP) that work with Supabase or with seeded data.

## Prerequisites
M04 done (stats exist), M02 abilities.

## SQL (`supabase/migrations/004_battles.sql`)
```sql
create table public.battles (
  id uuid primary key default gen_random_uuid(),
  attacker_id uuid not null references auth.users(id) on delete cascade,
  defender_label text not null,
  defender_pet jsonb not null,
  winner text not null check (winner in ('attacker','defender')),
  log jsonb not null,
  rating_delta int not null default 0,
  created_at timestamptz default now()
);
alter table public.battles enable row level security;
create policy "battles own all" on public.battles for all using (auth.uid() = attacker_id) with check (auth.uid() = attacker_id);

-- Public leaderboards expose ONLY non-sensitive fields.
create view public.leaderboard_pets as
  select p.id as user_id, p.name, p.rating, pt.stage, pt.species, pt.stats
  from public.profiles p left join public.pets pt on pt.user_id = p.id and pt.alive;
create view public.leaderboard_weekly as
  select a.user_id, pr.name, sum(a.growth_xp) as weekly_xp
  from public.activities a join public.profiles pr on pr.id = a.user_id
  where a.created_at >= date_trunc('week', now())
  group by a.user_id, pr.name;
grant select on public.leaderboard_pets, public.leaderboard_weekly to anon, authenticated;
```
Note: views run with owner privileges and bypass RLS by design; they expose only name, rating, stage, species, stats, weekly_xp.

## Build tasks
1. `src/lib/battle.ts` (pure, tested): REFERENCE.md section 8. Derived stats, seeded RNG (mulberry32), turn order by SPD, basic attack, 4 shared abilities with cooldowns using `computeAbilities`, simple AI heuristic, max 30 turns, deterministic log (array of events: actor, action, value, hp after). Unit tests: same seed gives the same log; stronger stats win most of 200 seeded battles.
2. `src/lib/rating.ts`: ELO K=32 plus coin rewards. Tested.
3. `src/data/seedPlayers.ts`: 20 fake players with names, species, stage, stats spread across levels, ratings 800-1500, weekly XP. Names should feel local and fun (Kerala flavored is fine).
4. DataStore: `listOpponents()`, `listLeaderboardPets()`, `listLeaderboardWeekly()`, `saveBattle()`, `updateRating()`. Supabase implementation reads the views (excluding yourself) and merges seeded players when fewer than 10 real players exist; local store uses seeded data only. Clearly mark seeded players with a small "bot" tag.
5. Screens:
   - `BattleScreen`: pick an opponent card (name, species, stage, rating, key stats), "Fight" button.
   - `BattleReplay`: animated HP bars for both pets, a scrolling event log, ability names with numbers, speed controls (1x/2x/skip). CSS animation; no heavy libs. Both pets rendered with `PetView` (static, small) or simple cards if performance is poor.
   - Result: win/lose, rating delta, coins, "Rematch".
   - `LeaderboardScreen`: tabs "Pets (rating)" and "This week (XP)", highlight the current user, league badge by rating band (Bronze < 1000, Silver 1000-1299, Gold 1300+).
6. A daily battle limit of 5 (config) to avoid grinding; show remaining fights.
7. After a battle, store the result and update profile rating/coins through the data layer.

## Acceptance tests
- Unit tests pass (determinism, balance sanity, rating math).
- Fight a seeded opponent: replay plays, result updates rating and coins, leaderboard reflects it (local store).
- With Supabase: two real accounts appear on each other's opponent list and on the leaderboard (human test; optional).
- Leaderboards still render when offline (seeded fallback).

## Human steps
Run the SQL. Fight 2-3 battles on the phone. Record M06.mp4 (pick opponent -> replay -> leaderboard).

## Cut list
Drop speed controls, drop league badges, drop the daily limit, drop Supabase leaderboards (keep seeded).

## Fail-safe
Seeded opponents and leaderboards need no backend, so this always demos.
