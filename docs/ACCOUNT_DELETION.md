# Account deletion setup

The Supabase Edge Function at supabase/functions/delete-account deletes the account identified by its verified bearer token. The service-role secret exists only in the Edge Function runtime and must never be exposed to Vite or committed.

Deploy with Supabase's built-in SUPABASE_URL and SUPABASE_ANON_KEY plus the project secret SUPABASE_SERVICE_ROLE_KEY. Set FITPET_ALLOWED_ORIGINS to a comma-separated allowlist of exact production and preview origins. Keep JWT verification enabled.

Rows referencing auth.users cascade when the account is deleted. The client confirms before calling the function. Local browser data is kept and remains a guest journey; deleting an account cannot erase local copies on other devices.

This function and its database cascade have not been deployed or verified because this workspace has no Supabase project credentials. Test with a disposable account before enabling account deletion in production.
