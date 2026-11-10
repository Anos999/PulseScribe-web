import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createAdminClient, verifyJwtAndGetProfile } from '@/lib/supabase';

export const runtime = 'nodejs';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Cache-Control': 'no-store',
};

const MANAGEABLE_STATUSES = ['created', 'authenticated', 'active', 'pending'];

interface SubscriptionMapping {
  provider_subscription_id: string;
  status: string;
  cancel_at_period_end: boolean;
}

interface RazorpaySubscriptionResponse {
  id: string;
}

function jsonResponse(body: Record<string, unknown>, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: CORS_HEADERS });
}

function isConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_') &&
      process.env.RAZORPAY_KEY_SECRET
  );
}

async function getUserSubscriptions(
  request: NextRequest
): Promise<
  | { response: NextResponse }
  | { admin: ReturnType<typeof createAdminClient>; subscriptions: SubscriptionMapping[] }
> {
  const profile = await verifyJwtAndGetProfile(request.headers.get('Authorization'));
  if (!profile) {
    return { response: jsonResponse({ error: 'A valid signed-in session is required.' }, 401) };
  }
  if (profile.tier === 'FREE') {
    return { response: jsonResponse({ error: 'There is no paid subscription to manage.' }, 404) };
  }
  if (!isConfigured()) {
    console.error('[razorpay-manage] Test-mode API credentials are not configured.');
    return { response: jsonResponse({ error: 'Subscription management is not configured.' }, 503) };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('razorpay_subscriptions')
    .select('provider_subscription_id, status, cancel_at_period_end')
    .eq('user_id', profile.id)
    .in('status', MANAGEABLE_STATUSES)
    .order('created_at', { ascending: false })
    .returns<SubscriptionMapping[]>();

  if (error) {
    throw new Error(`Failed to read account subscriptions: ${error.message}`);
  }

  return { admin, subscriptions: data ?? [] };
}

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const result = await getUserSubscriptions(request);
    if ('response' in result) return result.response;

    return jsonResponse({
      hasSubscription: result.subscriptions.length > 0,
      cancelAtPeriodEnd:
        result.subscriptions.length > 0 &&
        result.subscriptions.every((subscription) => subscription.cancel_at_period_end),
    }, 200);
  } catch (error) {
    console.error('[razorpay-manage] Failed to load subscription state:', error);
    return jsonResponse({ error: 'Could not load subscription details.' }, 500);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const result = await getUserSubscriptions(request);
    if ('response' in result) return result.response;
    if (result.subscriptions.length === 0) {
      return jsonResponse({ error: 'No active subscription was found for this account.' }, 404);
    }

    const subscriptionsToCancel = result.subscriptions.filter(
      (subscription) => !subscription.cancel_at_period_end
    );
    if (subscriptionsToCancel.length === 0) {
      return jsonResponse({ cancelAtPeriodEnd: true }, 200);
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      console.error('[razorpay-manage] Test-mode API credentials are not configured.');
      return jsonResponse({ error: 'Subscription management is not configured.' }, 503);
    }
    const authorization = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
    const failures: string[] = [];

    for (const subscription of subscriptionsToCancel) {
      const response = await fetch(
        `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(subscription.provider_subscription_id)}/cancel`,
        {
          method: 'POST',
          headers: {
            Authorization: authorization,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ cancel_at_cycle_end: true }),
          cache: 'no-store',
        }
      );

      if (!response.ok) {
        console.error('[razorpay-manage] Cancellation request failed:', {
          status: response.status,
          subscriptionId: subscription.provider_subscription_id,
        });
        failures.push(subscription.provider_subscription_id);
        continue;
      }

      const canceled = (await response.json()) as RazorpaySubscriptionResponse;
      if (canceled.id !== subscription.provider_subscription_id) {
        console.error('[razorpay-manage] Razorpay returned a different subscription ID.');
        failures.push(subscription.provider_subscription_id);
        continue;
      }

      const { error } = await result.admin
        .from('razorpay_subscriptions')
        .update({
          cancel_at_period_end: true,
          updated_at: new Date().toISOString(),
        })
        .eq('provider_subscription_id', subscription.provider_subscription_id);

      if (error) {
        console.error('[razorpay-manage] Failed to persist scheduled cancellation:', error);
        failures.push(subscription.provider_subscription_id);
      }
    }

    if (failures.length > 0) {
      return jsonResponse(
        { error: 'Cancellation could not be confirmed for every subscription. Please retry.' },
        502
      );
    }

    return jsonResponse({ cancelAtPeriodEnd: true }, 200);
  } catch (error) {
    console.error('[razorpay-manage] Failed to schedule subscription cancellation:', error);
    return jsonResponse({ error: 'Could not schedule subscription cancellation.' }, 500);
  }
}
