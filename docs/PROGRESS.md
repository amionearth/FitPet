# PROGRESS.md — the builder's memory (update at the end of EVERY session)

> Codex: update this file during the After-Session Protocol. Humans: add notes in "Human notes".

## Current pointer
**NEXT MILESTONE: M01**   (change to the next ID after a milestone passes its acceptance tests)

## Milestone status
| ID  | Name                               | Status      | Tag            | Deployed & phone-tested | Notes |
|-----|------------------------------------|-------------|----------------|-------------------------|-------|
| M00 | Foundation + first deploy          | partial (see cut list) | part-0-partial | no                | Local shell and production build complete; deploy and API hosting remain unverified. |
| M01 | Login + guest mode + onboarding    | not started | part-1-done    | no                      |       |
| M02 | Low-poly pets + AR + abilities     | not started | part-2-done    | no                      |       |
| M03 | Camera exercise tracking           | not started | part-3-done    | no                      |       |
| M04 | XP, growth, pet life loop          | not started | part-4-done    | no                      |       |
| M05 | GPS tracking + map                 | not started | part-5-done    | no                      |       |
| M06 | Battles + leaderboards             | not started | part-6-done    | no                      |       |
| M07 | Shop + coins                       | not started | part-7-done    | no                      |       |
| M08 | LLM coach + plan (with fallbacks)  | not started | part-8-done    | no                      |       |
| M09 | Death, revival, challenges, recs   | not started | part-9-done    | no                      |       |
| M10 | Demo mode + polish + demo script   | not started | part-10-done   | no                      |       |

Status values: `not started` | `in progress` | `done` | `partial (see cut list)` | `broken`

## Decisions log (append only)
- M00 uses plain CSS per the milestone fail-safe; FitTrack's performance cues and petfit-web-ar's dark presentation inform the shell.
- M00 defaults to local guest storage until M01 adds authentication.

## Known issues
- `/api/health` requires Vercel deployment to execute; local Vite preview does not serve it.
- Git is not initialized in this folder, so the M00 commit and tag could not be created.

## What works right now (keep current)
- Vite + React + TypeScript foundation builds successfully.
- Six responsive routes render through SPA deep links; guest data uses versioned localStorage.
- Typed 15-exercise registry and baseline game constants are available.

## What is stubbed / fake
- Train, Map, Battle, Shop, and Profile are placeholder screens; tracking and game rewards are not active.
- Home pet illustration is a visual placeholder, not a loaded 3D model.

## Environment & external setup done
- [ ] GitHub repo created and pushed
- [ ] Vercel project imported, auto-deploy on push
- [ ] Supabase project created, SQL migrations run
- [ ] Supabase Auth: email confirmation OFF (hackathon), Site URL + Redirect URLs include the Vercel URL
- [ ] Vercel env vars set: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, OPENAI_API_KEY, OPENAI_MODEL
- [ ] Low-poly .glb models in public/models (or placeholders generated)

## Human notes (time spent, phone model, surprises)
- (none yet)

## Next session starts here
Run the builder. It will pick up **M01**.
