import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import type { UserTier } from '@/types';

export const runtime = 'nodejs';

const SUBSCRIPTION_EVENTS = new Set([
  'subscription.authenticated',
  'subscription.activated',
  'subscription.charged',
  'subscription.completed',
  'subscription.updated',
  'subscription.pending',
  'subscription.halted',
  'subscription.cancelled',
  'subscription.paused',
  'subscription.resumed',
]);

interface RazorpayWebhookEvent {
  id?: string;
  event?: string;
  payload?: {
    subscription?: {
      entity?: {
        id?: string;
      };
    };
  };
}

interface RazorpaySubscription {
  id: string;
  plan_id: string;
  status: string;
  short_url?: string | null;
  notes?: Record<string, string> | null;
}

function resolveTier(planId: string): UserTier | null {
  const plusPlanId = process.env.RAZORPAY_PLAN_ID_PLUS_MONTHLY;
  const proPlanId = process.env.RAZORPAY_PLAN_ID_PRO_MONTHLY;
  if (plusPlanId && planId === plusPlanId) {
    return 'PLUS';
  }
  if (proPlanId && planId === proPlanId) {
    return 'PRO';
  }
  return null;
}

function verifySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest();
  const received = Buffer.from(signature, 'hex');
  return received.length === expected.length && timingSafeEqual(received, expected);
}

async function fetchCurrentSubscription(
  subscriptionId: string,
  keyId: string,
  keySecret: string
): Promise<RazorpaySubscription> {
  const response = await fetch(
    `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
    {
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
      },
      cache: 'no-store',
    }
  );

  if (!response.ok) {
    throw new Error(`Razorpay subscription lookup failed with status ${response.status}.`);
  }
  return (await response.json()) as RazorpaySubscription;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!webhookSecret || !keyId?.startsWith('rzp_test_') || !keySecret) {
    console.error('[razorpay-webhook] Test-mode credentials or webhook secret are not configured.');
    return NextResponse.json({ error: 'Webhook is not configured.' }, { status: 503 });
  }

  const rawBody = await request.text();
  if (!verifySignature(rawBody, request.headers.get('x-razorpay-signature'), webhookSecret)) {
    return NextResponse.json({ error: 'Webhook signature verification failed.' }, { status: 400 });
  }

  let event: RazorpayWebhookEvent;
  try {
    event = JSON.parse(rawBody) as RazorpayWebhookEvent;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (!event.event || !SUBSCRIPTION_EVENTS.has(event.event)) {
    return NextResponse.json({ received: true }, { status: 200 });
  }

  const subscriptionId = event.payload?.subscription?.entity?.id;
  if (!subscriptionId) {
    return NextResponse.json({ error: 'Subscription ID is missing.' }, { status: 400 });
  }

  const admin = createAdminClient();
  const lockToken = randomUUID();
  const { data: claimed, error: claimError } = await admin.rpc(
    'claim_razorpay_webhook_lock',
    {
      p_provider_subscription_id: subscriptionId,
      p_lock_token: lockToken,
    }
  );
  if (claimError) {
    console.error('[razorpay-webhook] Failed to claim subscription processing lock:', claimError);
    return NextResponse.json({ error: 'Webhook processing is temporarily unavailable.' }, { status: 500 });
  }
  if (claimed !== true) {
    return NextResponse.json(
      { error: 'Subscription webhook is already being processed; retry later.' },
      { status: 500 }
    );
  }

  let lockHandled = false;
  try {
    // Read the latest state from Razorpay so delayed/retried webhooks cannot
    // overwrite a newer subscription state with an older event. The DB lock
    // serializes this read with state persistence for the same subscription.
    const subscription = await fetchCurrentSubscription(subscriptionId, keyId, keySecret);
    if (subscription.id !== subscriptionId) {
      throw new Error('Razorpay returned a different subscription than requested.');
    }
    const userId = subscription.notes?.pulsescribe_user_id;
    const tier = resolveTier(subscription.plan_id);

    const isValidUserId =
      typeof userId === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
    if (!isValidUserId) {
      console.warn('[razorpay-webhook] Subscription has no valid PulseScribe account reference.');
      return NextResponse.json({ received: true }, { status: 200 });
    }
    if (!tier || subscription.notes?.pulsescribe_tier !== tier) {
      console.error('[razorpay-webhook] Subscription plan does not match configured test plans.');
      return NextResponse.json({ error: 'Subscription plan is not configured.' }, { status: 500 });
    }

    const { data: applied, error: applyError } = await admin.rpc(
      'apply_razorpay_subscription_state',
      {
        p_provider_subscription_id: subscription.id,
        p_lock_token: lockToken,
        p_user_id: userId,
        p_tier: tier,
        p_status: subscription.status,
        p_checkout_url: subscription.short_url ?? null,
      }
    );
    if (applyError) {
      throw new Error(`Failed to apply subscription state: ${applyError.message}`);
    }
    if (applied !== true) {
      return NextResponse.json(
        { error: 'Subscription processing lock expired; Razorpay should retry.' },
        { status: 500 }
      );
    }

    lockHandled = true;
    console.log(`[razorpay-webhook] Processed ${event.event} for user ${userId}.`);
    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error('[razorpay-webhook] Event processing failed:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed; Razorpay may retry this event.' },
      { status: 500 }
    );
  } finally {
    if (!lockHandled) {
      const { error: releaseError } = await admin.rpc('release_razorpay_webhook_lock', {
        p_provider_subscription_id: subscriptionId,
        p_lock_token: lockToken,
      });
      if (releaseError) {
        console.error('[razorpay-webhook] Failed to release subscription processing lock:', releaseError);
      }
    }
  }
}
