# FitPet production transformation tracker

This tracker follows the latest user brief. That brief restores real account sign-in (including Google OAuth) while retaining guest mode. The earlier guest-only decision is superseded. Progression formulas are preserved until an explicit versioned change is justified.

## Repository audit

- Frontend: Vite, React, TypeScript, React Router. Main application logic and route rendering live in a 132-line, heavily compressed App.tsx.
- Persistence: one localStorage AppData blob under fitpet:v1; legacy petfit:v1 is copied forward. No cloud persistence or schema validation.
- Profile/pet: one profile and one fox/bear/bird pet per local AppData. Requested dog/cat/fox/rabbit/bear species are not modeled yet.
- Progression: growthReward, stageForXp and petLifeState are client-side; XP and rewards are applied in App.logActivity. Preserve constants and legacy data.
- Camera: MediaPipe Tasks Vision Lite assets are local. PoseCounter directly gets camera frames and computes a few joint thresholds in one component; no shared pipeline, calibration, multi-exercise support, temporal smoothing, form validation, or recorded camera QA.
- GPS: current map route only checks one browser geolocation fix; development has a simulated run. MapLibre is installed but not used for live maps.
- Battles/shop: seeded battle opponents and leaderboard, local rating/rewards, and cosmetic purchase/equip are development-only. No secure battle backend.
- Pets/AR: no GLB assets or AR scene; model-viewer is installed but unused. Pet art is emoji.
- AI: coach text is local template output. No OpenAI server dependency or API integration.
- Mobile: no Capacitor project, native step sensor, Health Connect integration, or Android configuration.
- Backend/deploy: Vercel SPA rewrite and api/health.ts exist. No Supabase client, migrations, Edge Functions, credentials, or database project configuration on the current branch.
- Tests: four progression unit tests pass; no auth, database, integration, E2E, camera, GPS, or device tests.
- Git at audit: branch main, clean at 76f019d; origin points to amionearth/FitPet.

## Phase plan

| Phase | Status | Current evidence / remaining work |
|---|---|---|
| 0 — Repository audit | COMPLETE | Reviewed routes, core data, progression, camera, GPS, battle, AI, deployment, docs, and available assets. This plan records the actual implementation. |
| 1 — Production foundations | IN PROGRESS | Restore Supabase JS, real email/Google auth, session restore/reset, profiles with RLS, safe idempotent guest snapshot import, deletion endpoint, and setup docs. No project URL, keys, or Google OAuth config are available, so live account acceptance cannot be completed here. |
| 2 — Real fitness tracking | NOT STARTED | Shared local pose pipeline, calibration/quality checks and validated exercises; real GPS route capture/filtering/maps; native step counter where available. |
| 3 — Real 3D pets | NOT STARTED | Dog, cat, fox, rabbit and bear GLB characters, rig/animation, collection and active main pet. Blender/device assets or a documented source workflow are required. |
| 4 — Server-owned progression | NOT STARTED | Versioned ruleset and secure idempotent server awards for verified activity, pet care, challenges, coins and inventory. Preserve existing formula and profile history. |
| 5 — Battles and AR | NOT STARTED | Deterministic server-authoritative turn engine, persisted matches/events, 3D/AR presentation with capability fallback, and 2D battle flow. |
| 6 — Nearby players and leaderboards | NOT STARTED | Opt-in short-lived presence, coarse distance, invitations/block/report, and real paginated server leaderboards. |
| 7 — OpenAI coach | NOT STARTED | Secure server integration with Responses for short replies and official Agents capability where supported; consent, schemas, limits, logging, and fallback required. |
| 8 — Full UI redesign | TESTED — DEVICE TEST PENDING | Home/workout visual refresh is present. Auth, pet, GPS, challenge, battle, collection and settings need coherent screen work and responsive review. |
| 9 — QA and deployment | NOT STARTED | Automated security/integration/E2E, real Android QA, performance checks, production service configuration and deployment verification. |

## Phase 0 / Phase 1 execution plan

1. Reuse the existing React/Vite stack and preserve localStore, XP formulas, care behavior, and feature routes.
2. Add a single optional Supabase browser client configured only with URL and publishable key.
3. Add welcome, email sign-up/sign-in, Google OAuth, forgot/reset, verification, session callback, sign-out and guest choice.
4. Keep an existing local journey usable offline; save a guest snapshot once per authenticated account as immutable, explicitly unverified history.
5. Create profiles, ownership-safe RLS, auth-user profile bootstrap, transactional snapshot import, deletion function and database policy tests.
6. Sync only profile fields with a documented cloud/local conflict rule; do not grant cloud XP, coins, stats, or ranks from client-reported data.
7. Add focused tests for schemas, auth flow helpers and snapshot idempotency contract; run build/test and preview-route checks.
8. Record credential/database/Google-console/device acceptance as pending rather than reporting it as passed.

## Implementation notes and limits

- Local activity rewards, battles and purchases remain untrusted until Phase 4/5. Production UI must disclose and gate unfinished online actions.
- Guest history imported from a browser is a user-supplied snapshot and must never count as verified activity or server-authoritative rewards.
- Real Google OAuth requires a Supabase project, Google OAuth client credentials, and allowed redirect URLs; these are absent in this workspace.
- Real database, Edge Function, OAuth and Android acceptance requires external project/device access.
- 3D animal assets need a repeatable, licensed source workflow; do not present emoji or unrelated assets as finished GLB characters.

## Verification record

- Before this transformation: npm run build PASS; npm test PASS (4 tests); local preview returned HTTP 200 for /, /train and /profile.
- Current branch has no Supabase credentials or OAuth console setup.
- Update this tracker after each implementation batch with files, tests, results, device checks and blockers.
