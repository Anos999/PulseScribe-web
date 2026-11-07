'use client';

import type { PricingTier, PricingFeature } from '@/types';

const PLUS_LINK = process.env.NEXT_PUBLIC_STRIPE_PLUS_LINK ?? '/auth';
const PRO_LINK = process.env.NEXT_PUBLIC_STRIPE_PRO_LINK ?? '/auth';

const TIERS: PricingTier[] = [
  {
    id: 'FREE',
    name: 'Free',
    price: 0,
    priceSuffix: 'forever',
    tagline: 'Bring Your Own Key (BYOK). Best for tinkerers.',
    ctaLabel: 'Download Free',
    ctaHref: '#download',
    highlighted: false,
    features: [
      { text: 'Real-time transcription', included: true },
      { text: 'Basic speaker labels (Me / Meeting)', included: true },
      { text: 'Copy raw transcript', included: true },
      { text: 'Local API keys (Gemini Flash / NIM)', included: true },
      { text: 'Client-side rate-limit throttle', included: true },
      { text: 'Hosted AI (no setup)', included: false },
      { text: 'Premium Executive Summaries', included: false },
      { text: 'Advanced speaker diarization', included: false },
      { text: 'Screen context snapshots', included: false },
      { text: 'Slack / Notion team sync', included: false },
    ],
  },
  {
    id: 'PLUS',
    name: 'Plus',
    price: 10,
    priceSuffix: 'per month',
    tagline: 'The Solo Professional.',
    ctaLabel: 'Start Plus',
    ctaHref: PLUS_LINK,
    highlighted: false,
    features: [
      { text: 'Everything in Free', included: true },
      { text: 'Hosted AI — zero API key setup', included: true, highlight: true },
      { text: 'Premium Executive Summaries (.md export)', included: true, highlight: true },
      { text: 'Unlimited AI Copilot messages', included: true },
      { text: 'Priority transcription queue', included: true },
      { text: 'Advanced speaker diarization', included: false },
      { text: 'Screen context snapshots', included: false },
      { text: 'Slack / Notion team sync', included: false },
    ],
  },
  {
    id: 'PRO',
    name: 'Pro',
    price: 25,
    priceSuffix: 'per month',
    tagline: 'For Corporate Leaders.',
    badge: 'Best Value',
    ctaLabel: 'Start Pro',
    ctaHref: PRO_LINK,
    highlighted: true,
    features: [
      { text: 'Everything in Plus', included: true },
      { text: 'Advanced speaker diarization (Speaker 1, 2…)', included: true, highlight: true },
      { text: '1-click Slack workspace sync', included: true, highlight: true },
      { text: '1-click Notion team sync', included: true, highlight: true },
      { text: 'On-demand visual context snaps', included: true, highlight: true },
      { text: 'AI analyzes charts & screen shares', included: true, highlight: true },
      { text: 'Priority support & early access', included: true },
    ],
  },
];

export function PricingSection() {
  return (
    <section id="pricing" className="relative py-24">
      {/* Glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[600px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/[0.08] blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-6 lg:px-8">
        {/* Header */}
        <div className="mb-14 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-400/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-indigo-300">
            Pricing
          </div>
          <h2 className="mb-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
            Simple, transparent pricing.
            <br />
            <span className="gradient-text">Start free, scale as you grow.</span>
          </h2>
          <p className="mx-auto max-w-xl text-[16px] text-white/50">
            Every plan includes local transcription. Upgrade to unlock hosted AI, summaries,
            and enterprise-grade team features.
          </p>
        </div>

        {/* Cards */}
        <div className="grid gap-5 lg:grid-cols-3">
          {TIERS.map((tier) => (
            <PricingCard key={tier.id} tier={tier} />
          ))}
        </div>

        {/* Footer note */}
        <p className="mt-8 text-center text-[12px] text-white/25">
          All plans include a 14-day refund window. No questions asked.
          Billed monthly. Cancel anytime.
        </p>
      </div>
    </section>
  );
}

function PricingCard({ tier }: { tier: PricingTier }) {
  const isHighlighted = tier.highlighted;

  return (
    <div
      className={`relative flex flex-col rounded-2xl p-6 transition-all duration-300 ${
        isHighlighted
          ? 'glow-border bg-gradient-to-b from-indigo-500/[0.12] to-surface shadow-glow-indigo ring-1 ring-indigo-400/30 scale-[1.02]'
          : 'border border-white/[0.07] bg-surface shadow-card hover:shadow-card-hover hover:border-white/[0.12]'
      }`}
    >
      {/* Best value badge */}
      {tier.badge && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-3 py-1 text-[11px] font-bold text-white shadow-glow-indigo">
            ✦ {tier.badge}
          </span>
        </div>
      )}

      {/* Tier name */}
      <div className="mb-4 flex items-center justify-between">
        <span
          className={`text-[12px] font-bold uppercase tracking-widest ${
            isHighlighted ? 'text-indigo-300' : 'text-white/40'
          }`}
        >
          {tier.name}
        </span>
        {tier.id === 'PRO' && (
          <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
            PRO
          </span>
        )}
      </div>

      {/* Price */}
      <div className="mb-2 flex items-end gap-1">
        <span
          className={`text-5xl font-black tracking-tight ${
            isHighlighted ? 'text-white' : 'text-white/90'
          }`}
        >
          ${tier.price}
        </span>
        {tier.price > 0 && (
          <span className="mb-2 text-[13px] text-white/35">/{tier.priceSuffix}</span>
        )}
        {tier.price === 0 && (
          <span className="mb-2 text-[13px] text-white/35">{tier.priceSuffix}</span>
        )}
      </div>

      {/* Tagline */}
      <p className="mb-6 text-[13px] text-white/45">{tier.tagline}</p>

      {/* CTA */}
      <a
        href={tier.ctaHref}
        onClick={(event) => {
          if (tier.price === 0) return;

          const clientReferenceId = new URLSearchParams(window.location.search).get(
            'client_reference_id'
          );
          if (!clientReferenceId) return;

          event.preventDefault();
          const checkoutUrl = new URL(tier.ctaHref, window.location.origin);
          checkoutUrl.searchParams.set('client_reference_id', clientReferenceId);
          window.location.assign(checkoutUrl.toString());
        }}
        className={`mb-7 block w-full rounded-xl py-3 text-center text-[14px] font-semibold transition-all duration-200 ${
          isHighlighted
            ? 'bg-gradient-to-r from-cyan-400 to-indigo-500 text-white shadow-glow-indigo hover:opacity-90 hover:shadow-glow-cyan'
            : 'border border-white/[0.1] bg-white/[0.05] text-white/80 hover:bg-white/[0.09] hover:text-white'
        }`}
      >
        {tier.ctaLabel}
      </a>

      {/* Divider */}
      <div className="mb-5 h-px bg-white/[0.06]" />

      {/* Feature list */}
      <ul className="flex-1 space-y-3">
        {tier.features.map((feature) => (
          <FeatureRow key={feature.text} feature={feature} highlighted={isHighlighted} />
        ))}
      </ul>
    </div>
  );
}

function FeatureRow({
  feature,
  highlighted,
}: {
  feature: PricingFeature;
  highlighted: boolean;
}) {
  return (
    <li className="flex items-start gap-2.5">
      <span
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
          feature.included
            ? highlighted && feature.highlight
              ? 'bg-cyan-400/15 text-cyan-300'
              : 'bg-success/15 text-success'
            : 'bg-white/[0.05] text-white/20'
        }`}
      >
        {feature.included ? '✓' : '✕'}
      </span>
      <span
        className={`text-[13px] leading-tight ${
          feature.included
            ? feature.highlight && highlighted
              ? 'font-medium text-white/90'
              : 'text-white/65'
            : 'text-white/22 line-through'
        }`}
      >
        {feature.text}
      </span>
    </li>
  );
}
