# FitPet

## Tracking and Android

FitPet uses MapLibre GL JS with OpenFreeMap's Liberty style and OpenStreetMap data by default. No map key or paid map API is required. Users choose when to share their location through the browser or native geolocation permission prompt. GPS activities use filtered device coordinates and haversine distance; sessions pause in the background. Guest routes persist on the device. Connected routes are saved with the server progression transaction and can be restored from the account. The public OpenFreeMap service currently advertises free commercial use without request limits, but provides no SLA and may change or discontinue; app hosting, database and other infrastructure can still have costs. See [OpenFreeMap](https://openfreemap.org/) and its [Terms of Service](https://openfreemap.org/tos/).

Camera workouts use the local MediaPipe Pose Landmarker model. The angle-based counter has per-exercise thresholds, pose visibility checks, a start-position calibration, temporal smoothing and a full-cycle gate. Some movements remain beta; manual logging is available for every exercise. This is not a validated exercise form or medical assessment.

The device step sensor is enabled only inside the native Capacitor app after the user grants activity-recognition permission. Web browsers never show synthetic steps. Daily sensor totals are saved locally; the pedometer plugin does not provide Android history queries, so FitPet can miss sensor records while its process is stopped. Background route tracking is not enabled.

To prepare Android after installing dependencies:

```sh
npx cap add android
npm run cap:sync
npm run cap:android
```

Android Studio and an Android device or emulator are required for native permission, GPS, camera and sensor QA. `VITE_MAP_STYLE_URL` defaults to `https://tiles.openfreemap.org/styles/liberty`; it can be overridden with another compatible MapLibre style URL. Do not substitute the OpenStreetMap community tile server as an unrestricted production tile API.

FitPet is a mobile-first fitness companion with local guest play and optional email/password accounts. Google sign-in is intentionally omitted. The current build can run without cloud credentials; live account operations remain unverified until a Supabase project is configured.

## Run locally

Requires Node.js and npm.

    npm install
    npm run dev

Open the local URL Vite prints. First-time users can create an account or continue as a guest. A guest profile and workouts are saved in this browser. After sign-in, the app offers a one-time import of guest history as unverified data; it does not award cloud XP or ranking credit.

To build and run current unit tests:

    npm run build
    npm test

The optional setup:models command prepares the experimental local camera-counter assets. Camera rep counting remains limited and requires phone testing.

## Supabase setup

1. Create a Supabase project and apply migrations from supabase/migrations using the Supabase CLI or SQL editor.
2. Add the project URL and publishable key to Vercel/local environment using VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
3. In Supabase Auth, set the site URL and allow localhost and your deployed domain paths /auth/callback and /auth/reset.
5. Deploy the delete-account Edge Function. Set SUPABASE_SERVICE_ROLE_KEY and FITPET_ALLOWED_ORIGINS as Supabase function secrets; never put the service key in Vite or Vercel client variables.
6. Run the database tests with the Supabase CLI before enabling production accounts.

The project URL, publishable key, and Supabase project access have not been supplied in this workspace. Guest mode remains available until setup is complete.

## Deploy to Vercel

Import amionearth/FitPet with the Vite preset, root ./, build command npm run build, and output directory dist. Add the VITE Supabase variables to Vercel only after creating a project. The SPA rewrite serves deep links. /api/health is a lightweight deployment health endpoint.

## Current product limits

- Pet, workout, and progression state still lives in local browser storage; cloud server-authoritative game sync is a later phase.
- Imported guest activity is stored as unverified history and does not change online rewards.
- Pose counting is experimental. Live GPS routes, native step counting, 3D pets, AR, multiplayer battles, server leaderboards, and OpenAI coaching are not implemented.
- Vercel deployment and real phone QA are not verified.

See FITPET_BUILD_PROGRESS.md for the phase plan and evidence.
