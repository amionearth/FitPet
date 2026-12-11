# FitPet production transformation tracker

This tracker follows the current user direction: keep local guest play, do not require Google sign-in, and use the supplied fitness UI reference. Optional email/password cloud accounts remain available when Supabase is configured. Progression formulas are preserved until an explicit versioned change is justified.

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
| 0 — Repository audit | COMPLETE | Reviewed routes, core data, progression, camera, GPS, battle, AI, deployment, docs, and assets. The prior guest-only instruction was superseded by the latest pasted request for accounts plus guest mode. |
| 1 — Production foundations | IMPLEMENTED — NOT VERIFIED | Supabase email/password and guest paths, profile/RLS migration, idempotent unverified guest import, deletion Edge Function, and setup docs exist. Google sign-in is omitted by user direction. Live Supabase acceptance remains pending. |
| 2 — Real fitness tracking | TESTED — DEVICE TEST PENDING | Shared on-device MediaPipe angle pipeline with calibration, visibility/framing checks, smoothing and temporal state machine; filtered live GPS route sessions with pause/recovery and MapLibre integration; native step sensor with local daily persistence. Build and pure-logic tests pass; real phone camera/GPS/sensor validation is pending, and a production map style URL is not configured. |
| 3 — Real 3D pets | TESTED — DEVICE TEST PENDING | Six locally bundled GLBs and ten named node-animation clips each; model previews appear in onboarding/home/profile/development battle. Browser rendering passed with no console errors. Procedural node animation is not a professional skeletal rig; Android/AR tests remain. |
| 4 — Server-owned progression | IN PROGRESS | Migration adds account pets, idempotent server-calculated XP/stat/coin awards, daily squat challenge rewards, and server-priced cosmetics. Authenticated workouts call the award RPC. Device submissions remain explicitly `client_reported`; SQL/RLS tests need a live Supabase database. |
| 5 — Battles and AR | NOT STARTED | Deterministic server-authoritative turn engine, persisted matches/events, 3D/AR presentation with capability fallback, and 2D battle flow. |
| 6 — Nearby players and leaderboards | NOT STARTED | Opt-in short-lived presence, coarse distance, invitations/block/report, and real paginated server leaderboards. |
| 7 — OpenAI coach | NOT STARTED | Secure server integration with Responses for short replies and official Agents capability where supported; consent, schemas, limits, logging, and fallback required. |
| 8 — Full UI redesign | TESTED — DEVICE TEST PENDING | Home/workout visual refresh is present. Auth, pet, GPS, challenge, battle, collection and settings need coherent screen work and responsive review. |
| 9 — QA and deployment | IN PROGRESS | Web build, 17 unit tests, six GLB checks, dependency audit, browser smoke checks, Capacitor sync and Android debug APK build pass. Database integration, real-device QA and production deployment remain. |

## Phase 0 / Phase 1 execution plan

1. Reuse the existing React/Vite stack and preserve localStore, XP formulas, care behavior, and feature routes.
2. Add a single optional Supabase browser client configured only with URL and publishable key.
3. Add welcome, optional email sign-up/sign-in, forgot/reset, verification, session callback, sign-out and guest choice. Google sign-in is out of scope per user direction.
4. Keep an existing local journey usable offline; save a guest snapshot once per authenticated account as immutable, explicitly unverified history.
5. Create profiles, ownership-safe RLS, auth-user profile bootstrap, transactional snapshot import, deletion function and database policy tests.
6. Sync only profile fields with a documented cloud/local conflict rule; do not grant cloud XP, coins, stats, or ranks from client-reported data.
7. Add focused tests for schemas, auth flow helpers and snapshot idempotency contract; run build/test and preview-route checks.
8. Record credential/database/device acceptance as pending rather than reporting it as passed.

## Implementation notes and limits

- Local activity rewards, battles and purchases remain untrusted until Phase 4/5. Production UI must disclose and gate unfinished online actions.
- Guest history imported from a browser is a user-supplied snapshot and must never count as verified activity or server-authoritative rewards.
- Optional cloud email accounts require a Supabase project and credentials; these are absent in this workspace.
- Real database, Edge Function, OAuth and Android acceptance requires external project/device access.
- 3D animal assets need a repeatable, licensed source workflow; do not present emoji or unrelated assets as finished GLB characters.

## Phase 1 implementation batch

- Added the UI design skill at .agents/skills/petfit-ui-design/SKILL.md from the supplied design skill file and kept the existing shared visual system.
- Added AuthProvider, AuthScreen, Supabase client configuration, email validation tests, cloud profile read/write, and consent-based guest snapshot import.
- Added supabase/migrations/0001_production_foundation.sql with profile constraints, user bootstrap, RLS, immutable import snapshots, and an authenticated idempotent import RPC.
- Added a database RLS test file and a JWT-verified account deletion Edge Function. Neither has run against a Supabase instance yet.
- Updated profile onboarding with optional body measurements, preferred activities, daily step target, and workout days. Existing guest/local store and progression values remain intact.
- Updated README, .env.example, M01 scope, Builder setup notes, and this tracker.

## Verification record

- Before this transformation: npm run build PASS; npm test PASS (4 tests); local preview returned HTTP 200 for /, /train and /profile.
- Current frontend: `npm run build` PASS; `npm test` PASS — 17 tests in 6 files; `npm run assets:validate` PASS for all six GLBs; `npm audit` PASS with 0 advisories.
- Supabase CLI: version 3.6.0 available via npx. supabase start FAILED because Docker Desktop's Linux engine is not running; database migrations/RLS tests were not executed.
- Environment: no .env project credentials are present; cloud profile, guest import, and account deletion are NOT VERIFIED against a real project. Google sign-in is not part of the requested login flow.
- Current branch has no Supabase credentials or OAuth console setup.
- Phase 2 adds a Capacitor Android shell. A debug APK compiles with a verified project-local JDK 21; no emulator or physical device is attached for sensor acceptance.
- Browser preview verified guest profile creation, workout logging and reward display, GPS map fallback, profile pet rendering, and production battle/shop gates. Console had no errors after the GLB accessor fix.
- Phase 2: Capacitor sync and Android `assembleDebug` PASS with project-local JDK 21. No emulator or phone is attached, so camera/GPS/step acceptance remains pending.
- Phase 3: six bundled animal GLBs (36–39 KB each). The validator checks GLB structure, accessor bounds/alignment, node graph, and animation samples; browser rendering passed. The rig is procedural node animation, not a professional skeletal rig.
- Phase 4: added `0002_server_owned_progression.sql`, its pgTAP test, and authenticated workout RPC wiring. SQL tests have not run because Docker is unavailable and there are no Supabase credentials.
- Production bundle retains a lazy model-viewer chunk of 1.02 MB raw / 290 KB gzip; Vite reports a >500 KB chunk warning.
- Update this tracker after each implementation batch with files, tests, results, device checks and blockers.
