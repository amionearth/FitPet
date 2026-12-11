# M01 — Accounts, guest mode, and profile setup

**Status:** Code implementation in progress; live Supabase tests pending. Google sign-in is intentionally omitted by user direction.

## Goal

Support optional real email/password accounts without removing offline guest play. Google sign-in is not required. Connected users have a Supabase-owned profile. A guest can keep using this device and later attach an unverified snapshot to their account exactly once.

## Current implementation

- Auth welcome, email registration, email/password sign-in, forgot-password/reset, callback and session restoration screens.
- Guest mode remains local and persists across refresh.
- Supabase profile bootstrap and own-row RLS are defined in the database migration.
- Guest history import is consent-based, idempotent, and stored as an immutable unverified snapshot; it does not grant authoritative progression.
- Secure account deletion is handled by a Supabase Edge Function using the authenticated user token and a server-only secret.

## Acceptance checks

- Automated: auth input schema tests and frontend build.
- Database: run the RLS/integration tests with Supabase CLI against a disposable local project.
- External: verify email, password reset, session restore and account deletion with project credentials.
- Guest: profile creation, offline workouts, and an import prompt after account sign-in.
- Device: test email callback URLs in mobile Chrome and installed Capacitor builds once available.

## Setup required

Create a Supabase project, set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, apply database migrations, deploy delete-account, and allow the callback/reset URLs. No service-role secret belongs in the browser.
