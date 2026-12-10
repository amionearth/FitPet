# FitPet

FitPet is a mobile-first fitness companion. Log workouts, build a consistent routine, and help a virtual companion grow. **No Google login, account, or cloud credentials are needed.** Your profile, pet, and activity history stay in this browser on this device.

## Run locally

Requires Node.js and npm.

    npm install
    npm run dev

Open the local URL Vite prints. Create a local profile in the You tab, then choose exercises in Train. The activity screen charts the last seven days from saved workout history. To run the production build and current unit checks:

    npm run build
    npm test

The optional npm run setup:models command prepares the experimental camera counter assets. It requires internet access once. Manual workout logging does not need the camera or model assets.

## Deploy to Vercel

Import amionearth/FitPet in Vercel with the Vite preset, root ./, build command npm run build, and output directory dist. No environment variables are required for the guest app. Refresh /, /profile, /train, /map, /battle, and /shop after deployment to verify the SPA rewrite. /api/health is a lightweight deployment health endpoint.

Camera and GPS browser permissions require HTTPS and a supported device. Camera rep counting is experimental; live GPS route recording, online battles, and cloud save are not implemented.

## Project structure

- src/App.tsx: routes, guest profile, workouts, challenge, and companion state.
- src/components/TabBar.tsx: primary app navigation.
- src/data/localStore.ts: localStorage persistence for the current device/browser.
- src/config/: exercise, game, and cosmetic data.
- src/lib/progression.ts: local XP, growth, and care-state calculations.
- src/screens/PoseCounter.tsx: experimental on-device pose rep counter.
- api/health.ts: deployment health endpoint.
- FITPET_BUILD_PROGRESS.md: implemented work and remaining product milestones.

## Current limitations

- Progress is stored only in this browser. Clearing browser storage or switching devices removes access to that local journey.
- Pose counting is experimental and supports only selected exercises; validate camera position and counts on your phone.
- The map screen checks location access but does not record a real route. Its simulator is development-only.
- Battles and the shop are development previews. No multiplayer, online leaderboard, payment, AR pet model, or server-side progression is implemented.
- XP and rewards are calculated in the browser and are intended for a personal demo, not abuse-resistant competition.
