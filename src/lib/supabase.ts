import { createClient } from '@supabase/supabase-js';
import type { ProfileRow } from '@/types';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

if (!SUPABASE_URL) {
  console.warn('[supabase] NEXT_PUBLIC_SUPABASE_URL is not set.');
}

/**
 * Browser-safe Supabase client. Uses the anon key.
 * Constrained by Row Level Security — safe to use in client components.
 */
export function createBrowserClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

/**
 * Server-only Supabase admin client. Uses the service role key.
 * Can bypass RLS — MUST only be called from Route Handlers or Server Actions.
 * Never expose this client or its key to the browser.
 */
export function createAdminClient() {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      '[supabase] SUPABASE_SERVICE_ROLE_KEY is not set. ' +
        'This client can only be used in server-side code.'
    );
  }
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Verify a JWT from an Authorization: Bearer header and return the user's
 * profile row including their tier. Returns null if the token is invalid.
 * Used in API Route Handlers for server-side tier enforcement.
 */
export async function verifyJwtAndGetProfile(
  authorizationHeader: string | null
): Promise<ProfileRow | null> {
  if (!authorizationHeader?.startsWith('Bearer ')) {
    return null;
  }

  const jwt = authorizationHeader.slice(7);

  try {
    const admin = createAdminClient();

    const { data: userData, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !userData.user) {
      return null;
    }

    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .select('id, email, tier, slack_webhook_url, created_at, updated_at')
      .eq('id', userData.user.id)
      .single<ProfileRow>();

    if (profileError || !profile) {
      return null;
    }

    return profile;
  } catch {
    return null;
  }
}
