# PulseScribe Web

The PulseScribe web application provides the sign-in handoff, subscription API,
Razorpay webhook, product pages, and desktop-download links for PulseScribe.
It is a Next.js application backed by Supabase.

## Status

This project is intended for **Vercel Preview testing only**. Keep test
credentials in Vercel's Preview environment and do not configure live payment
credentials or a Production deployment.

## Requirements

- Node.js 20 or later
- npm
- A Supabase test project

## Local development

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Create `.env.local` with the following variables. Replace placeholders with
values from your **test** services; never commit this file.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-test-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-public-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key

# Razorpay Test Mode only
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your-test-key-secret
RAZORPAY_WEBHOOK_SECRET=your-test-webhook-secret
RAZORPAY_PLAN_ID_PLUS_MONTHLY=plan_your_test_plus
RAZORPAY_PLAN_ID_PRO_MONTHLY=plan_your_test_pro

# Optional; these defaults point to the public desktop releases repository.
NEXT_PUBLIC_GITHUB_OWNER=Anos999
NEXT_PUBLIC_GITHUB_REPO=PulseScribe-releases
```

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are browser
configuration. `SUPABASE_SERVICE_ROLE_KEY`, Razorpay secrets, and webhook
secrets are server-only. Never add `NEXT_PUBLIC_` to a secret or expose it in
client code.

## Supabase setup

The desktop repository contains the shared database migrations:
[PulseScribe-desktop migrations](https://github.com/Anos999/PulseScribe-desktop/tree/main/supabase/migrations).
Link the Supabase CLI to a **test** project, review the migrations, then apply
them with `npx supabase db push`. Migration
`010_desktop_auth_handoffs.sql` is required for secure desktop sign-in.

Add the web Preview URL ending in `/auth` to Supabase Auth's allowed redirect
URLs. For local sign-in, also allow `http://localhost:3000/auth`. Configure
Google OAuth and email magic links in the same test project.

## Razorpay testing

Use Razorpay Test Mode credentials and INR test plan IDs only. The webhook
endpoint is `/api/razorpay/webhook`; configure its public HTTPS Preview URL and
select the handled subscription events:

- `subscription.authenticated`
- `subscription.activated`
- `subscription.charged`
- `subscription.completed`
- `subscription.updated`
- `subscription.pending`
- `subscription.halted`
- `subscription.cancelled`
- `subscription.paused`
- `subscription.resumed`

Choose a webhook secret in Razorpay Test Mode and use that same value for
`RAZORPAY_WEBHOOK_SECRET`. Do not reuse the Razorpay API key secret.

## Validation

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

Configure the same public Supabase values and server-only test secrets in
Vercel's **Preview** environment. Keep Production variables unset and verify
the Vercel project remains configured for Preview-only deployments.
