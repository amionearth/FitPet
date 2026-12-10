# FitPet

FitPet is a mobile-first fitness companion demo: log movement, help a virtual pet grow, earn coins, collect cosmetics, and battle seeded rivals. Guest progress is stored in this browser on this device.

## Run locally

Requires Node.js 20.19+ (or 22.12+) and npm.

```sh
npm install
npm run setup:models
npm run dev
```

The model setup command copies MediaPipe's WASM runtime from the installed package and downloads its official Lite pose model into `public/` for local serving. It requires internet access once during setup; camera processing remains in the browser.

Vite prints the local URL. Open it and use the bottom navigation. The Profile tab can create a guest profile or load a seeded demo journey. Use `npm test` for the pure progression checks and `npm run build` for the production build.

## Deploy to Vercel

Import `amionearth/FitPet` in Vercel with the Vite preset, project root `./`, build command `npm run build`, and output directory `dist`. Pushes to the connected branch redeploy automatically. After deployment, open `/`, `/profile`, `/train`, `/map`, `/battle`, and `/shop`; refresh a deep link to verify the SPA rewrite. `/api/health` should return JSON on Vercel.

Camera, GPS, and browser AR require HTTPS and supported device permissions. Selected camera exercises have experimental local pose counting. Live GPS route recording is not implemented; the demo simulator is development-only.

## Environment and services

Guest mode works without credentials. To enable account authentication, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase project, then apply `supabase/migrations/0001_production_foundation.sql`. Configure the Supabase Auth site URL and redirect allow-list for localhost and your deployed domain. Enable Google as an Auth provider in the Supabase dashboard before using Google sign-in. Email verification and password reset require a working Supabase email template/provider.

The browser client uses only Supabase's publishable key (the legacy anon JWT key is accepted). Never put a Supabase service-role key or `OPENAI_API_KEY` in a `VITE_` variable. Profile auth is wired. Guest data can be copied once into an immutable unverified snapshot after explicit confirmation; it does not become active cloud progression. Full FitPet activity/pet sync is not implemented.

## Architecture

- `src/App.tsx`: route screens and local demo interactions.
- `src/data/localStore.ts`: versioned localStorage guest persistence.
- `src/config/`: exercise, game, and cosmetic catalog data.
- `src/lib/progression.ts`: XP, stage, and care-state calculations.
- `api/health.ts`: Vercel health endpoint.
- `src/lib/supabase.ts` and `src/screens/AuthScreen.tsx`: optional Supabase auth client and account UI.
- `supabase/migrations/0001_production_foundation.sql`: profile schema, new-user trigger, row-level access policies, and unverified guest snapshot import.
- `supabase/functions/delete-account/index.ts`: verified-user account deletion (deploy/configure before enabling it).
- `docs/ACCOUNT_DELETION.md`: secure deletion setup and limitations.
- `docs/DEMO_SCRIPT.md`: short demo and honest judge Q&A.
- `FITPET_BUILD_PROGRESS.md`: production transformation phases, audit, and verification blockers.

## Current limitations

- Supabase email/OAuth session and profile-auth code is available when configured; guest activity, pet and rewards are not synchronized yet.
- MediaPipe pose counting is available for selected rep movements but remains experimental; thresholds and camera angles need phone validation. Other movements use manual logging.
- Map route display, profile seed, and rivals are demo data; no live route classifier or multiplayer backend.
- Battles use a simplified client-side simulation. Cosmetics currently persist their equip state; rendered pet appearance is still an emoji placeholder, with no AR model assets.
- XP and rating calculations run client-side and are not cheat-proof.
- Real phone camera, location, AR, and Vercel deployment checks remain to be performed.
