# M05 — GPS tracking + map
**Budget:** 1h  |  **Tag:** `part-5-done`  |  **Showcase:** "Auto-detects walk, run or cycle and rejects vehicles."

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M05 only. Then run the After-Session Protocol and stop.

## Goal
Outdoor workouts: start a GPS session, see a live route on a map, detect walk/run/cycle from speed, reject vehicle speeds and teleports, and feed the same XP pipeline from M04. Show nearby gyms on the map. A "Simulate" button makes it demoable indoors.

## Prerequisites
M04 done.

## Build tasks
1. `src/lib/gps.ts` (pure, tested): haversine distance, `smoothSpeed(points)`, `classify(speedKmh)` (walk < 7, run 7-15, cycle > 15; sustained over 30 km/h for 30 s = vehicle, rejected), sample filtering (ignore accuracy > 30 m, ignore jumps implying > 50 m/s, ignore stationary jitter below 0.5 m/s), distance accumulation, pace. Classification uses a rolling 30 s window.
2. `useGpsSession` hook: `navigator.geolocation.watchPosition` (high accuracy), Screen Wake Lock API to keep the screen on while tracking (handle unsupported gracefully), pause/resume/stop, permission errors with friendly text. Use computed speed from points because `coords.speed` can be null.
3. `GpsWorkoutScreen`: MapLibre GL JS map with OpenStreetMap raster tiles (include attribution; keep tile usage light), live route polyline, current position marker, big stats (distance, time, pace, detected activity), Start/Pause/Stop. Auto-switch the exercise between walk/run/cycle as classification changes, with min 20 s hysteresis; at stop, split the session by activity segments and save one activity per segment.
4. On save: use M04's XP pipeline (work = km * 20). Store the route in `activities.route` (simplified polyline, max ~300 points).
5. **Simulate button**: plays a prebuilt GPS path (about 1.5 km loop) at selectable speed (walk/run/cycle/car) through the SAME pipeline, so the demo works indoors and shows vehicle rejection.
6. Gym finder: Overpass API query for `leisure=fitness_centre` within ~3 km of the user (or map center), cached in localStorage for 24 h, markers with names; if the request fails use a small bundled fallback list for Kochi (Kalamassery/CUSAT/Edappally area, clearly labelled sample data).
7. Gym check-in: if the user stays within 50 m of a gym marker for 20 min, offer "Log gym session" (flat small bonus, e.g. 20 growth_xp once per day). Simulated via a debug button.
8. Map screen shows saved routes (last 5) and gyms.

## Acceptance tests
- Unit tests: classification thresholds, vehicle rejection, teleport rejection, jitter filtering, distance math.
- Simulate "run" for 1.5 km adds XP with activity=run; simulate "car" is rejected with a message.
- On a phone outdoors: a short walk draws a route and adds XP (human test).
- Without network, the Overpass fallback list appears.

## Human steps
Test one real 5-minute walk outside on the deployed URL. Record M05.mp4 (map + simulate).

## Cut list
Drop gym check-in, drop route history, drop activity segment splitting (classify the whole session by median speed).

## Fail-safe
Use the Simulate button; GPS indoors is unreliable.
