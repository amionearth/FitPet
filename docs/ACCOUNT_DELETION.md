# Account deletion setup

The `supabase/functions/delete-account` Edge Function deletes only the account identified by its verified bearer token. It reads `SUPABASE_SERVICE_ROLE_KEY` inside the Edge Function runtime; this secret must never be added to Vite variables or the browser bundle.

Deploy the function with Supabase's built-in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` secrets. Set `FITPET_ALLOWED_ORIGINS` to a comma-separated list of exact production and preview origins that may invoke account deletion. Keep the function's JWT verification enabled.

The profile and guest snapshot rows cascade from `auth.users`. The client asks for confirmation, invokes the function, signs out, and clears this browser's FitPet local data only after the server confirms deletion. Deletion removes cloud account data; local data on another device or an exported copy cannot be remotely erased and must be cleared on that device.

This function has not been deployed or tested because the project credentials are not configured. Test deletion with a disposable account before enabling the control in production.
