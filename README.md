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

Camera, GPS, and browser AR require HTTPS and supported device permissions. This build does not yet implement live camera rep counting or GPS route recording. It includes manual workout logging and clearly labelled demo route simulation.

## Environment and services

No secrets are required for the local guest demo. Supabase variables are not yet connected to the UI/data store. Any future OpenAI key must be server-side only and must never use a `VITE_` prefix.

## Architecture

- `src/App.tsx`: route screens and local demo interactions.
- `src/data/localStore.ts`: versioned localStorage guest persistence.
- `src/config/`: exercise, game, and cosmetic catalog data.
- `src/lib/progression.ts`: XP, stage, and care-state calculations.
- `api/health.ts`: Vercel health endpoint.
- `docs/DEMO_SCRIPT.md`: short demo and honest judge Q&A.

## Current limitations

- Guest mode only; no Supabase authentication or cloud sync.
- MediaPipe pose counting is available for selected rep movements but remains experimental; thresholds and camera angles need phone validation. Other movements use manual logging.
- Map route display, profile seed, and rivals are demo data; no live route classifier or multiplayer backend.
- Battles use a simplified client-side simulation. Cosmetics currently persist their equip state; rendered pet appearance is still an emoji placeholder, with no AR model assets.
- XP and rating calculations run client-side and are not cheat-proof.
- Real phone camera, location, AR, and Vercel deployment checks remain to be performed.
