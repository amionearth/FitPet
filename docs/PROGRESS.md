# FitPet build progress

## Current pointer
**NEXT MILESTONE: M02 fitness tracking and companion polish**

## Milestone status
| ID | Name | Status | Evidence / remaining work |
|---|---|---|---|
| M00 | Foundation + first deploy | PARTIAL | Vite app builds; Vercel deployment and phone review still need verification. |
| M01 | Guest profile + onboarding | DONE | Local guest profile and companion setup persist in browser storage. Login and cloud accounts are out of scope. |
| M02 | Pets + AR + abilities | PARTIAL | Companion stages and stats work locally; only emoji artwork, no 3D model or AR flow. |
| M03 | Camera exercise tracking | PARTIAL | Experimental MediaPipe counter supports selected movements; needs camera-angle and device validation. |
| M04 | XP, growth, pet life loop | LOCAL ONLY | Progression, streaks, care state, and challenge rewards run in the browser. |
| M05 | GPS tracking + map | PARTIAL | Location permission check exists; live route recording is not implemented. |
| M06 | Battles + leaderboards | DEMO ONLY | Seeded local battle preview; no multiplayer or server-backed leaderboard. |
| M07 | Shop + coins | DEMO ONLY | Local cosmetic catalog; production purchase flow is not implemented. |
| M08 | Coach + plan | LOCAL ONLY | Template encouragement and static guidance; no AI service is connected. |
| M09 | Care, revival, challenges | PARTIAL | Local care state and daily challenge exist; full validation and countdown QA remain. |
| M10 | Demo mode + polish | PARTIAL | Development seed/reset controls exist; phone, install, accessibility, and performance review remain. |

## What works
- Vite, React, and TypeScript production build.
- Guest-first app entry with local browser persistence and no sign-in screen.
- Profile and companion setup, exercise selection, manual workout logging, activity history, and local progression.
- Seven-day activity summary, daily challenge progress, streak and pet growth on the redesigned dashboard.
- Experimental local camera rep counter for selected movements.
- Unit coverage for progression rules.

## Known limitations / verification
- The guest journey lives in this browser. Clearing site storage or switching devices loses access to it.
- Camera rep counting is experimental and needs validation on a physical phone.
- Map checks location permission but does not record a real route.
- Battle and shop are development previews; online opponents, cloud save, secure server rewards, and payments are not implemented.
- Real 3D/AR pets and AI coaching are not implemented.
- Vercel hosting and phone QA remain unverified.

## Detailed current tracker
See FITPET_BUILD_PROGRESS.md. It records the current guest-only scope and verification state.
