# PetFit

PetFit is a mobile-first fitness companion: real movement helps a virtual pet grow. This repository is being built milestone by milestone; the current shell includes six routes and offline-ready local guest storage.

## Run locally

Install Node.js 20.19+ (or 22.12+) and npm, then from this folder:

```sh
npm install
npm run dev
```

Vite prints the local URL. Open it in a browser. Use the bottom navigation to visit Home, Train, Map, Battle, Shop, and Profile.

## Environment

Copy `.env.example` to `.env` when configuring services. Supabase and server-side coach settings are introduced in later milestones. Never put `OPENAI_API_KEY` in a `VITE_` variable.

## Deploy to Vercel

Import this repository into Vercel with the Vite preset. The app builds with `npm run build`; `vercel.json` routes app paths to the SPA and preserves `/api/*` functions. After deployment, check `/api/health` and a deep link such as `/map`.

## Deploy to Render

Create a Static Site with build command `npm run build`, publish directory `dist`, and a rewrite from `/*` to `/index.html`. API functions need a small Node web service on Render; static hosting alone does not execute `/api/health`.

## Current scope

M00 foundation only: six placeholder screens, typed exercise/game configuration, and local storage skeleton. Camera tracking, GPS, sign-in, pet growth, and multiplayer features are planned for later milestones. Movement video is intended to stay on-device.
