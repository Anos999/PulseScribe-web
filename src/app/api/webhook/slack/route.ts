import { NextRequest, NextResponse } from 'next/server';
import { verifyJwtAndGetProfile } from '@/lib/supabase';
import { buildSlackPayload } from '@/lib/slack';
import type { SlackWebhookRequestBody } from '@/types';

/**
 * POST /api/webhook/slack
 *
 * Secure Slack relay endpoint called by the PulseScribe Desktop app (PRO tier).
 *
 * Pipeline:
 *  1. Extract and verify the Supabase JWT from the Authorization header
 *  2. Confirm the user's `profiles.tier` is explicitly 'PRO' → 403 otherwise
 *  3. Validate that the payload's webhookUrl is a legitimate Slack URL (SSRF guard)
 *  4. Convert the Markdown summary to Slack Block Kit JSON
 *  5. POST to the user's Slack webhook and relay the result
 *
 * Security notes:
 *  - This route never trusts the client's claimed tier — it always reads from DB
 *  - The webhookUrl is validated against a strict allowlist prefix before use
 *  - No Slack webhook URL is ever stored here; it comes from the authenticated
 *    profile row in Supabase (server-side) or is passed by the client (validated)
 *  - Rate limiting is handled at the Vercel/CDN level (configure in vercel.json)
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  // ── 1. Parse body ───────────────────────────────────────────────────────
  let body: SlackWebhookRequestBody;
  try {
    body = (await request.json()) as SlackWebhookRequestBody;
  } catch {
    return NextResponse.json(
      { success: false, errorMessage: 'Invalid JSON body.' },
      { status: 400 }
    );
  }

  const { markdown, webhookUrl } = body;

  if (!markdown || typeof markdown !== 'string' || markdown.trim().length < 10) {
    return NextResponse.json(
      { success: false, errorMessage: 'markdown field is required and must be non-empty.' },
      { status: 400 }
    );
  }

  if (!webhookUrl || typeof webhookUrl !== 'string') {
    return NextResponse.json(
      { success: false, errorMessage: 'webhookUrl field is required.' },
      { status: 400 }
    );
  }

  // ── 2. Verify JWT and load profile ──────────────────────────────────────
  const authHeader = request.headers.get('Authorization');
  const profile = await verifyJwtAndGetProfile(authHeader);

  if (!profile) {
    return NextResponse.json(
      { success: false, errorMessage: 'Unauthorized. Valid session token required.' },
      { status: 401 }
    );
  }

  // ── 3. Tier enforcement ─────────────────────────────────────────────────
  if (profile.tier !== 'PRO') {
    return NextResponse.json(
      {
        success: false,
        errorMessage:
          `Forbidden. Slack sync requires a Pro subscription. ` +
          `Your current tier is '${profile.tier}'. ` +
          `Upgrade at https://pulsescribe.app/#pricing`,
      },
      { status: 403 }
    );
  }

  // ── 4. SSRF guard — validate Slack webhook URL ───────────────────────────
  // Only allow genuine Slack Incoming Webhook and Workflow URLs.
  // This prevents a compromised client from using this endpoint as a proxy
  // to hit arbitrary internal network hosts.
  const isValidSlackUrl =
    webhookUrl.startsWith('https://hooks.slack.com/services/') ||
    webhookUrl.startsWith('https://hooks.slack.com/workflows/');

  if (!isValidSlackUrl) {
    return NextResponse.json(
      {
        success: false,
        errorMessage:
          'Invalid webhookUrl. Must be a Slack Incoming Webhook URL ' +
          '(https://hooks.slack.com/services/... or https://hooks.slack.com/workflows/...).',
      },
      { status: 422 }
    );
  }

  // ── 5. Build Block Kit payload ──────────────────────────────────────────
  const slackPayload = buildSlackPayload(markdown);

  // ── 6. POST to Slack ────────────────────────────────────────────────────
  let slackResponse: Response;
  try {
    slackResponse = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(slackPayload),
    });
  } catch (fetchError) {
    console.error('[slack-webhook] Failed to reach Slack:', fetchError);
    return NextResponse.json(
      {
        success: false,
        errorMessage: 'Failed to reach Slack. Check that your webhook URL is active.',
      },
      { status: 502 }
    );
  }

  if (!slackResponse.ok) {
    const slackError = await slackResponse.text().catch(() => 'Unknown Slack error');
    console.error(
      `[slack-webhook] Slack rejected payload: ${slackResponse.status} — ${slackError}`
    );
    return NextResponse.json(
      {
        success: false,
        errorMessage: `Slack returned an error (${slackResponse.status}): ${slackError}`,
      },
      { status: 502 }
    );
  }

  console.log(
    `[slack-webhook] Summary posted for user=${profile.id} tier=${profile.tier}`
  );

  return NextResponse.json({ success: true }, { status: 200 });
}

/**
 * Return a clear 405 for any non-POST method so clients don't get a confusing
 * 404 when they accidentally use GET.
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST.' },
    {
      status: 405,
      headers: { Allow: 'POST' },
    }
  );
}
