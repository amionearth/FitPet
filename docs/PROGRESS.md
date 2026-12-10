# FitPet build progress

## Current pointer
**NEXT MILESTONE: M01 completion / phone deployment QA**

## Milestone status
| ID | Name | Status | Deployed & phone-tested | Notes |
|---|---|---|---|---|
| M00 | Foundation + first deploy | partial | no | SPA shell builds; Vercel identity verification/deployment still pending. |
| M01 | Guest profile + onboarding | partial | no | Guest profile, pet selection, body stats, goal and bounds checks persist locally. Supabase email/Google authentication and own-profile persistence are wired but not configured or verified; guest data sync remains unimplemented. |
| M02 | Pets + AR + abilities | partial | no | Three species and evolving stats/stages; emoji art only, no GLB/model-viewer or AR. |
| M03 | Camera exercise tracking | partial | no | Local MediaPipe Lite model/WASM setup and experimental pose counter for selected reps; camera-angle/form thresholds need phone validation. |
| M04 | XP, growth, pet life loop | partial | no | Formula, caps, stats, stages, hunger replenishment, streak, coins, coach template and unit tests. |
| M05 | GPS tracking + map | partial | no | Permission check and clearly labelled simulated run; no live route recording/classifier/map tiles. |
| M06 | Battles + leaderboards | partial | no | Seeded local opponents, simplified battle replay/log and local ratings/leaderboard. Not deterministic or multiplayer. |
| M07 | Shop + coins | partial | no | Eight cosmetic catalog items, local purchase/equip, balance checks; pet visuals do not yet reflect the equipped art. |
| M08 | LLM coach + plan | partial | no | Deterministic local coach reaction and static plan. No server LLM endpoint/API key integration. |
| M09 | Care, revival, challenges | partial | no | Derived inactivity state, rest token, daily challenge and basic revival challenge. No server memorial/challenge persistence or full countdown QA. |
| M10 | Demo mode + polish | partial | no | Seed/reset controls, demo script, manifest, responsive feature screens. No phone/Lighthouse/offline install verification. |

## What works
- Vite + React + TypeScript production build.
- Six routes and offline guest persistence through versioned localStorage.
- Guest onboarding, species selection, profile summary, stats and activity history.
- Manual exercise logging with session/daily XP caps, streak/duration bonuses, demo multiplier, stat growth, coins and weight-jump caution.
- Daily challenge progress, pet stages/care state, seeded battle, local leaderboard, cosmetic purchase/equip, demo seed and reset.
- Lazy-loaded MediaPipe counter uses local model/WASM assets for selected reps; camera frames are not uploaded.
- Pure progression unit tests for XP caps, stages, and inactivity states.

## Known limitations / human setup
- Vercel project import stopped at identity verification. Finish the verification in the browser, return to the deployment page, then click Deploy.
- Supabase project/keys and schema are not connected. OpenAI credentials are not used.
- Live GPS route recording/classification, real AR pet models, multiplayer opponents, and server-side progression validation remain unimplemented.
- Camera rep count thresholds and performance have not been validated on a physical phone; manual workout logging remains the supported fallback.
- Device testing is required for permissions, PWA install, actual camera/location/AR, and the deployed `/api/health` endpoint.

## Verification record
- `npm run build`: PASS.
- `npm test`: PASS (7 progression and auth-input checks).
- Local HTTP smoke: PASS for Home, five deep links and PWA manifest.
- Camera permissions, rep-count accuracy, AR, GPS and deployed `/api/health`: NOT TESTABLE HERE; no phone test was run and Vercel identity verification is pending.

## Decisions log
- Keep guest/localStorage usable without accounts or network.
- Label simulated activities and seeded users explicitly; do not claim camera/GPS verification is working.
- Continue partial milestone completion in this batch as requested by the user, while retaining individual gaps above.

## Human notes
- (add Vercel verification result, phone model, and device-test findings here)
