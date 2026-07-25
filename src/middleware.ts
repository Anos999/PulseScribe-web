import { NextRequest, NextResponse } from 'next/server';

/**
 * Next.js Edge Middleware
 *
 * Runs at the CDN edge before any Route Handler or page is evaluated.
 * Responsibilities:
 *  1. Block obviously malicious/automated requests to API routes
 *  2. Add security headers that can't be set per-route (e.g. HSTS)
 *  3. Enforce HTTPS in production
 *  4. Reject Stripe webhook requests missing the signature header early
 *     (before the route handler spends time parsing the body)
 */
export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next();

  // ── HSTS in production ───────────────────────────────────────────────────
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload'
    );
  }

  // ── API route guards ─────────────────────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    // Reject requests with no User-Agent (likely automated scanners)
    // Exception: Stripe webhooks use a Stripe-specific UA
    const ua = request.headers.get('user-agent') ?? '';
    const isStripeWebhook = pathname.startsWith('/api/stripe/');
    const isStripeAgent = ua.toLowerCase().includes('stripe');

    if (!ua && !isStripeWebhook) {
      return new NextResponse(JSON.stringify({ error: 'Forbidden.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Stripe webhook: reject early if missing the signature header
    if (isStripeWebhook && request.method === 'POST') {
      const hasStripeSignature = request.headers.has('stripe-signature');
      if (!hasStripeSignature && !isStripeAgent) {
        return new NextResponse(
          JSON.stringify({ error: 'Missing Stripe-Signature header.' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // Slack webhook: require Authorization header (JWT)
    if (pathname.startsWith('/api/webhook/slack') && request.method === 'POST') {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return new NextResponse(
          JSON.stringify({ error: 'Missing Authorization header.' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
  }

  return response;
}

export const config = {
  // Run on all routes except Next.js internals and static files
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
