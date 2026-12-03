import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  createAdminClient: vi.fn(),
  verifyJwtAndGetProfile: vi.fn(),
}));

vi.mock('@/lib/supabase', () => mocks);

import { POST as createSubscription } from '../src/app/api/razorpay/subscriptions/route';
import { POST as handleWebhook } from '../src/app/api/razorpay/webhook/route';
import { createHmac } from 'node:crypto';

const profile = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  email: 'person@example.com',
  tier: 'FREE' as const,
  slack_webhook_url: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

function createSubscriptionAdmin() {
  let lockClaimed = false;
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    in: vi.fn(() => query),
    order: vi.fn(() => query),
    limit: vi.fn(() => query),
    maybeSingle: vi.fn(async () => ({ data: null, error: null })),
    upsert: vi.fn(async () => ({ error: null })),
  };
  const rpc = vi.fn(async (name: string) => {
    if (name === 'claim_razorpay_checkout_lock') {
      if (lockClaimed) return { data: false, error: null };
      lockClaimed = true;
      return { data: true, error: null };
    }
    return { data: null, error: null };
  });

  return {
    client: { from: vi.fn(() => query), rpc },
    query,
  };
}

function checkoutRequest(tier: 'PLUS' | 'PRO' = 'PLUS'): NextRequest {
  return new NextRequest('https://pulsescribe.app/api/razorpay/subscriptions', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer test-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ tier }),
  });
}

describe('Razorpay subscription checkout', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test_example');
    vi.stubEnv('RAZORPAY_KEY_SECRET', 'test-secret');
    vi.stubEnv('RAZORPAY_PLAN_ID_PLUS_MONTHLY', 'plan_plus_test');
    vi.stubEnv('RAZORPAY_PLAN_ID_PRO_MONTHLY', 'plan_pro_test');
    mocks.verifyJwtAndGetProfile.mockResolvedValue(profile);
  });

  it('creates at most one provider subscription for concurrent checkout requests', async () => {
    const admin = createSubscriptionAdmin();
    mocks.createAdminClient.mockReturnValue(admin.client);
    const providerFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).includes('/v1/plans/')) {
        return Response.json({
          id: 'plan_plus_test',
          period: 'monthly',
          interval: 1,
          item: { amount: 79_900, currency: 'INR' },
        });
      }

      expect(init?.method).toBe('POST');
      await new Promise((resolve) => setTimeout(resolve, 25));
      return Response.json(
        {
          id: 'sub_test_123',
          plan_id: 'plan_plus_test',
          status: 'created',
          short_url: 'https://rzp.io/i/test-checkout',
        },
        { status: 201 }
      );
    });
    vi.stubGlobal('fetch', providerFetch);

    const responses = await Promise.all([
      createSubscription(checkoutRequest()),
      createSubscription(checkoutRequest()),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(providerFetch.mock.calls.filter(([url]) => String(url).includes('/v1/subscriptions')).length)
      .toBe(1);
    expect(admin.client.rpc.mock.calls.filter(([name]) => name === 'claim_razorpay_checkout_lock'))
      .toHaveLength(2);
  });

  it.each([
    { tier: 'PLUS' as const, planId: 'plan_plus_test', amount: 79_900 },
    { tier: 'PRO' as const, planId: 'plan_pro_test', amount: 199_900 },
  ])('accepts the configured INR amount for $tier', async ({ tier, planId, amount }) => {
    const admin = createSubscriptionAdmin();
    mocks.createAdminClient.mockReturnValue(admin.client);
    const providerFetch = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('/v1/plans/')) {
        return Response.json({
          id: planId,
          period: 'monthly',
          interval: 1,
          item: { amount, currency: 'INR' },
        });
      }

      return Response.json(
        {
          id: 'sub_test_123',
          plan_id: planId,
          status: 'created',
          short_url: 'https://rzp.io/i/test-checkout',
        },
        { status: 201 }
      );
    });
    vi.stubGlobal('fetch', providerFetch);

    const response = await createSubscription(checkoutRequest(tier));

    expect(response.status).toBe(201);
  });

  it('rejects a plan whose currency or amount differs from the INR price', async () => {
    const admin = createSubscriptionAdmin();
    mocks.createAdminClient.mockReturnValue(admin.client);
    const providerFetch = vi.fn(async () => Response.json({
      id: 'plan_plus_test',
      period: 'monthly',
      interval: 1,
      item: { amount: 79_900, currency: 'USD' },
    }));
    vi.stubGlobal('fetch', providerFetch);

    const response = await createSubscription(checkoutRequest('PLUS'));

    expect(response.status).toBe(503);
    expect(providerFetch).toHaveBeenCalledTimes(1);
    expect(admin.client.rpc).not.toHaveBeenCalled();
  });
});

describe('Razorpay webhook verification', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test_example');
    vi.stubEnv('RAZORPAY_KEY_SECRET', 'test-secret');
    vi.stubEnv('RAZORPAY_WEBHOOK_SECRET', 'webhook-secret');
  });

  it('rejects invalid signatures before touching subscription state', async () => {
    const admin = { rpc: vi.fn() };
    mocks.createAdminClient.mockReturnValue(admin);
    const body = JSON.stringify({ event: 'subscription.activated' });
    const request = new NextRequest('https://pulsescribe.app/api/razorpay/webhook', {
      method: 'POST',
      headers: { 'x-razorpay-signature': '0'.repeat(64) },
      body,
    });

    const response = await handleWebhook(request);

    expect(response.status).toBe(400);
    expect(admin.rpc).not.toHaveBeenCalled();
  });

  it('asks Razorpay to retry when another webhook holds the subscription lock', async () => {
    const admin = { rpc: vi.fn(async () => ({ data: false, error: null })) };
    mocks.createAdminClient.mockReturnValue(admin);
    const body = JSON.stringify({
      event: 'subscription.activated',
      payload: { subscription: { entity: { id: 'sub_test_123' } } },
    });
    const signature = createHmac('sha256', 'webhook-secret').update(body).digest('hex');
    const request = new NextRequest('https://pulsescribe.app/api/razorpay/webhook', {
      method: 'POST',
      headers: { 'x-razorpay-signature': signature },
      body,
    });
    const providerFetch = vi.fn();
    vi.stubGlobal('fetch', providerFetch);

    const response = await handleWebhook(request);

    expect(response.status).toBe(500);
    expect(providerFetch).not.toHaveBeenCalled();
    expect(admin.rpc).toHaveBeenCalledWith(
      'claim_razorpay_webhook_lock',
      expect.objectContaining({ p_provider_subscription_id: 'sub_test_123' })
    );
  });
});
