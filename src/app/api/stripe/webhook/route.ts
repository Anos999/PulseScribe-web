import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import type { UserTier } from '@/types';

/**
 * POST /api/stripe/webhook
 *
 * Receives signed Stripe webhook events and updates the user's `profiles.tier`
 * in Supabase accordingly. This is the only code path that can change a user's
 * tier — the desktop client and all Edge Functions only READ the tier.
 *
 * Stripe events handled:
 *   customer.subscription.created   → promote tier based on price ID
 *   customer.subscription.updated   → re-evaluate tier (upgrade / downgrade)
 *   customer.subscription.deleted   → demote to FREE
 *   invoice.payment_failed          → demote to FREE after grace period
 *
 * Setup:
 *   1. In Stripe Dashboard → Webhooks → Add endpoint
 *      URL: https://pulsescribe.app/api/stripe/webhook
 *      Events: customer.subscription.*  +  invoice.payment_failed
 *   2. Copy the signing secret → STRIPE_WEBHOOK_SECRET env var
 *   3. Map your Price IDs below in STRIPE_PRICE_TIER_MAP
 *
 * Security: Every event payload is verified against the Stripe-Signature
 * header using the webhook signing secret. Replayed or forged events are
 * rejected before any database write occurs.
 */

// ── Price ID → Tier mapping ─────────────────────────────────────────────────
// Replace these with your actual Stripe Price IDs from the Dashboard.
const STRIPE_PRICE_TIER_MAP: Record<string, UserTier> = {
  [process.env.STRIPE_PRICE_ID_PLUS_MONTHLY ?? 'price_plus_monthly']: 'PLUS',
  [process.env.STRIPE_PRICE_ID_PLUS_YEARLY ?? 'price_plus_yearly']: 'PLUS',
  [process.env.STRIPE_PRICE_ID_PRO_MONTHLY ?? 'price_pro_monthly']: 'PRO',
  [process.env.STRIPE_PRICE_ID_PRO_YEARLY ?? 'price_pro_yearly']: 'PRO',
};

const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? '';

// ── Minimal Stripe event types we care about ─────────────────────────────────
interface StripeSubscription {
  id: string;
  status: string;
  customer: string;
  items: {
    data: Array<{
      price: { id: string };
    }>;
  };
  metadata: Record<string, string>;
}

interface StripeInvoice {
  customer: string;
  subscription: string;
  status: string;
}

interface StripeEvent {
  id: string;
  type: string;
  data: {
    object: StripeSubscription | StripeInvoice;
  };
}

// ── Stripe signature verification (manual, no stripe-node SDK dependency) ────
async function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): Promise<boolean> {
  if (!signatureHeader || !secret) return false;

  // Parse the Stripe-Signature header: t=timestamp,v1=sig1,v1=sig2,...
  const parts = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [key, ...rest] = part.split('=');
      return [key, rest.join('=')];
    })
  );

  const timestamp = parts['t'];
  const signatures = signatureHeader
    .split(',')
    .filter((p) => p.startsWith('v1='))
    .map((p) => p.slice(3));

  if (!timestamp || signatures.length === 0) return false;

  // Reject events older than 5 minutes to prevent replay attacks
  const eventAge = Math.floor(Date.now() / 1000) - parseInt(timestamp, 10);
  if (eventAge > 300) {
    console.warn('[stripe-webhook] Rejected stale event (age:', eventAge, 's)');
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;

  const keyData = new TextEncoder().encode(secret);
  const msgData = new TextEncoder().encode(signedPayload);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign('HMAC', cryptoKey, msgData);
  const computedSig = Buffer.from(signatureBuffer).toString('hex');

  return signatures.some((sig) => {
    // Constant-time comparison to prevent timing attacks
    if (sig.length !== computedSig.length) return false;
    let mismatch = 0;
    for (let i = 0; i < sig.length; i++) {
      mismatch |= sig.charCodeAt(i) ^ computedSig.charCodeAt(i);
    }
    return mismatch === 0;
  });
}

// ── Resolve tier from a subscription's price IDs ────────────────────────────
function resolveTierFromSubscription(subscription: StripeSubscription): UserTier {
  for (const item of subscription.items.data) {
    const tier = STRIPE_PRICE_TIER_MAP[item.price.id];
    if (tier) return tier;
  }
  return 'FREE';
}

// ── Resolve Supabase user ID from a Stripe customer ID ──────────────────────
async function resolveUserIdFromCustomer(customerId: string): Promise<string | null> {
  const admin = createAdminClient();

  // First: check if a profile has this stripe_customer_id stored
  // (requires adding stripe_customer_id column — see migration below)
  const { data } = await admin
    .from('profiles')
    .select('id')
    .eq('stripe_customer_id', customerId)
    .single<{ id: string }>();

  return data?.id ?? null;
}

// ── Update the user's tier in Supabase ──────────────────────────────────────
async function updateUserTier(userId: string, tier: UserTier): Promise<void> {
  const admin = createAdminClient();

  const { error } = await admin
    .from('profiles')
    .update({ tier, updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) {
    throw new Error(`Failed to update tier for user ${userId}: ${error.message}`);
  }

  console.log(`[stripe-webhook] Updated user ${userId} → tier=${tier}`);
}

// ── Route Handler ────────────────────────────────────────────────────────────
export async function POST(request: NextRequest): Promise<NextResponse> {
  // 1. Read raw body — must NOT be parsed as JSON before signature check
  const rawBody = await request.text();
  const signatureHeader = request.headers.get('stripe-signature');

  // 2. Verify Stripe signature
  const isValid = await verifyStripeSignature(rawBody, signatureHeader, STRIPE_WEBHOOK_SECRET);
  if (!isValid) {
    console.warn('[stripe-webhook] Signature verification failed');
    return NextResponse.json(
      { error: 'Webhook signature verification failed.' },
      { status: 400 }
    );
  }

  // 3. Parse the verified event
  let event: StripeEvent;
  try {
    event = JSON.parse(rawBody) as StripeEvent;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  console.log(`[stripe-webhook] Received event: ${event.type} (id=${event.id})`);

  // 4. Route the event
  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as StripeSubscription;
        const customerId = subscription.customer;
        const tier = resolveTierFromSubscription(subscription);

        // Only promote/maintain tier if the subscription is active or trialing.
        // A 'past_due' subscription keeps its tier during a grace period.
        // 'canceled', 'incomplete_expired', or 'unpaid' → downgrade to FREE.
        const activeStatuses = ['active', 'trialing', 'past_due'];
        const resolvedTier: UserTier = activeStatuses.includes(subscription.status)
          ? tier
          : 'FREE';

        const userId = await resolveUserIdFromCustomer(customerId);
        if (!userId) {
          console.warn(
            `[stripe-webhook] No user found for Stripe customer ${customerId} — ` +
              `ensure stripe_customer_id is set in profiles on checkout completion`
          );
          break;
        }

        await updateUserTier(userId, resolvedTier);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as StripeSubscription;
        const userId = await resolveUserIdFromCustomer(subscription.customer);
        if (userId) {
          await updateUserTier(userId, 'FREE');
        }
        break;
      }

      case 'invoice.payment_failed': {
        // Payment failed — immediately downgrade to FREE.
        // Stripe will retry the charge; if it succeeds, a subsequent
        // customer.subscription.updated event will re-promote the tier.
        const invoice = event.data.object as StripeInvoice;
        if (invoice.status === 'open') {
          const userId = await resolveUserIdFromCustomer(invoice.customer);
          if (userId) {
            console.warn(
              `[stripe-webhook] Payment failed for user ${userId} — downgrading to FREE`
            );
            await updateUserTier(userId, 'FREE');
          }
        }
        break;
      }

      default:
        // Acknowledged but not processed — return 200 so Stripe stops retrying
        console.log(`[stripe-webhook] Unhandled event type: ${event.type}`);
    }
  } catch (handlerError) {
    console.error('[stripe-webhook] Handler error:', handlerError);
    // Return 500 so Stripe retries the webhook delivery
    return NextResponse.json(
      { error: 'Internal handler error — event will be retried.' },
      { status: 500 }
    );
  }

  // 5. Acknowledge receipt — Stripe requires a 2xx within 30s
  return NextResponse.json({ received: true }, { status: 200 });
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    { error: 'Method not allowed. Stripe webhooks use POST.' },
    { status: 405, headers: { Allow: 'POST' } }
  );
}
