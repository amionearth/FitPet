# FitPet project status

**Updated:** 2026-12-11  
**Current work:** OpenFreeMap-based real map and account route persistence implementation.

## Working now

- Guest onboarding and local storage.
- Optional Supabase email/password account code; Google login is intentionally absent.
- Manual workout logging, local growth/care, daily goals and local challenge.
- On-device MediaPipe camera pipeline and local model assets; still beta and device-unverified.
- Native Android step sensor code; browser does not claim step counts.
- MapLibre with OpenFreeMap Liberty default style, actual browser/native location, location accuracy, route drawing, distance/speed/pace, pause/resume/recovery, route selection/history, and local pending-save retry.
- Server-side progression and cosmetic purchase RPC source code exists, but no live project is configured.
- New GPS migration validates route-to-distance consistency and persists account route data atomically with its server award.

## Known incomplete features

- Supabase migrations and SQL tests have not been run; no project URL/key is configured and Docker engine is not running.
- Live signup, login, password reset, deletion, cloud shop and account persistence are unverified.
- Battle page is a development-only seeded simulation; production remains a placeholder.
- Shop page is development-only and production remains a placeholder; purchase RPC is not wired into it yet.
- AI coach is template text, not an AI service.
- Camera, native step counting, map rendering, GPS, AR and mobile permissions need physical phone tests.
- Vercel deployment is not verified. The browser handoff remains at GitHub sign-in.

## Current check results

See `TEST_REPORT.md`. The code builds and the current unit suite passes. Do not describe the app as production-ready until the pending database, deployment and phone checks pass.

