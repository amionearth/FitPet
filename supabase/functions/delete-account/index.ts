import { createClient } from 'npm:@supabase/supabase-js@^2';

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const allowedOrigins = (Deno.env.get('FITPET_ALLOWED_ORIGINS') ?? '').split(',').map((value) => value.trim()).filter(Boolean);

Deno.serve(async (request) => {
  const origin = request.headers.get('origin');
  const corsHeaders: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (origin && allowedOrigins.includes(origin)) corsHeaders['Access-Control-Allow-Origin'] = origin;
  const respond = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: corsHeaders });

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
  if (request.method !== 'POST') return respond({ error: 'Method not allowed' }, 405);
  if (origin && !allowedOrigins.includes(origin)) return respond({ error: 'Origin not allowed' }, 403);
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return respond({ error: 'Account deletion service is not configured' }, 503);

  const authorization = request.headers.get('authorization') ?? '';
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return respond({ error: 'Authentication required' }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: 'Bearer ' + token } },
  });
  const { data: { user }, error: authError } = await userClient.auth.getUser(token);
  if (authError || !user) return respond({ error: 'Session is invalid or expired' }, 401);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);
  if (deleteError) return respond({ error: 'Account deletion failed. Please retry or contact support.' }, 502);
  return respond({ deleted: true });
});
