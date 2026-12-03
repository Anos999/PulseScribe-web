import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createAdminClient, verifyJwtAndGetProfile } from '@/lib/supabase';
import type { UserTier } from '@/types';

export const runtime = 'nodejs';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Cache-Control': 'no-store',
};

const SUBSCRIPTION_CYCLES = 120;
const ACTIVE_OR_PENDING_STATUSES = ['created', 'authenticated', 'active', 'pending'];

interface RazorpaySubscriptionResponse {
  id: string;
  plan_id: string;
  status: string;
  short_url?: string;
  notes?: Record<string, string>;
}

interface RazorpayPlanResponse {
  id: string;
  period: string;
  interval: number;
  item: {
    amount: number;
    currency: string;
  };
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number
): NextResponse {
  return NextResponse.json(body, { status, headers: CORS_HEADERS });
}

function getPlanId(tier: UserTier): string | null {
  const planId =
    tier === 'PLUS'
      ? process.env.RAZORPAY_PLAN_ID_PLUS_MONTHLY
      : tier === 'PRO'
        ? process.env.RAZORPAY_PLAN_ID_PRO_MONTHLY
        : null;

  return planId?.startsWith('plan_') ? planId : null;
}

function getExpectedPlanAmountInPaise(tier: UserTier): number {
  return tier === 'PLUS' ? 79_900 : 199_900;
}

function isRazorpayCheckoutUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'rzp.io';
  } catch {
    return false;
  }
}

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const profile = await verifyJwtAndGetProfile(request.headers.get('Authorization'));
  if (!profile) {
    return jsonResponse({ error: 'A valid signed-in session is required.' }, 401);
  }

  let tier: UserTier;
  try {
    const body: unknown = await request.json();
    if (
      typeof body !== 'object' ||
      body === null ||
      !('tier' in body) ||
      (body.tier !== 'PLUS' && body.tier !== 'PRO')
    ) {
      return jsonResponse({ error: 'Choose a valid subscription plan.' }, 400);
    }
    tier = body.tier;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const planId = getPlanId(tier);

  if (!keyId || !keyId.startsWith('rzp_test_') || !keySecret) {
    console.error('[razorpay] Test-mode API credentials are not configured.');
    return jsonResponse({ error: 'Razorpay test mode is not configured.' }, 503);
  }
  if (!planId) {
    console.error(`[razorpay] Test plan ID is missing or invalid for tier ${tier}.`);
    return jsonResponse({ error: 'This test subscription plan is not configured.' }, 503);
  }

  try {
    const admin = createAdminClient();
    const { data: existingSubscription, error: existingError } = await admin
      .from('razorpay_subscriptions')
      .select('tier, status, checkout_url')
      .eq('user_id', profile.id)
      .in('status', ACTIVE_OR_PENDING_STATUSES)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle<{ tier: UserTier; status: string; checkout_url: string | null }>();

    if (existingError) {
      throw new Error(`Failed to check existing subscriptions: ${existingError.message}`);
    }

    if (existingSubscription?.status === 'active') {
      return jsonResponse({ error: 'Your account already has an active subscription.' }, 409);
    }
    if (existingSubscription) {
      if (existingSubscription.tier !== tier) {
        return jsonResponse(
          { error: 'Finish or cancel your existing subscription before choosing another plan.' },
          409
        );
      }
      if (isRazorpayCheckoutUrl(existingSubscription.checkout_url)) {
        return jsonResponse({ checkoutUrl: existingSubscription.checkout_url }, 200);
      }
      return jsonResponse(
        { error: 'This subscription is awaiting activation. Please try again shortly.' },
        409
      );
    }

    const planResponse = await fetch(
      `https://api.razorpay.com/v1/plans/${encodeURIComponent(planId)}`,
      {
        headers: {
          Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        },
        cache: 'no-store',
      }
    );
    if (!planResponse.ok) {
      console.error('[razorpay] Configured test plan could not be retrieved:', planResponse.status);
      return jsonResponse({ error: 'The configured test subscription plan is unavailable.' }, 503);
    }

    const plan = (await planResponse.json()) as RazorpayPlanResponse;
    if (
      plan.id !== planId ||
      plan.period !== 'monthly' ||
      plan.interval !== 1 ||
      plan.item?.currency !== 'INR' ||
      plan.item?.amount !== getExpectedPlanAmountInPaise(tier)
    ) {
      console.error(`[razorpay] Test plan does not match the advertised ${tier} monthly INR price.`);
      return jsonResponse(
        { error: 'The configured test plan does not match the advertised monthly price.' },
        503
      );
    }

    const lockToken = randomUUID();
    const { data: lockClaimed, error: lockError } = await admin.rpc(
      'claim_razorpay_checkout_lock',
      {
        p_user_id: profile.id,
        p_tier: tier,
        p_lock_token: lockToken,
      }
    );
    if (lockError) {
      throw new Error(`Failed to reserve checkout for this account: ${lockError.message}`);
    }
    if (lockClaimed !== true) {
      return jsonResponse(
        { error: 'A checkout is already being created for your account. Please try again shortly.' },
        409
      );
    }

    let releaseLockOnExit = true;
    try {
      const { data: latestSubscription, error: latestError } = await admin
        .from('razorpay_subscriptions')
        .select('tier, status, checkout_url')
        .eq('user_id', profile.id)
        .in('status', ACTIVE_OR_PENDING_STATUSES)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle<{ tier: UserTier; status: string; checkout_url: string | null }>();

      if (latestError) {
        throw new Error(`Failed to recheck existing subscriptions: ${latestError.message}`);
      }
      if (latestSubscription?.status === 'active') {
        return jsonResponse({ error: 'Your account already has an active subscription.' }, 409);
      }
      if (latestSubscription) {
        if (latestSubscription.tier !== tier) {
          return jsonResponse(
            { error: 'Finish or cancel your existing subscription before choosing another plan.' },
            409
          );
        }
        if (isRazorpayCheckoutUrl(latestSubscription.checkout_url)) {
          return jsonResponse({ checkoutUrl: latestSubscription.checkout_url }, 200);
        }
        return jsonResponse(
          { error: 'This subscription is awaiting activation. Please try again shortly.' },
          409
        );
      }

      releaseLockOnExit = false;
      const response = await fetch('https://api.razorpay.com/v1/subscriptions', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          plan_id: planId,
          total_count: SUBSCRIPTION_CYCLES,
          quantity: 1,
          customer_notify: true,
          notes: {
            pulsescribe_user_id: profile.id,
            pulsescribe_tier: tier,
          },
        }),
        cache: 'no-store',
      });

      if (!response.ok) {
        releaseLockOnExit = response.status < 500;
        const errorBody = (await response.json().catch(() => null)) as
          | { error?: { code?: string } }
          | null;
        console.error('[razorpay] Subscription creation failed:', {
          status: response.status,
          code: errorBody?.error?.code ?? 'UNKNOWN',
        });
        return jsonResponse({ error: 'Razorpay could not create the test subscription.' }, 502);
      }

      const subscription = (await response.json()) as RazorpaySubscriptionResponse;
      if (
        !subscription.id ||
        subscription.plan_id !== planId ||
        !isRazorpayCheckoutUrl(subscription.short_url)
      ) {
        console.error('[razorpay] Subscription response was missing expected checkout details.');
        return jsonResponse({ error: 'Razorpay returned an invalid checkout response.' }, 502);
      }

      const { error: saveError } = await admin
        .from('razorpay_subscriptions')
        .upsert(
          {
            user_id: profile.id,
            provider_subscription_id: subscription.id,
            tier,
            status: subscription.status,
            checkout_url: subscription.short_url,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'provider_subscription_id', ignoreDuplicates: true }
        );

      if (saveError) {
        throw new Error(`Failed to save subscription mapping: ${saveError.message}`);
      }

      releaseLockOnExit = true;
      return jsonResponse({ checkoutUrl: subscription.short_url }, 201);
    } finally {
      if (releaseLockOnExit) {
        const { error: releaseError } = await admin.rpc('release_razorpay_checkout_lock', {
          p_user_id: profile.id,
          p_lock_token: lockToken,
        });
        if (releaseError) {
          console.error('[razorpay] Failed to release checkout lock:', releaseError);
        }
      }
    }
  } catch (error) {
    console.error('[razorpay] Subscription request failed:', error);
    return jsonResponse({ error: 'Could not start the test subscription.' }, 500);
  }
}
