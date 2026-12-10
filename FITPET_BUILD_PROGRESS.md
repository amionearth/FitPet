# FitPet build tracker

This tracker reflects the requested guest-first scope. The UI reference is visual guidance. Authentication is not part of this build: FitPet has no Google sign-in, account screen, or cloud credentials.

## Phase status

| Phase | Status | Evidence / remaining work |
|---|---|---|
| 0 — Repository audit | DONE | Reviewed the Vite/React app, local state, exercise flows, Vercel setup, and current feature limits. |
| 1 — Guest-first foundation | IMPLEMENTED | The app opens directly into the workout companion. Profile, pet, challenge, and activity data use local browser storage. Supabase auth and its setup/deletion files were removed. |
| 2 — Fitness tracking | PARTIAL | Manual workout logging and an experimental local pose counter exist. Camera calibration, broad exercise coverage, real route capture, and phone validation remain. |
| 3 — Real 3D pets | NOT STARTED | Current companion artwork is a species emoji. Licensed models, rigging, and animation are not included. |
| 4 — Progression | LOCAL ONLY | XP, coins, pet stats, and challenges work locally. Trusted server validation and sync are not implemented. |
| 5 — Battles and AR | NOT STARTED | Production battle and AR flows need server logic, model assets, and device validation. Development battle preview is not a multiplayer feature. |
| 6 — Nearby players and leaderboards | NOT STARTED | No location sharing, presence, consent controls, or server rankings. |
| 7 — AI coach | NOT STARTED | The current encouragement is local template text; no OpenAI service is connected. |
| 8 — UI redesign | IMPLEMENTED | Home and workout screens use the supplied charcoal, lime, lavender, and pink fitness direction, with responsive floating navigation. A live device visual review remains. |
| 9 — QA and deployment | PARTIAL | Production build and unit tests pass. Vercel deployment and real-device camera/GPS checks are not verified in this workspace. |

## Latest UI and guest-mode changes

- Removed the Google/email sign-in screen, Supabase browser client, account deletion endpoint, SQL auth migration, and Supabase package.
- Rebuilt the home dashboard around actual locally logged activity: seven-day XP bars, today’s growth, streak, challenge progress, companion status, and recent sessions.
- Rebuilt the workout screen with selectable exercises, manual logging, optional experimental camera counting, and workout history.
- Added a charcoal interface with lime challenge actions, lavender and pink activity cards, rounded surfaces, and floating bottom navigation.
- Removed obsolete cloud-account setup instructions. No secrets or environment variables are required to run the guest app.

## Current verification

- `npm run build`: PASS after guest-only cleanup and UI redesign.
- `npm test`: PASS — 4 tests passed.
- Auth scan: PASS — no sign-in implementation or provider references remain in the app; remaining references are the explicitly superseded legacy roadmap note.
- Vercel deployment and phone camera/GPS behavior: NOT VERIFIED.
