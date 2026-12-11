# FitPet milestone status

**Current focus:** real OpenStreetMap based GPS tracking with OpenFreeMap and MapLibre.

| Milestone | Status | Remaining evidence |
|---|---|---|
| M00 — Repository audit | COMPLETE | Current feature audit and task list are in `IMPLEMENTATION_AUDIT.md`. |
| M01 — Accounts and profile | IMPLEMENTED — NOT VERIFIED | Supabase credentials and live database are not configured. Google sign-in is intentionally omitted. |
| M02 — Fitness and GPS | IMPLEMENTED — DEVICE/DATABASE TEST PENDING | GPS map, tracking, route metrics, route history, local recovery, and cloud RPC source are implemented; database and real-phone acceptance remain. |
| M03 — 3D pets | PARTIAL — DEVICE TEST PENDING | Six bundled models render; Android/AR and rig quality need review. |
| M04 — Server progression/shop foundation | PARTIAL — DATABASE TEST PENDING | Progression and purchase RPC SQL exist; the cloud shop and equipment flow are not wired. |
| M05 — Battles and AR | NOT IMPLEMENTED | No production matchmaking or verified match results. |
| M06 — Nearby players and leaderboards | NOT IMPLEMENTED | No real presence, invitations, or server ranking. |
| M07 — AI coach | NOT IMPLEMENTED | Coach output is local template text. |
| M08 — UI adaptation | PARTIAL — DEVICE REVIEW PENDING | Supplied visual direction is applied, but all screens still need responsive/accessibility review. |
| M09 — QA and deployment | IN PROGRESS | See `TEST_REPORT.md`; database, phone, and production deployment checks remain. |

Do not describe the application as production-ready until the outstanding service and device checks pass. See `FITPET_BUILD_PROGRESS.md` for milestone detail.
