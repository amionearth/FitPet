# M04 — XP, growth, and the pet life loop
**Budget:** 1h  |  **Tag:** `part-4-done`  |  **Showcase:** "Harder exercise + better form = a stronger pet."  (M01-M04 = minimum viable demo)

## Production transformation status

Server-owned progression is in progress. Migration `0002_server_owned_progression.sql` creates account pets and client-reported activity records; `award_activity` calculates XP, caps, stat growth, streaks, daily challenge rewards and coins in one locked, idempotent transaction. `purchase_cosmetic` prices items on the server. Authenticated workout logging calls the award RPC; guest progression stays local. Device submissions remain explicitly `client_reported`, not verified. The migration and pgTAP file still need a Supabase database run.

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M04 only. Then run the After-Session Protocol and stop.

## Goal
Workouts now change the pet. Compute XP with the hardness/intensity/form/load formulas, grow stats and stage, track hunger, mood and the daily streak, and show it all with satisfying feedback.

## Prerequisites
M02 (pets) and M03 (activities from the camera) done.

## Build tasks
1. `src/lib/xp.ts` (pure, tested): implement REFERENCE.md section 5 exactly: `workFor(exercise, rawValue)`, `intensity(...)` using the user's last-7-days average for that exercise, `loadFactor`, `sessionXp`, duration and streak bonuses, daily cap with 50% beyond 1000, stat gains by weights capped at 100, progression-cap check (weighted jump > 50% gets x0.5 and a warning). Unit tests with fixed numbers, including the daily cap and the demo multiplier.
2. `src/lib/pet.ts` (extend, tested): `applyGrowth(pet, growthXp, stats)`, stage transitions at the thresholds (return an `evolved: true` flag with old/new stage), hunger decay (4/hour from `last_active_at`), feeding (`growth_xp * 0.5`), mood from hunger + streak, Egg hatches on the first XP.
3. Streak logic in `src/lib/streak.ts`: day counts when the user earns >= 100 growth_xp; 1 free streak freeze per week; reset otherwise. Use local calendar days. Tested.
4. Wire the pipeline: on Save in `SummaryCard` (and manual bench log), compute XP, update the pet (`total_xp`, stats, hunger, `last_active_at`), update profile streak/coins (coins = growth_xp / 10), write the activity row with `session_xp` and `growth_xp`.
5. Bench press manual log screen: weight, sets, reps; uses the same pipeline; show the progression warning when triggered.
6. Result screen after saving: animated XP gain, stat bars that animate up, "hatched!" or "evolved!" celebration, coins earned. Use CSS animation; no heavy libs.
7. Home screen: hunger bar, mood label (simple emoji-free text/icon), streak counter, XP to next stage, today's growth_xp vs the 100 target.
8. Settings: Demo boost toggle (`DEMO_XP_MULTIPLIER = 10`) that multiplies growth XP so evolution is visible in minutes (clearly labelled "Demo mode").
9. History: recent workouts list with XP per workout.

## Acceptance tests
- Unit tests pass for xp, pet, streak (include: 20 push-ups at form 0.9 gives expected XP; weighted lifts scale with bodyweight; daily cap halves the excess).
- A saved squat workout raises XP, stats and (in demo boost) triggers Egg to Baby to Teen.
- Hunger decays with time (use a debug "advance 6 hours" button) and refills with workouts.
- Streak increments after a day with >= 100 growth_xp; a missed day resets unless a freeze exists.
- Pet and profile persist after refresh in both backends.

## Human steps
Run a real set on camera on the phone, see the pet grow. Record M04.mp4 (camera set -> XP animation -> pet evolves).

## Cut list
Drop the bench-press manual log, drop history list, drop streak freeze.

## Fail-safe
If real tracking is flaky on the day, use the Demo boost plus a "manual +reps" debug button (clearly labelled) to show the growth loop. Say so honestly.
