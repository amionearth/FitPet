# FitPet production transformation tracker

This tracker follows the scope in the user's pasted “Complete Production Transformation” request. The attached `petfit-ui-design-skill.md` is visual guidance, not feature scope. No feature is marked complete until its backend (where required), tests, and device checks have passed.

## Phase status

| Phase | Status | Current evidence / remaining work |
|---|---|---|
| 0 — Repository audit | IMPLEMENTED — NOT VERIFIED | Reviewed routes, state/data layer, dependencies, Supabase migrations, camera model, Vercel setup, and gaps. Audit findings below. |
| 1 — Production foundations | IN PROGRESS | Added optional Supabase browser client, email/password and Google OAuth UI, reset flow, session restore, own-profile RLS migration, and authenticated onboarding profile upsert. Demo battle/shop controls are hidden in production builds. No project URL/key supplied; cloud flows and SQL are not deployed/verified. No cloud data sync or idempotent guest migration yet. |
| 2 — Real fitness tracking | IN PROGRESS | Existing experimental pose counter stays local and has local assets. It lacks calibration, shared video pipeline, rigorous form/confidence checks, all-exercise support, GPS route session, and Android sensor step counter. |
| 3 — Real 3D pets | NOT STARTED | Current visual assets are emoji. No licensed/cohesive GLBs, rigging, or animation pipeline. |
| 4 — Server-authoritative progression | NOT STARTED | XP, coins, pet stats, challenges, and shop still mutate in the browser. No trusted server award transaction. |
| 5 — Battles and AR | NOT STARTED | Battle is a client-side simulation; no AR-capable GLB, server match engine, or battle history. |
| 6 — Nearby players and leaderboards | NOT STARTED | Only local seeded entries; no opt-in presence, consent, block/report, or backend rankings. |
| 7 — OpenAI coach | NOT STARTED | Coach is local template text. No server OpenAI integration, credentials, or validation. |
| 8 — Final UI redesign | IN PROGRESS | Existing dark/lime screens retained; auth adds the same rounded dark surfaces with lavender status accents. Full design-system/component audit remains. |
| 9 — QA and deployment | IN PROGRESS | Local build/tests pass from earlier changes. Cloud auth needs credentials; Android, deployment identity, real device, security and performance QA remain. |

## Phase 0 audit

- Framework: Vite, React, TypeScript, React Router. `src/App.tsx` owns most route rendering and app/game state in one large component.
- Existing state/data: `src/data/localStore.ts` is the only store. `getStore()` returns local storage only. `AppData` combines profile, pet, activities, inventory, challenge, and demo mode into one local document.
- Auth: no previous client or auth store existed. Supabase JS dependency was already installed. Project URL and public key are blank in `.env.example`.
- Database: `supabase/migrations/` was empty except `.gitkeep`.
- Exercise: MediaPipe Lite model and WASM are checked into `public/`; `PoseCounter` performs basic angle-threshold reps for selected exercises, but has no camera calibration/form validation and is untested on a device.
- Location: current Map screen only requests one position and can create a simulated run; it does not record routes.
- 3D/AR: `@google/model-viewer` and Three are installed, but there are no animal GLBs or AR flow.
- Battle/leaderboards/shop: battle is random/client-side; rankings are local; shop inventory and coins are client-controlled.
- Backend: only `api/health.ts`; no secure gameplay/API functions. Vercel SPA rewrite excludes `/api/*`.
- Mobile: no Capacitor/Android project or step-counter integration.
- QA: progression unit tests exist; no auth/database/E2E/device tests.

## Changes in this batch

- `src/lib/supabase.ts`: initializes Supabase only when a URL and publishable/anon key are supplied; no service-role key is used in the browser.
- `src/screens/AuthScreen.tsx`: email sign-up/sign-in, Google OAuth, password reset and password update with validation and friendly unavailable/error states.
- `src/App.tsx`: session restore/listener and account route/actions, preserving guest mode. **Cloud game-data synchronization is still intentionally not claimed.**
- `supabase/migrations/0001_production_foundation.sql`: profile table, auth-user trigger, constraints, grants and own-row RLS policies.
- `.env.example`: documents the public browser key and keeps server keys separate.

## Required external setup / blockers

1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in local/Vercel settings.
2. Apply `supabase/migrations/0001_production_foundation.sql` to the Supabase project.
3. Configure Google provider and allowed redirect URLs in Supabase Auth if Google login is desired.
4. Test email confirmation and password reset using a real inbox.
5. Apply the migration and test that snapshot import is idempotent, stays private, and cannot modify active cloud progression.
6. Provide an Android device for camera, GPS, step sensor, AR, thermal and background behavior tests.
7. Vercel identity verification/deployment still requires the user's browser action.

## Verification record

- `npm run build`: PASS after the auth UI/client additions.
- `npm test`: PASS, 7 progression and auth-input validation tests.
- Supabase migration/auth: IMPLEMENTED — NOT VERIFIED (no credentials/project access in this workspace).
- Device and production deployment: NOT TESTED.
