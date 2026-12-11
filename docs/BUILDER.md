# FITPET — THE ULTIMATE BUILDER

This file tells Codex HOW to build FitPet, one milestone per session, and tells you (the human) WHAT TO DO
AFTER EVERY SESSION. Every milestone is independently demoable, so if something breaks at judging time you
can show the last good milestone.

---------------------------------------------------------------------------------------------------

## Current user directive
The current user instruction keeps local guest mode and does not require Google sign-in. Optional email/password accounts remain available when configured. Build real integrations; never simulate an account. Supabase operations remain unavailable until the owner supplies project configuration. See `docs/milestones/M01-login-onboarding.md` for the current M01 scope.

## 1. The product in one paragraph
FitPet is a web app (no APK for now). The user creates an account or continues as a local guest, picks a pet, taps an exercise, and the
app explains where to place the phone camera, checks the framing, then counts reps and scores form with an
on-device pose model (MediaPipe Pose Landmarker). Real work feeds the pet: **hard work x exercise hardness =
powerful pet; more time = faster growth.** GPS tracks walk/run/cycle. Pets battle, climb leaderboards, buy
cosmetics, can die from inactivity, and are revived by real challenges. The pet can be viewed in AR in the
browser. LLM features (coach, plan) are optional extras with fallbacks.

Core promise for judges: **no video leaves the phone; all rewards come from real movement.**

## 2. Stack (all free / open source)
Vite + React + TypeScript, Tailwind, React Router, Zustand, zod, vitest,
`@mediapipe/tasks-vision` (pose), `@google/model-viewer` (3D + AR), MapLibre GL JS + OpenStreetMap data from OpenFreeMap's public Liberty style by default,
Supabase Auth and Postgres, and Vercel serverless functions in `/api`.
Check CURRENT docs for every library before using it. Versions: current stable.

## 3. Human setup (one time, before M00)
1. Create a fresh folder:  `mkdir fitpet-web && cd fitpet-web && git init`
2. Copy this kit in: `AGENTS.md` to the folder root, the `docs/` folder next to it.
3. Create an empty GitHub repo, add it as `origin`.
4. Create Supabase and Vercel projects. Google OAuth is out of scope. OpenAI credentials are optional until the AI milestone.
5. Install: Node LTS, git. Use a real Android phone with Chrome for testing (camera, GPS, AR need HTTPS + a phone).
6. Open the folder in Codex.

## 4. THE SESSION ALGORITHM (Codex: follow this every time)
The human will only say: **"Run the builder."** (or "Run the builder: M05" to force a milestone).

1. Read `AGENTS.md`, this file, `docs/REFERENCE.md`, `docs/PROGRESS.md`.
2. Find the milestone to run: the one named in PROGRESS.md "NEXT MILESTONE" (or the one the human forced).
   If the previous milestone's status is not `done` or `partial`, do NOT proceed. Tell the human what is
   blocking and stop.
3. Open `docs/milestones/<that milestone>.md` and read it fully, including its Cut list and Fail-safe.
4. Check its Prerequisites. If a prerequisite needs a human action (Supabase keys, model files), say exactly
   what is needed, build everything that does not depend on it, and use the fallback for the rest.
5. Plan in <=10 lines, then build. Build in the order given. Keep the app runnable after each task.
6. Timebox: stay near the milestone's time budget. If you realize the budget will be exceeded by 50%, switch to
   the Cut list immediately instead of pushing on. Never leave the app broken.
7. Run the **After-Session Protocol** (section 5). Then STOP. Do not start the next milestone.

## 5. AFTER-SESSION PROTOCOL

### 5A. Codex does this at the end of every session
1. **Verify**
   - `npm run build` passes. `npm test` passes (once tests exist). `npm run lint` passes if configured.
   - Start the dev server once, load the main screens, confirm no console errors on the screens this milestone touched.
   - Go through the milestone's **Acceptance tests** one by one. Record PASS / FAIL / NOT TESTABLE HERE
     (for example camera, GPS and AR can only be fully tested on a phone).
2. **Update `docs/PROGRESS.md`**: set the milestone status (`done` only if all acceptance tests that can be
   tested pass; otherwise `partial` with what is missing), update "What works", "What is stubbed", "Known issues",
   "Decisions log", and move the NEXT MILESTONE pointer ONLY if status is `done` or `partial`.
3. **Commit and tag**: `git add -A && git commit -m "M0X: <summary>" && git tag part-X-done`
   (use the tag name written in the milestone file; for `partial`, tag `part-X-partial`).
4. **Print the SESSION REPORT** in exactly this format:

```
SESSION REPORT — M0X <name>
STATUS: done | partial | blocked
WHAT WORKS: (bullets, user-visible)
STUBBED / FAKE: (bullets)
ACCEPTANCE TESTS: (list with PASS/FAIL/NOT TESTABLE HERE)
HUMAN TODO NOW: (exact steps: env vars, SQL to run, files to download, buttons to click)
PHONE TEST: (exact steps on the deployed URL)
RISKS: (what could break at the demo)
NEXT: M0Y <name> — say "Run the builder."
```
5. **Stop.** Do not begin the next milestone.

### 5B. The human does this after every session (10-minute routine)
1. `git push && git push --tags`. Wait for the Vercel deployment to go green.
2. Open the **deployed HTTPS URL on your demo phone** (not localhost). Do the milestone's PHONE TEST.
3. Do the "HUMAN TODO NOW" items from the report (SQL in Supabase, env vars in Vercel, etc.). Redeploy if env vars changed.
4. **Screen-record a 20-second clip** of the milestone working. Name it `M0X.mp4`. Keep it on the phone.
   These clips are your last-resort demo backup.
5. **Pin a safe demo URL**: `git branch -f demo part-X-done && git push -f origin demo`.
   Vercel gives the `demo` branch its own stable preview URL. Judges can always be shown this URL.
6. **Go / Cut / Rollback decision**
   - GO: all acceptance tests pass on the phone. Start a NEW Codex thread, say "Run the builder."
   - CUT: tests partly fail and you are past the time budget by 50%. Say "Run the builder: apply the cut list
     for M0X, then mark it partial." Move on.
   - ROLLBACK: the live site is broken. Vercel dashboard, Deployments, open the last good deployment, "Promote to
     Production" (instant). Fix on a branch, not on main.
7. Add a line to PROGRESS.md "Human notes": time spent, phone model, surprises.
8. Never carry a broken milestone into the next one. Fix or cut first.

## 6. Time plan (about 11 hours) and showcase lines
| ID  | Milestone                           | Budget | What you can SHOW if only this much works |
|-----|-------------------------------------|--------|-------------------------------------------|
| M00 | Foundation + first deploy           | 0.5h   | (nothing yet; but the pipeline works) |
| M01 | Login, guest mode, onboarding       | 0.75h  | "Secure login with an offline guest mode" |
| M02 | Low-poly pets, AR, shared abilities | 1.25h  | "Your pet in your room, in AR, in the browser" |
| M03 | Camera exercise tracking            | 2.5h   | "On-device AI counts reps and scores form; no video leaves the phone" |
| M04 | XP, growth, pet life loop           | 1h     | "Harder exercise + better form = stronger pet" (**MINIMUM VIABLE DEMO = M01-M04**) |
| M05 | GPS tracking + map                  | 1h     | "Auto-detects walk, run, cycle and rejects vehicles" |
| M06 | Battles + leaderboards              | 1.25h  | "Same abilities, different power: training decides the build" |
| M07 | Shop + coins                        | 0.5h   | "Spend what you earn; cosmetic only, no pay-to-win" |
| M08 | LLM coach + plan                    | 0.75h  | "AI coach, with a fallback that never breaks" |
| M09 | Death, revival, challenges, recs    | 0.5h   | "Stop moving and your pet dies; revive it with a real challenge" |
| M10 | Demo mode, polish, demo script      | 1h     | The final 2-minute demo |

**Feature freeze:** the last 90 minutes are for M10 and bug fixes only.

## 7. Demo-day fail-safe matrix
| If this breaks               | Show this instead |
|------------------------------|-------------------|
| AR                           | 3D viewer, plus the AR screen recording (M02.mp4) |
| Camera tracking              | Setup guide + framing check + skeleton overlay + `?debug=1` angle panel; then M03.mp4 |
| MediaPipe too slow           | Lower camera resolution; then "Test with a video file" button; then M03.mp4 |
| GPS                          | Show the saved route and explain that live tracking needs device location permission; do not fabricate a route in production |
| Supabase / login             | Guest mode (localStorage) |
| OpenAI API                   | Fallback messages (identical UI) |
| Whole live site              | `demo` branch URL, then the last good Vercel deployment, then the recordings |

## 8. Global engineering rules
- TypeScript strict. Small files. No giant components. Pure game logic lives in `src/lib/` and has unit tests.
- Config over code: exercises in `src/config/exercises.ts`, constants in `src/config/game.ts`, shop in `src/config/shop.ts`.
- Data layer: `src/data/` exposes ONE interface (`DataStore`) with two implementations: `supabaseStore` and `localStore`.
  The UI never calls Supabase directly. If Supabase is missing or errors, silently fall back to `localStore` (guest mode).
- Never run the pose loop through React state. Use refs + a canvas + `requestAnimationFrame`.
- Mobile first (360-420px). Dark theme. Big touch targets. Loading and error states for every async thing.
- Every LLM call: server-side only, strict JSON, zod-validated, numbers clamped, 5s timeout, deterministic fallback.
- Secrets only in env vars. `.env` is gitignored. `.env.example` lists every variable.
- Camera video is processed on-device and never uploaded or stored. Say so in the UI.
- Safety text before the first workout: "Stop if you feel pain or dizziness. Not medical advice."
- Honest limits: XP is computed client-side, so a determined user could tamper with it. Mitigate with DB caps and
  plausibility checks; list "server-side verification" as roadmap. Do not claim it is cheat-proof.

## 9. Environment variables
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=  # browser safe; never use a service key here
OPENAI_API_KEY=          # server only (Vercel env, never VITE_ prefixed)
OPENAI_MODEL=            # choose the cheapest small model listed in current OpenAI docs
LLM_ENABLED=true         # kill switch to protect credits
```
Email authentication is configured in Supabase Auth. The Edge Function service-role secret is configured as a Supabase Function secret, never in the Vite environment.

## 10. Deploy notes
- **Vercel (primary):** import the GitHub repo; framework preset Vite; `vercel.json` rewrites everything except `/api/*` to `/index.html`.
- **Render (backup):** Static Site: build `npm run build`, publish `dist`, rewrite `/*` to `/index.html`. For `/api`, add a tiny Express
  `server.js` that serves `dist` and mounts the same handlers, and deploy it as a Web Service (`node server.js`).
- Camera, geolocation and AR all require HTTPS. Vercel and Render provide it.

## 11. Troubleshooting table
| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Camera black or denied | Not HTTPS, or permission blocked | Use the deployed URL; Chrome site settings, allow camera |
| MediaPipe WASM or model 404 | Files not copied to `public/` | Re-run `npm run setup:models`; check paths in `PoseEngine` |
| Pose very laggy | Resolution/model too heavy | 480x360, lite model, GPU delegate, 15-20 fps cap |
| Counts are wrong | Wrong thresholds or camera angle | `?debug=1` angle panel; tune `exercises.ts`; follow setup card |
| AR button missing | Device/browser lacks ARCore or WebXR | Use a supported Android phone with Chrome; show 3D view + recording |
| Login redirect loops | Supabase Site URL / Redirect URLs wrong | Add the Vercel URL to Supabase Auth URL settings |
| Signup stuck "confirm email" | Email confirmation ON | Turn it OFF in Supabase Auth (hackathon only) |
| RLS errors (permission denied) | Missing policy | Re-run the milestone's SQL; check `auth.uid()` policies |
| `/api/*` returns HTML | Rewrite swallowing API | Fix `vercel.json` rewrite to exclude `/api/` |
| Refresh gives 404 | SPA rewrite missing | Add rewrite to `index.html` |

## 12. Definition of done (for the whole project)
Deployed HTTPS URL works on the demo phone; M01-M04 are solid; guest mode works offline; demo mode seeds a full
experience; `docs/DEMO_SCRIPT.md` exists; README explains setup; recordings of each milestone exist on the phone.
