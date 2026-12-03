import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase';

export const runtime = 'nodejs';

const HANDOFF_CODE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const CODE_VERIFIER_PATTERN = /^[A-Za-z0-9._~-]{43,128}$/;
const MAX_REQUEST_BYTES = 4096;

interface RedeemHandoffRequest {
  code: string;
  verifier: string;
}

function noStoreJson(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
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

function isValidRedeemRequest(value: unknown): value is RedeemHandoffRequest {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const body = value as Record<string, unknown>;
  return (
    typeof body.code === 'string' &&
    HANDOFF_CODE_PATTERN.test(body.code) &&
    typeof body.verifier === 'string' &&
    CODE_VERIFIER_PATTERN.test(body.verifier)
  );
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = await readJsonBody(request);
  if (!isValidRedeemRequest(body)) {
    return noStoreJson({ error: 'The desktop handoff request is invalid.' }, 400);
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('[auth] Desktop handoff is missing server-side Supabase configuration.');
    return noStoreJson({ error: 'Secure desktop sign-in is not configured.' }, 503);
  }

  const codeHash = createHash('sha256').update(body.code).digest('hex');
  const codeChallenge = createHash('sha256')
    .update(body.verifier)
    .digest('base64url');
  const admin = createAdminClient();
  const { data: handoff, error } = await admin
    .from('desktop_auth_handoffs')
    .delete()
    .eq('code_hash', codeHash)
    .eq('code_challenge', codeChallenge)
    .gt('expires_at', new Date().toISOString())
    .select('access_token, refresh_token')
    .maybeSingle();

  if (error) {
    console.error('[auth] Could not redeem desktop handoff:', error.message);
    return noStoreJson({ error: 'Secure desktop sign-in is temporarily unavailable.' }, 503);
  }
  if (!handoff) {
    return noStoreJson({ error: 'The desktop sign-in code is invalid or expired.' }, 401);
  }

  return noStoreJson({
    accessToken: handoff.access_token,
    refreshToken: handoff.refresh_token,
  });
}
