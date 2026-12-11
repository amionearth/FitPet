# FitPet implementation progress

**Updated:** 2026-12-11  
**Current implementation focus:** Real, free OSM/OpenFreeMap mapping and GPS route persistence.

Use [IMPLEMENTATION_AUDIT.md](IMPLEMENTATION_AUDIT.md) for the feature-by-feature audit, [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for remaining work, [PROJECT_STATUS.md](PROJECT_STATUS.md) for current service/device blockers, and [TEST_REPORT.md](TEST_REPORT.md) for verification evidence.

## Milestones

| Milestone | Status | Evidence and remaining work |
|---|---|---|
| M00 — Repository audit | COMPLETE | Pages, routes, data, services, database migrations, assets, and known placeholders are documented in `IMPLEMENTATION_AUDIT.md`. |
| M01 — Accounts and profile | IMPLEMENTED — LIVE ACCEPTANCE PENDING | Optional Supabase email/password flow, profile records, local guest mode, and account deletion code exist. Google sign-in is omitted as requested. Live auth and database persistence need a configured Supabase project. |
| M02 — Fitness and GPS | IMPLEMENTED — DEVICE/DATABASE ACCEPTANCE PENDING | MapLibre + OpenFreeMap Liberty, OSM attribution, real browser/native GPS, route drawing, Haversine metrics, pause/resume/recovery, local route history, and an authenticated route-saving RPC are implemented. Camera counting remains beta; step history is device-local. |
| M03 — 3D pets | PARTIAL — DEVICE ACCEPTANCE PENDING | Six bundled procedural GLBs render in app screens. Their animations are node-based; AR, skeletal animation quality, and Android acceptance remain unverified. |
| M04 — Server progression and shop foundation | PARTIAL — LIVE DATABASE ACCEPTANCE PENDING | Server progression and cosmetic purchase SQL exist. Progression RPCs are wired for account activities, but the cloud shop/inventory/equipment UI is not completed. |
| M05 — Battles and AR | NOT IMPLEMENTED | Development battle simulation remains isolated; production matchmaking and server-verified results do not exist. AR has not been verified. |
| M06 — Nearby players and leaderboards | NOT IMPLEMENTED | No live presence, invitations, or server-ranked leaderboard. |
| M07 — AI coach | NOT IMPLEMENTED | Current coach is local template text; no AI service is connected. |
| M08 — UI adaptation | PARTIAL — DEVICE REVIEW PENDING | Existing screens use the supplied dark/lime/purple/pink direction; full screen-by-screen responsive and accessibility acceptance remains. |
| M09 — QA and deployment | IN PROGRESS | Local build and unit tests are recorded in `TEST_REPORT.md`. Database tests, live auth, actual mobile GPS/camera/step checks, and Vercel deployment remain unverified. |

## GPS implementation facts

- `VITE_MAP_STYLE_URL` configures a MapLibre-compatible style. It defaults to OpenFreeMap Liberty and needs no key.
- Browser tracking uses `navigator.geolocation.watchPosition()`; native builds use Capacitor Geolocation.
- GPS points are filtered by accuracy, time order, stationary jitter, and activity speed limits. Haversine distance and route metrics use recorded coordinates.
- Guest route/session data is saved locally. Failed account saves stay queued locally and can be retried. Connected route history reads from Supabase after migrations are applied.
- Cloud GPS route submissions are labelled `client_reported`: the database checks coordinates, speed jumps, distance consistency, idempotency, and ownership, but cannot prove the device's GPS receiver produced them.
- The application does not use paid map services. OpenFreeMap advertises free commercial use for its public tiles, but provides no availability SLA; general hosting/database costs are separate.

## Remaining acceptance work

1. Configure a Supabase project and apply migrations `0001`, `0002`, and `0003` in order.
2. Run the database/RLS and route persistence tests against that project.
3. Deploy over HTTPS and verify real location permissions, map tiles, route tracking, route retry, and account route history on Android and iPhone browsers.
4. Continue the audit's high-priority work on account data isolation and server-backed shop/inventory; do not enable battle results until trusted match logic exists.
5. Complete the GitHub/Vercel sign-in handoff and verify the deployed application after those prerequisites are ready.
