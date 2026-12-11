# FitPet implementation audit

**Audit date:** 2026-12-11  
**Scope:** Current working tree, source routes/components, API handlers, Supabase migrations/tests, project docs, environment template, Android shell, assets, and existing automated checks.

## Repository and architecture

- Frontend uses Vite, React, TypeScript, React Router, Zustand (store exists but App mostly holds its own state), Zod, MapLibre, MediaPipe, model-viewer, and Capacitor.
- `src/App.tsx` renders the main routes and contains most product actions in one compressed component.
- `src/data/DataStore.ts` defines a store interface; `getStore()` still always returns `localStore`. Authenticated cloud operations are separate helper calls made from App.
- `api/health.ts` is the only Vercel API endpoint.
- Supabase migrations are numbered 0001–0003. SQL tests exist for profile RLS, server progression, and GPS routes.
- Google sign-in is intentionally omitted. Email/password accounts are optional and disabled until Supabase config exists; local guest mode works without accounts.

## Feature audit

### Accounts, profiles, and guest mode

- **Current implementation:** Email/password registration, sign-in, sign-out, reset email, password update, auth callback, session persistence, guest mode, profile bootstrap, RLS migration, consented unverified guest snapshot import, and account deletion Edge Function exist.
- **Missing:** No configured Supabase URL/key or live account test. Guest and account data are not fully separated into identity-scoped stores. Username/avatar editing and account settings are limited. The UI's onboarding button still says “Create guest profile” even in account mode.
- **Backend requirements:** Supabase Auth, migrations 0001/0002, deployed `delete-account` Edge Function, and function secrets configured only in Supabase.
- **Frontend requirements:** Correct account/guest state hydration, isolated device journeys, profile editing, loading/error handling, and explicit guest import behavior.
- **Tests required:** Auth schema/UI tests; disposable local Supabase tests for signup/session/profile RLS/delete; browser refresh and guest/account-switch checks.
- **Exact tasks:** Provide Supabase project config; run migrations and SQL tests; implement separate guest/account persistence keys; test email confirmation, reset, logout/login, deletion, and data isolation.

### OpenStreetMap, OpenFreeMap, and GPS

- **Current implementation:** MapLibre now defaults to OpenFreeMap Liberty, displays OpenStreetMap/OpenMapTiles/OpenFreeMap attribution, and draws current location, accuracy radius, route polyline, and start/finish markers. The user starts location access with a button. Web uses `navigator.geolocation.watchPosition()`; native Android uses Capacitor Geolocation. GPS filtering and Haversine calculations are unit tested. Guest sessions/routes persist locally; account route saving uses the server GPS RPC and route history is selectable.
- **Missing:** Physical device, permission, signal-loss, background, and map rendering acceptance remain unverified. Geocoding, turn-by-turn directions, offline map downloads, nearby places, and discovery are not implemented.
- **Backend requirements:** Migration 0003, Supabase Auth, RLS, and route RPC must be applied. Routes are labeled `client_reported`; server checks coordinates, timestamps, plausible segment speed, and reported-distance consistency, but cannot prove a physical device supplied them.
- **Frontend requirements:** HTTPS and user-granted location access. `VITE_MAP_STYLE_URL` can override the default style.
- **Tests required:** Haversine/filter/accuracy unit tests; route RPC/ownership/idempotency database tests; actual Android/iPhone route test; tile failure, permission denial, pause/resume and retry tests.
- **Exact tasks:** Apply migrations 0001–0003; run `supabase/tests/0003_open_gps_routes.test.sql`; test a real outdoor route on a phone and verify it returns after sign-in on a second device.

### Camera and ML exercise tracking

- **Current implementation:** MediaPipe Pose Landmarker assets are local; camera frames are processed in the browser. The counter uses joint-angle rules, calibration, visibility checks, smoothing, exercise state machines, a skeleton overlay, and local video-file fallback. A manual log remains available.
- **Missing:** This is angle-based beta tracking, not validated exercise recognition or medically reliable form evaluation. Some movements are tagged beta. There is no phone acceptance recording in this workspace.
- **Backend requirements:** Cloud account activities can store the reported count through the progression RPC; the cloud marks them `client_reported`. Video is not uploaded.
- **Frontend requirements:** Camera permission, HTTPS, model assets, reliable framing, clear manual fallback, and honest beta labeling.
- **Tests required:** Existing synthetic pose/state-machine unit tests; device camera tests for squat, push-up, curl, shoulder press and plank; verify no video-frame requests leave the device.
- **Exact tasks:** Test on supported phones, measure counter error against known reps, fix thresholds or disable unreliable counters, and document exercise-specific limitations.

### Daily steps and activity records

- **Current implementation:** Manual workout records persist in local storage. Android's optional pedometer plugin collects device sensor readings and stores the daily total on-device. The browser does not fabricate step counts.
- **Missing:** No browser step sensor, Health Connect integration, reliable stopped-app sensor history, step history cloud sync, or activity timeline synchronization for all guest/account transitions.
- **Backend requirements:** Optional future daily-step table/sync; device totals must retain sensor provenance.
- **Frontend requirements:** Permission state, goal progress, empty/error state, clear “device steps” source.
- **Tests required:** Existing step merge/date unit tests; Android permission and restart tests; timezone/day-boundary tests.
- **Exact tasks:** Test sensor reset/restart and midnight behavior on Android; decide whether a real health platform is needed before adding it.

### Pets, growth, and care

- **Current implementation:** Local profile/pet creation, six species, bundled procedural GLB models, stages, stats, XP, local care/rest tokens, and daily activity-driven growth exist. Server progression migration creates one active cloud pet and calculates account XP/stats/coins/streak/daily challenge rewards.
- **Missing:** Cloud care decay, feeding transactions, pet selection/collection history, evolution transition QA, and cross-device restore have not been accepted against a database. GLBs use generated node motion, not professional skeletal rigs; AR is unverified.
- **Backend requirements:** Migrations 0001/0002, active-pet constraints, progression RPC and RLS.
- **Frontend requirements:** Pet condition, care, recovery and stage feedback must match persisted server state.
- **Tests required:** Existing growth/stage/life unit tests; SQL progression test; refresh/cross-device pet restore; model viewer/AR phone test.
- **Exact tasks:** Run M04 SQL tests, complete account pet hydration, then implement server-owned care/feed/revival before claiming care is synchronized.

### Battles and ranking

- **Current implementation:** Development mode has a random local battle against a short list of hard-coded rivals. It changes local rating/coins. Production displays a disabled/coming-soon message.
- **Missing:** No online matchmaking, persisted matches, server combat, synchronization, reconnect handling, anti-exploit validation, server rating, or authentic leaderboard.
- **Backend requirements:** Authenticated match queue, server-owned state/results/rewards/rating, ownership and replay protections, match history and ranking queries.
- **Frontend requirements:** Matchmaking state, opponent/match screen, reconnect/cancel/error states, replay and results driven by server response.
- **Tests required:** Battle rules/unit tests; backend validation/idempotency/concurrency tests; two-account disconnect/reconnect and result verification.
- **Exact tasks:** Design and implement secure matchmaking and result RPCs before enabling production battles. Keep seeded development simulations visibly development-only.

### Shop and inventory

- **Current implementation:** Cosmetic catalogue and server-priced `purchase_cosmetic` RPC exist. A local cosmetic purchase UI is development-only; production still displays a “collection is getting ready” message. RPC is not wired to the shop UI and account inventory/equip state is not restored.
- **Missing:** Production catalogue flow, server purchase call, inventory restore, purchase history, equipment persistence, meaningful pet preview, atomic equip/unequip, and retry handling.
- **Backend requirements:** M04 catalog/inventory/purchase tables; add persisted equipment and secure equip RPC.
- **Frontend requirements:** Shop, owned/equipped states, balance, errors, purchase history, and guest-local versus account-server transaction behavior.
- **Tests required:** Guest purchase rules; SQL affordability, duplicate request, ownership and equip tests; refresh/cross-device inventory verification.
- **Exact tasks:** Wire purchase RPC, add account inventory load/equip, implement guest transaction helper, add tests, remove the production placeholder only after real interactions work.

### Challenges, streaks, achievements, and reminders

- **Current implementation:** A local daily challenge and local streak/progression exist; server M04 provides a daily squat challenge and once-only reward. A local debug revival challenge exists.
- **Missing:** General challenge catalogue, weekly challenges, persisted achievements, recovery/revival rules, notifications/reminders, and unified account/guest synchronization.
- **Backend requirements:** User-owned challenge/achievement/reward records and server-validated completion.
- **Frontend requirements:** Challenge progress, completion, expiry, quiet error states and accessible reminder preferences.
- **Tests required:** Challenge caps/idempotency/timezone tests; SQL ownership/reward tests; notification permission tests if reminders are added.
- **Exact tasks:** Complete M04 database acceptance; design challenge and achievement schemas before exposing more challenge buttons.

### AI coach and recommendations

- **Current implementation:** Coach text is generated by local template strings. No LLM request is made.
- **Missing:** Personalized recommendation service, consent/privacy controls, secure backend, validated output and safety fallback.
- **Backend requirements:** Optional server-only AI key, rate limiting, schema validation and a deterministic fallback.
- **Frontend requirements:** Clear generated/advice states, opt-in, safe exercise copy, useful empty/error handling.
- **Tests required:** API schema, timeout, rate-limit, malformed response and fallback tests.
- **Exact tasks:** Only implement after core account/tracking data is stable; keep health claims out of recommendations.

### API, database, deployment, and operations

- **Current implementation:** `/api/health`, Vercel SPA rewrite, Supabase profile/progression/delete function code, `.env.example`, and migration SQL exist.
- **Missing:** Live Supabase project, applied migrations, configured Vercel environment, verified deployment URL, error monitoring/logging, database backup policy and operational alerting.
- **Backend requirements:** Supabase project, Auth redirect settings, migrations/tests, Edge Function secrets and allowed origins.
- **Frontend requirements:** Production variables, secure configuration error states and user-visible recovery from network errors.
- **Tests required:** Build, unit tests, API health/deep-link production test, database RLS/transaction tests, and mobile HTTPS permissions.
- **Exact tasks:** Complete GitHub/Vercel sign-in, create or select Supabase project, set public Vite URL/key, apply migrations, test, deploy and verify `/api/health` and deep links. Do not commit secrets.

## Current verified scope

- Local build and unit test results are recorded in `TEST_REPORT.md`.
- OpenFreeMap's style endpoint was reachable at audit time.
- Supabase database tests, live account flows, physical phone tests and Vercel deployment have not been verified.

