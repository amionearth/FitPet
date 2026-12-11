# FitPet build progress

## Current pointer
**NEXT MILESTONE: M04 — server-owned progression integration checks**

The detailed phase plan, audit, evidence and blockers are maintained in FITPET_BUILD_PROGRESS.md.

## Current status
| Phase | Status | Remaining evidence |
|---|---|---|
| M00 — Repository audit | COMPLETE | Repository architecture and limitations have been inspected and documented. |
| M01 — Accounts and profile | IMPLEMENTED — NOT VERIFIED | Frontend, migration and Edge Function code exist. Google sign-in is omitted by user direction. Live Supabase email, reset, RLS tests and delete acceptance need project credentials and a running local/remote project. |
| M02 — Fitness tracking | TESTED — DEVICE TEST PENDING | Pose logic, filtered GPS sessions, native Android step sensor and map fallback exist; no phone is attached. |
| M03 — 3D pets | TESTED — DEVICE TEST PENDING | Six procedural GLBs render in browser onboarding, home and profile. Android, AR and skeletal-rig QA remain. |
| M04 — Server progression | IN PROGRESS | Authenticated RPC integration plus SQL for server-calculated XP, pet stats, streaks, daily challenge coins and cosmetic purchases. Live Supabase migration/RLS acceptance remains. |
| M05 — Battles and AR | NOT STARTED | Server combat engine, persisted matches, real models and device-aware AR fallback. |
| M06 — Nearby players and leaderboards | NOT STARTED | Explicit opt-in presence and server-ranked real users. |
| M07 — OpenAI coach | NOT STARTED | Secure backend AI service and validated tools. |
| M08 — UI redesign | TESTED — DEVICE TEST PENDING | Dashboard, guest/account screens and 3D pet surfaces were smoke-checked in browser; phone review remains. |
| M09 — QA and deployment | IN PROGRESS | 17 unit tests, GLB validation, zero-vulnerability audit, browser smoke checks and Android debug build pass; database/device/deployment checks remain. |

## Existing working features to preserve
Manual workout logging, local guest persistence, current XP formula and caps, stat growth, pet stages/care, daily challenges, cosmetics, safety copy, MediaPipe local assets, and responsive routing.

## Known demo limitations
Camera counting still needs phone validation, background GPS/step collection is limited, battles and shop remain production-gated, and the coach is a local template. These must not be described as finished integrations.
