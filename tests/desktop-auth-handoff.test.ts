import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  createAdminClient: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock('@/lib/supabase', () => mocks);
vi.mock('@supabase/supabase-js', () => ({ createClient: mocks.createClient }));

import { POST as createHandoff } from '../src/app/api/auth/desktop-handoff/route';
import { POST as redeemHandoff } from '../src/app/api/auth/desktop-handoff/redeem/route';

function createAdmin(handoff: { access_token: string; refresh_token: string } | null = null) {
  const query = {
    delete: vi.fn(() => query),
    lt: vi.fn(async () => ({ error: null })),
    insert: vi.fn(async (_record: unknown) => ({ error: null })),
    eq: vi.fn(() => query),
    gt: vi.fn(() => query),
    select: vi.fn(() => query),
    maybeSingle: vi.fn(async () => ({ data: handoff, error: null })),
  };
  const client = {
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: { id: '550e8400-e29b-41d4-a716-446655440000' } },
        error: null,
      })),
    },
    from: vi.fn(() => query),
  };
  return { client, query };
}

function createRequest(
  url: string,
  body: unknown,
  authorization?: string
): NextRequest {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (authorization) headers.set('Authorization', authorization);
  return new NextRequest(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

describe('desktop auth handoff', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://supabase.example.test');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'public-test-key');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'server-only-test-key');
    mocks.createClient.mockReturnValue({
      auth: {
        refreshSession: vi.fn(async () => ({
          data: {
            session: {
              access_token: 'refreshed-access-token',
              refresh_token: 'refreshed-refresh-token',
            },
            user: { id: '550e8400-e29b-41d4-a716-446655440000' },
          },
          error: null,
        })),
      },
    });
  });

  it('requires an authenticated browser session before creating a handoff', async () => {
    const response = await createHandoff(
      createRequest(
        'https://pulsescribe.example.test/api/auth/desktop-handoff',
        { codeChallenge: 'A'.repeat(43), refreshToken: 'refresh-token' }
      )
    );

    expect(response.status).toBe(401);
    expect(mocks.createAdminClient).not.toHaveBeenCalled();
  });

  it('rejects malformed PKCE challenges before contacting Supabase', async () => {
    const response = await createHandoff(
      createRequest(
        'https://pulsescribe.example.test/api/auth/desktop-handoff',
        { codeChallenge: 'invalid', refreshToken: 'refresh-token' },
        'Bearer access-token'
      )
    );

    expect(response.status).toBe(400);
    expect(mocks.createAdminClient).not.toHaveBeenCalled();
  });

  it('stores only a hash of the one-time code and returns the raw code once', async () => {
    const admin = createAdmin();
    mocks.createAdminClient.mockReturnValue(admin.client);
    const response = await createHandoff(
      createRequest(
        'https://pulsescribe.example.test/api/auth/desktop-handoff',
        { codeChallenge: 'A'.repeat(43), refreshToken: 'refresh-token' },
        'Bearer access-token'
      )
    );
    const payload = await response.json() as {
      code: string;
      accessToken: string;
      refreshToken: string;
    };
    const inserted = admin.query.insert.mock.calls[0][0] as {
      code_hash: string;
      access_token: string;
      refresh_token: string;
    };

    expect(response.status).toBe(201);
    expect(payload.code).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(inserted.code_hash).toBe(createHash('sha256').update(payload.code).digest('hex'));
    expect(inserted).toMatchObject({
      access_token: 'refreshed-access-token',
      refresh_token: 'refreshed-refresh-token',
    });
    expect(payload).toMatchObject({
      accessToken: 'refreshed-access-token',
      refreshToken: 'refreshed-refresh-token',
    });
  });

  it('rejects a refresh token belonging to a different user', async () => {
    const admin = createAdmin();
    mocks.createAdminClient.mockReturnValue(admin.client);
    mocks.createClient.mockReturnValue({
      auth: {
        refreshSession: vi.fn(async () => ({
          data: {
            session: { access_token: 'other-access', refresh_token: 'other-refresh' },
            user: { id: 'another-user-id' },
          },
          error: null,
        })),
      },
    });

    const response = await createHandoff(
      createRequest(
        'https://pulsescribe.example.test/api/auth/desktop-handoff',
        { codeChallenge: 'A'.repeat(43), refreshToken: 'refresh-token' },
        'Bearer access-token'
      )
    );

    expect(response.status).toBe(401);
    expect(admin.query.insert).not.toHaveBeenCalled();
  });

  it('redeems a code only with the verifier bound to its challenge', async () => {
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    const code = 'C'.repeat(43);
    const admin = createAdmin({
      access_token: 'access-token',
      refresh_token: 'refresh-token',
    });
    mocks.createAdminClient.mockReturnValue(admin.client);

    const response = await redeemHandoff(
      createRequest(
        'https://pulsescribe.example.test/api/auth/desktop-handoff/redeem',
        { code, verifier }
      )
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    expect(admin.query.eq).toHaveBeenCalledWith(
      'code_hash',
      createHash('sha256').update(code).digest('hex')
    );
    expect(admin.query.eq).toHaveBeenCalledWith(
      'code_challenge',
      createHash('sha256').update(verifier).digest('base64url')
    );
  });

  it('rejects malformed or unbound redemption requests', async () => {
    const response = await redeemHandoff(
      createRequest(
        'https://pulsescribe.example.test/api/auth/desktop-handoff/redeem',
        { code: 'not-a-code', verifier: 'not-a-verifier' }
      )
    );

    expect(response.status).toBe(400);
    expect(mocks.createAdminClient).not.toHaveBeenCalled();
  });
});
