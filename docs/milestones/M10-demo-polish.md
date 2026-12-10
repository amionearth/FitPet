# M10 — Demo mode, polish, demo script
**Budget:** 1h  |  **Tag:** `part-10-done`  |  **Showcase:** the final 2-minute demo.

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M10 only. Then run the After-Session Protocol and stop.

## Goal
Make the whole thing demo-proof: one-tap Demo mode that seeds a complete experience, loading/error states, install-to-home-screen, performance sanity, and a rehearsed demo script with judge Q&A.

## Prerequisites
Everything that is `done` or `partial`; skip features that were cut. NO new features today.

## Build tasks
1. **Demo mode** (Settings toggle "Demo mode"): seeds a mid-level profile and a Teen pet with realistic stats, 10 days of activities, a 6-day streak, 500 coins, a few owned cosmetics, seeded rivals and leaderboards; enables the XP demo multiplier. Works fully offline in the local store; can be reset with one tap.
2. **Quick-demo buttons** (hidden behind `?debug=1` or the Demo toggle): "+ reps (clearly labelled demo)", "advance a day", "evolve", "simulate run". Always label simulated data honestly.
3. States: skeleton loaders, empty states with helpful text, error toasts, offline banner, camera/GPS permission help pages.
4. Performance pass: lazy-load heavy chunks (MediaPipe, MapLibre, model-viewer) with `React.lazy`; preload the pose model only when entering Train; compress or lower poly counts if models are > 2 MB each; confirm initial load is fast on mobile.
5. PWA: `manifest.webmanifest`, app icon (simple generated icon), theme color, "Add to Home Screen" works on Android Chrome; do not add a complex service worker unless trivial (offline shell is optional).
6. Accessibility basics: button labels, contrast, large touch targets, voice cues have a mute switch.
7. Docs: finalize `README.md` (setup, env, deploy, architecture in words, honest limitations), and write `docs/DEMO_SCRIPT.md`:
   - A 2-minute run: login/guest -> pick pet -> AR (15s) -> tap squats, read the setup card, framing check, do 5 reps (40s) -> pet grows, shared abilities with this user's power (20s) -> battle and leaderboard (20s) -> closing line about v2: Android Activity Recognition + Health Connect, a trained exercise classifier, server-side verification (10s).
   - A 30-second version (squats -> XP -> pet grows).
   - Judge Q&A cheat sheet with honest answers: how cheating is limited (form score, tempo, caps, anti-vehicle GPS, progression caps; client-side XP is a known limitation and server-side verification is next); privacy (on-device pose, no video upload); why not a smartwatch (no device needed, camera form scoring, game layer); safety (scaled challenges, rest tokens, disclaimer); business idea; what is real vs simulated.
8. Final QA checklist (run through it and write results in PROGRESS.md): fresh browser, guest flow, login flow, camera flow on the demo phone, AR, GPS simulate, battle, shop, demo mode reset, offline reload of the shell, Lighthouse not required.
9. Make sure `demo` branch points to the final tag and the Vercel URL for it works.

## Acceptance tests
- Demo mode runs the full flow with airplane mode on (except map tiles/AR availability).
- Cold start on the phone to first interactive screen is acceptable (about 3 seconds on Wi-Fi).
- DEMO_SCRIPT.md exists with timings; README is accurate.
- All milestones' showcase lines still work on the deployed URL.

## Human steps
Rehearse the demo three times with a timer. Charge the phone, load the app on venue Wi-Fi, grant camera/location permissions beforehand, keep M01-M09 recordings accessible.

## Cut list
Drop PWA icon polish and accessibility extras; never drop Demo mode or the demo script.

## Fail-safe
`demo` branch URL, last good Vercel deployment, then recordings.
