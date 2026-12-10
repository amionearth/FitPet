# M01 — Guest profile and onboarding
**Status:** Implemented locally  |  **Showcase:** Start FitPet without creating an account.

## Current product decision
FitPet runs as a local guest app. Do not add Google sign-in, email sign-in, login routes, Supabase authentication, or cloud-account setup. The user explicitly chose not to require login.

## Goal
Let a person create a local profile, choose a companion, and save basic fitness preferences on this device.

## Current implementation
- The app opens directly to the activity dashboard.
- The You tab collects a display name, companion species and name, body stats, experience level, and fitness goal.
- Profile, companion, workout, challenge, and reward state persist through localStorage.
- No account or environment variables are required.

## Acceptance checks
- App opens without a sign-in gate.
- A profile can be created without internet or credentials.
- Profile and companion remain after refreshing the same browser.
- Form bounds reject values outside the configured ranges.

## Limitations
Local storage is device/browser-specific. Cloud synchronization and cross-device recovery are not implemented.
