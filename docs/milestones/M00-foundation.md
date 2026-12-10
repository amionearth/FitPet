# M00 — Foundation + first deploy
**Budget:** 0.5h  |  **Tag:** `part-0-done`  |  **Showcase:** nothing yet; this proves the pipeline.

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M00 only. Then run the After-Session Protocol and stop.

## Goal
A deployable skeleton: builds, routes, deploys to Vercel over HTTPS, with the architecture in place so every later milestone just plugs in.

## Prerequisites
Fresh folder `petfit-web` with `AGENTS.md` and `docs/` copied in; git initialized.

## Build tasks (in order)
1. Scaffold Vite + React + TypeScript in the CURRENT folder (do not create a nested folder; keep AGENTS.md and docs/). Check current Vite docs for the exact command.
2. Add Tailwind (follow current Tailwind + Vite docs), React Router, Zustand, zod, vitest (+ @testing-library not required).
3. Create folders: `src/config`, `src/data`, `src/lib`, `src/screens`, `src/components`, `src/store`, `api/`, `scripts/`, `public/models`, `supabase/migrations`.
4. Create empty-but-typed modules: `src/config/game.ts` (export constants from REFERENCE.md sections 5-9), `src/config/exercises.ts` (all 15 exercises from REFERENCE.md section 1, typed), `src/config/shop.ts` (empty array for now).
5. Data layer skeleton: `src/data/types.ts` (Profile, Pet, Activity, etc. as needed later, keep minimal), `src/data/DataStore.ts` (interface), `src/data/localStore.ts` (localStorage implementation, versioned key `petfit:v1`), `src/data/index.ts` (exports `getStore()`; chooses supabase if configured and signed in, else local). Supabase implementation arrives in M01.
6. App shell: bottom tab navigation (Home, Train, Map, Battle, Shop, Profile) with placeholder screens; dark mobile-first theme; a PWA-ready `index.html` (theme-color, viewport-fit=cover).
7. `vercel.json`: SPA rewrite for everything except `/api/` paths. `.env.example` with all variables from BUILDER.md section 9. `.gitignore` (node_modules, dist, .env, clips/).
8. `package.json` scripts: `dev`, `build`, `test`, `lint` (if ESLint included), and placeholder `setup:models` (implemented in M03).
9. A trivial serverless function `api/health.ts` returning `{ ok: true, time }` to prove `/api` works on Vercel.
10. README.md: what it is, local run, env vars, deploy to Vercel, deploy to Render (see BUILDER.md section 10).

## Acceptance tests
- `npm run build` passes; `npm run dev` shows the tab shell with all 6 placeholder screens.
- Refresh on a non-root route (for example `/map`) works locally via preview (`npm run preview`).
- `/api/health` is present and typed (it is testable only after deploy).
- `exercises.ts` contains exactly 15 entries matching REFERENCE.md.

## Human steps
1. Push to GitHub. Import in Vercel (preset: Vite). Deploy.
2. Open the live URL on your phone. Visit `/api/health` and a deep link like `/map` to confirm both work.

## Cut list
Skip: README polish, Render notes, vitest setup (add it in M04).

## Fail-safe
If Tailwind setup fights you, use plain CSS modules and move on; style is not the goal today.
