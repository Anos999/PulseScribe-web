import { createHash, randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase';

export const runtime = 'nodejs';

const CODE_CHALLENGE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const CODE_TTL_MS = 2 * 60 * 1000;
const MAX_REQUEST_BYTES = 16_384;

interface CreateHandoffRequest {
  codeChallenge: string;
  refreshToken: string;
}

async function readJsonBody(request: NextRequest): Promise<unknown | null> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > MAX_REQUEST_BYTES) {
    return null;
  }

  const body = await request.text();
  if (Buffer.byteLength(body, 'utf8') > MAX_REQUEST_BYTES) {
    return null;
  }

  try {
    return JSON.parse(body) as unknown;
  } catch {
    return null;
  }
}

function isValidCreateRequest(value: unknown): value is CreateHandoffRequest {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const body = value as Record<string, unknown>;
  return (
    typeof body.codeChallenge === 'string' &&
    CODE_CHALLENGE_PATTERN.test(body.codeChallenge) &&
    typeof body.refreshToken === 'string' &&
    body.refreshToken.length > 0 &&
    body.refreshToken.length <= 4096
  );
}

function noStoreJson(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const authorization = request.headers.get('authorization');
  const bearerMatch = authorization?.match(/^Bearer ([^\s]+)$/);
  if (!bearerMatch) {
    return noStoreJson({ error: 'A valid sign-in session is required.' }, 401);
  }

  const body = await readJsonBody(request);
  if (!isValidCreateRequest(body)) {
    return noStoreJson({ error: 'The desktop handoff request is invalid.' }, 400);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('[auth] Desktop handoff is missing server-side Supabase configuration.');
    return noStoreJson({ error: 'Secure desktop sign-in is not configured.' }, 503);
  }

  const admin = createAdminClient();
  const { data: userData, error: authError } = await admin.auth.getUser(bearerMatch[1]);
  if (authError || !userData.user) {
    return noStoreJson({ error: 'The sign-in session is invalid or expired.' }, 401);
  }

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: refreshedData, error: refreshError } = await authClient.auth.refreshSession({
    refresh_token: body.refreshToken,
  });
  if (
    refreshError ||
    !refreshedData.session ||
    refreshedData.user?.id !== userData.user.id
  ) {
    return noStoreJson({ error: 'The sign-in session is invalid or expired.' }, 401);
  }

  const now = new Date();
  const { error: cleanupError } = await admin
    .from('desktop_auth_handoffs')
    .delete()
    .lt('expires_at', now.toISOString());
  if (cleanupError) {
    console.error('[auth] Could not clear expired desktop handoffs:', cleanupError.message);
    return noStoreJson({ error: 'Secure desktop sign-in is temporarily unavailable.' }, 503);
  }

  const code = randomBytes(32).toString('base64url');
  const codeHash = createHash('sha256').update(code).digest('hex');
  const { error: insertError } = await admin.from('desktop_auth_handoffs').insert({
    code_hash: codeHash,
    code_challenge: body.codeChallenge,
    user_id: userData.user.id,
    access_token: refreshedData.session.access_token,
    refresh_token: refreshedData.session.refresh_token,
    expires_at: new Date(now.getTime() + CODE_TTL_MS).toISOString(),
  });

  if (insertError) {
    console.error('[auth] Could not create desktop handoff:', insertError.message);
    return noStoreJson({ error: 'Secure desktop sign-in is temporarily unavailable.' }, 503);
  }

  return noStoreJson({
    code,
    accessToken: refreshedData.session.access_token,
    refreshToken: refreshedData.session.refresh_token,
  }, 201);
}
