# M02 — Free map, GPS tracking, and route persistence

**Status:** PARTIAL — implementation is local; database and physical-device verification remain pending.

## Scope

Use MapLibre GL JS, OpenStreetMap data, OpenFreeMap's public Liberty style, and browser or native geolocation. No Google Maps, paid Mapbox service, paid routing API, or public OpenStreetMap community tile server is used. The map style is configurable through `VITE_MAP_STYLE_URL`, with OpenFreeMap as the default.

This milestone does not include address search, turn-by-turn navigation, nearby places, or simulated production coordinates.

## Implemented

- Lazy-loaded MapLibre map with Liberty vector tiles, zoom controls, route line, start/finish markers, location dot, GPS accuracy radius, panning, and follow-user behavior.
- Visible OpenFreeMap, OpenMapTiles, and OpenStreetMap attribution.
- A user-initiated location action, so geolocation permission is requested only after the user taps the control.
- Browser `navigator.geolocation.watchPosition()` for web; Capacitor Geolocation for native builds.
- Start, pause, resume, finish, and route discard controls. Session state is scoped and stored locally; backgrounding pauses the active session.
- Accuracy, stationary-jitter, timestamp, and selected-activity speed-jump filtering; Haversine distance, pace, speed, and accuracy calculations.
- Route history selection and persistence in local guest storage.
- Migration `0003_open_gps_routes.sql`: a server-owned GPS RPC validates route coordinates, timestamps, plausible segment speed, reported distance, and idempotency before the existing progression transaction awards cloud XP.
- GPS history restore from authenticated Supabase activity and award rows.
- Failed cloud saves remain available as a local pending route with a retry action.

## Not implemented or not verified

- Migration has not run against Supabase. The workspace has no Supabase CLI, no Supabase environment values, and the Docker daemon is not running.
- Phone testing for browser permissions, GPS signal loss, iOS/Android behavior, tile cache behavior, background interruption, and real route measurements remains pending.
- The server can verify that coordinates and reported distance are internally consistent, but cannot prove that client-provided coordinates came from a physical device. Cloud route trust remains `client_reported`.
- No offline basemap downloads, address search, route directions, or nearby place discovery.

## Acceptance checks

- Unit tests cover Haversine distance, accuracy circles, poor-fix rejection, duplicate points, speed-jump rejection, route metrics, and configurable map-style resolution.
- The OpenFreeMap Liberty style endpoint returned HTTP 200 during implementation.
- Build and unit tests pass locally.
- Database acceptance is not run until Supabase CLI and Docker are available.
- Physical-device GPS acceptance is not testable in this workspace.

## Phone test

After the migration is applied and the app is deployed to HTTPS:
1. Open Map and tap **Find my location**; grant location permission.
2. Verify the street map centers on the device and the marker accuracy radius is visible.
3. Tap **Start walking**, move outside for at least 30 m, and confirm the route and distance update.
4. Pan the map; confirm follow mode stops. Tap **Follow location** to center the moving marker again.
5. Pause, resume, finish, then select the saved route in history.
6. Repeat once with poor GPS reception or temporarily disabled location permission and confirm the error is clear and the unfinished route can resume.

## Human setup

Apply `supabase/migrations/0003_open_gps_routes.sql` after migrations 0001 and 0002. Set `VITE_MAP_STYLE_URL` only if overriding the no-key OpenFreeMap default. Test using a physical phone and HTTPS.


