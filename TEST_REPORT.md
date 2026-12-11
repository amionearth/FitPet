# FitPet test report

**Updated:** 2026-12-11

## Automated checks

| Check | Result | Evidence |
|---|---|---|
| `npm run build` | PASS | TypeScript and Vite production build succeeded. |
| `npm test` | PASS | 7 test files, 20 tests passed, including GPS distance/filter/accuracy and OpenFreeMap URL selection. |
| OpenFreeMap style request | PASS | `https://tiles.openfreemap.org/styles/liberty` returned HTTP 200; MapLibre v8 style JSON had 111 layers and vector/raster sources. |
| Supabase SQL integration tests | NOT RUN | Supabase CLI is absent and Docker Desktop's Linux engine is not running. No database is configured. |
| Live authentication/persistence | NOT RUN | No Supabase project environment variables are configured. |
| Physical camera/GPS/step/AR | NOT RUN | No test phone is connected. |
| Vercel deployment/API health | NOT RUN | Vercel dashboard is still awaiting GitHub sign-in; no live deployment URL was verified. |

## Build note

Vite reports large lazy-loaded chunks: model-viewer and MapLibre are each approximately 1 MB uncompressed. This does not fail the build, but initial loading performance should be measured on mobile.

