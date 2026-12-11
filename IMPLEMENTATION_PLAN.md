# FitPet implementation plan

Work in small increments, keeping the app buildable and marking external/device checks honestly.

## Priority 0 — Close data integrity and map verification

1. Provide Supabase project URL and publishable key in local/Vercel configuration.
2. Start Docker and install/use the official Supabase CLI.
3. Apply migrations 0001–0003 to a disposable/local project; run all SQL tests, including route validation.
4. Fix any migration or RLS failures and record evidence.
5. Test GPS routes on a physical HTTPS phone. Verify permission denial, poor accuracy, pause/resume, background interruption, save retry and route restoration.
6. Verify the current auth flow and remove guest/account state mixing before claiming account persistence.

## Priority 1 — Replace production-facing placeholders

1. Shop: connect catalogue and purchases to the server RPC; persist account inventory/equipment and purchase history; keep a tested local guest transaction.
2. Battles: build authenticated matchmaking and server-authoritative state/result/rating/reward logic, then two-account tests.
3. Remove “coming soon” only after the corresponding backend and user interaction work.
4. Keep development simulations isolated and visibly labeled.

## Priority 2 — Finish core pet and fitness systems

1. Add persisted care/feed/revival operations and test fair recovery rules.
2. Validate camera counters on target phones; disable counters that fail movement-specific acceptance.
3. Expand challenges/achievements only with server ownership, anti-duplication, and tests.
4. Decide whether Health Connect or other activity sources are required; do not infer steps on web.

## Priority 3 — Optional additions and production polish

1. Add an AI coach only with server-side credentials, strict output validation, privacy controls and fallback.
2. Add reminders only after permission UX and timezone behavior are specified.
3. Reduce first-use bundle weight for model-viewer and MapLibre.
4. Configure logs/monitoring, backups, service ownership, and Vercel/Supabase production runbooks.

## Definition of a finished feature

A feature is complete only after its frontend action, backend operation where required, persistence, failure behavior, automated tests, and real-device/live-service acceptance are all recorded.

