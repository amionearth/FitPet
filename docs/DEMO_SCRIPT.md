# FitPet demo script

## 30 seconds

1. Open Home and show the pet stage, today challenge, and streak.
2. Go to Train, log a clearly labelled manual/demo set, and show the XP and coin toast.
3. Return Home and show the growth progress and coach reaction.

## Two minutes

1. Create a guest profile and choose a species (15 seconds). Explain that progress stays in local storage.
2. Show the companion, ability stats, daily challenge, and safety note (15 seconds).
3. Log 5 squats in Train (30 seconds). Explain that camera pose tracking is not enabled in this build; this input is manual/demo.
4. Show XP, coins, the deterministic rule-based coach response, then purchase a cosmetic (20 seconds).
5. Simulate a 1.5 km run (10 seconds); call out that the route is simulated, not GPS-recorded.
6. Start a seeded battle and show rating/reward and offline leaderboard (20 seconds).
7. In Profile show demo mode, local reset, care state, and explain the offline-first architecture (10 seconds).

## Judge Q&A

- **Does video leave the phone?** This build does not upload video. Camera counting is not enabled yet; when implemented it is designed to run on-device.
- **Is activity verification cheat-proof?** No. Rewards currently use client-side logic and manual/demo logging is available. Server verification is future work.
- **Are GPS and battles real?** The map screen has a demo route. Battles and leaderboard opponents are seeded local data, not other live users.
- **What is real vs simulated?** Guest onboarding, local persistence, XP progression, cosmetic purchase/equip state, care state, and app routes are implemented. The demo route, seeded rivals, and demo profile are simulated.
- **What is next?** Secure account sync, camera pose counter and phone QA, live GPS route classification, shared backend opponents, and deployed acceptance checks.
