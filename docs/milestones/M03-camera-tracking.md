# M03 — Camera exercise tracking (the star feature)
**Budget:** 2.5h  |  **Tag:** `part-3-done`  |  **Showcase:** "On-device AI counts reps and scores form; no video leaves the phone."

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M03 only. Then run the After-Session Protocol and stop.

## Goal
The user taps an exercise. The app shows WHERE TO PLACE THE CAMERA, checks the framing live, counts down, then tracks reps (or plank seconds) with a skeleton overlay, form feedback and voice cues. A summary screen shows reps, average form score and tempo. Results are saved as activities (XP is applied in M04).

## Prerequisites
M02 done (or at least the app shell). Model + WASM must be local (offline-safe).

## SQL (`supabase/migrations/003_activities.sql`)
```sql
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id uuid references public.pets(id) on delete set null,
  exercise_id text not null,
  work numeric not null,
  duration_s int not null,
  form_score numeric default 1,
  load_kg numeric,
  session_xp numeric not null default 0 check (session_xp <= 2000),
  growth_xp numeric not null default 0,
  source text not null default 'camera',
  route jsonb,
  created_at timestamptz default now()
);
alter table public.activities enable row level security;
create policy "activities own all" on public.activities for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

## Model setup (script `scripts/setup-models.mjs`, run by `npm run setup:models` and on `postinstall`)
1. Copy the MediaPipe WASM files from `node_modules/@mediapipe/tasks-vision/wasm` to `public/mediapipe/wasm`.
2. Download the Pose Landmarker LITE `.task` model into `public/models/pose_landmarker_lite.task` (take the current official URL from the MediaPipe Pose Landmarker docs; Google hosts it under storage.googleapis.com/mediapipe-models). Skip download if the file exists.
3. The app must load both from its own origin (no CDN calls at demo time).

## Build tasks
1. `src/lib/pose/PoseEngine.ts`: create `PoseLandmarker` with `FilesetResolver.forVisionTasks('/mediapipe/wasm')`, model from `/models/pose_landmarker_lite.task`, `runningMode: 'VIDEO'`, `numPoses: 1`, GPU delegate with automatic CPU fallback. Expose `detect(video, tsMs)` returning landmarks plus visibility. Throttle to about 20 fps; only run when `video.currentTime` changed.
2. `src/lib/pose/geometry.ts`: `angle(a, b, c)` in 2D with aspect-ratio correction, EMA smoother, `pickBestSide(landmarks)` by visibility, bounding box of required landmarks. Unit tests.
3. `src/lib/pose/RepCounter.ts`: generic, config-driven state machine from REFERENCE.md section 4 (start position, extended/flexed thresholds, hysteresis, min rep duration 600 ms). Outputs per-frame state: phase, current angle, reps, last-rep form score, tempo. Separate `PlankTimer`. Unit tests with synthetic angle sequences.
4. `src/lib/pose/FramingCheck.ts`: for the chosen exercise, require its landmarks (visibility > 0.6) AND the bounding box within 5-95% of the frame, stable for 1.5 s. Return a message: "Step back", "Move closer", "Move left/right", "Show your whole body", "Perfect, hold still" using bbox size and position.
5. Exercise config extension in `exercises.ts`: `setup` (orientation, distance, camera height, view, tip) from REFERENCE.md section 2; `requiredLandmarks`; `counter` rules from section 4; `beta` flag.
6. Screens/components:
   - `TrainScreen`: grid of the 15 exercises with icon, tracking type, hardness stars, BETA tag.
   - `SetupCard`: for the chosen exercise show the placement guide as clear TEXT steps (orientation, distance, height, view, tip). Weighted exercises ask for dumbbell weight (kg) here. Show the safety notice the first time. Button "Open camera".
   - `WorkoutScreen`: front camera (`facingMode: 'user'`, about 640x480 ideal), mirrored video + overlay canvas with the SAME CSS transform, skeleton drawn on canvas, phases: SETUP (framing check with live message and spoken prompt) -> COUNTDOWN (3-2-1) -> TRACKING (big rep counter, form feedback text, timer) -> SUMMARY.
   - Voice cues via `speechSynthesis` ("Step back", "Perfect", "Go lower", "Nice, 5 more"); a mute toggle.
   - Stop button always visible; stopping saves the partial set.
   - `SummaryCard`: reps (or seconds), average form score (0-100), tempo, duration, "Save" (writes an `activities` row via DataStore with `session_xp=0` for now; M04 computes XP).
7. Never put the per-frame loop in React state. Use refs + one `requestAnimationFrame` loop; update React state at most ~5 times per second for the HUD.
8. `?debug=1` panel: live joint angle, phase, visibility, fps, thresholds; a "Test with a video file" input that feeds a local video into the same pipeline instead of the camera (so counting can be tested without exercising).
9. Implement counters in this order and tag each working one in config: pushup, squat, curl, shoulder_press, plank, lunge. The remaining exercises stay BETA (selectable, tracked with best-effort rules, never crash).
10. Camera errors: permission denied, no camera, insecure context: show a helpful message and a "Try demo video" fallback (bundled short sample if available, otherwise the file-input).

## Acceptance tests
- Unit tests: angle math, smoother, rep counting on synthetic sequences (including jitter that must NOT double count), plank timer.
- On a phone: tap Squats, see the setup card; framing check guides you; after the countdown, 10 squats show 10 reps (+-1) with a skeleton overlay.
- Repeat for push-ups, curls, shoulder press (NOT TESTABLE HERE; human tests; tune thresholds via `?debug=1`).
- Saved activity appears in a simple "Recent workouts" list on Home/Profile.
- No network request carries video frames (check in DevTools Network).

## Human steps
Test on your actual demo phone with the phone propped as the setup card says. Tune thresholds in `exercises.ts`. Record M03.mp4 (setup guide + framing check + counting).

## Cut list (in order)
Drop voice cues -> drop burpee/pull-up/rdl/triceps/lateral raise rules (leave BETA stubs) -> drop lunge -> keep squat, push-up, curl, shoulder press, plank. Never drop the setup card and framing check; they are the demo's story.

## Fail-safe
If MediaPipe is too slow: lower camera resolution, 15 fps, then try MoveNet via TensorFlow.js pose-detection as the LAST resort. On the day, if counting is flaky, show setup card + framing check + skeleton overlay + the debug angle panel, then play M03.mp4.
