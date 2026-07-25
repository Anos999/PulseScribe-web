import React from 'react';

interface ComparisonRow {
  feature: string;
  bots: { value: string; positive: boolean };
  pulseScribe: { value: string; positive: boolean };
}

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    feature: 'Detection method',
    bots: { value: 'Joins call as a visible participant', positive: false },
    pulseScribe: { value: 'Local audio capture — invisible', positive: true },
  },
  {
    feature: 'Calendar access required',
    bots: { value: 'Yes — OAuth to your calendar', positive: false },
    pulseScribe: { value: 'None — zero calendar permissions', positive: true },
  },
  {
    feature: 'Corporate IT firewall',
    bots: { value: 'Blocked by enterprise firewalls', positive: false },
    pulseScribe: { value: 'Bypasses IT blocks entirely', positive: true },
  },
  {
    feature: 'Appears in participant list',
    bots: { value: 'Yes — "Notetaker Bot" is visible', positive: false },
    pulseScribe: { value: 'Never — runs on your machine only', positive: true },
  },
  {
    feature: 'Audio routed through cloud',
    bots: { value: 'Yes — streamed to vendor servers', positive: false },
    pulseScribe: { value: 'No — processed locally (Free tier)', positive: true },
  },
  {
    feature: 'Works on confidential calls',
    bots: { value: 'No — NDA concerns, often banned', positive: false },
    pulseScribe: { value: 'Yes — private by design', positive: true },
  },
  {
    feature: 'Compatible with any platform',
    bots: { value: 'Platform-specific integrations', positive: false },
    pulseScribe: { value: 'Zoom, Meet, Teams, Webex, any app', positive: true },
  },
];

export function AntiBotSection() {
  return (
    <section id="vs-bots" className="relative py-24">
      {/* Section glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute right-0 top-1/2 h-[500px] w-[500px] -translate-y-1/2 translate-x-1/3 rounded-full bg-cyan-400/[0.06] blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-6 lg:px-8">
        {/* Header */}
        <div className="mb-14 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-400/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-indigo-300">
            The Undetectable Advantage
          </div>
          <h2 className="mb-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
            Meeting bots get you{' '}
            <span className="gradient-text">flagged and blocked.</span>
            <br />
            PulseScribe doesn&apos;t.
          </h2>
          <p className="mx-auto max-w-2xl text-[16px] text-white/50">
            Traditional AI notetakers join your call as a bot participant — visible to every
            attendee and blocked by enterprise IT. PulseScribe harvests audio directly from your
            operating system&apos;s audio pipeline, leaving zero network trace.
          </p>
        </div>

        {/* Comparison table */}
        <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-surface shadow-card">
          {/* Table header */}
          <div className="grid grid-cols-[1fr_180px_180px] gap-px border-b border-white/[0.06] bg-elevated px-6 py-4 text-[12px] font-semibold uppercase tracking-widest">
            <span className="text-white/30">Comparison</span>
            <span className="text-center text-white/30">Meeting Bots</span>
            <span className="text-center text-cyan-300">PulseScribe</span>
          </div>

          {/* Rows */}
          <div className="divide-y divide-white/[0.04]">
            {COMPARISON_ROWS.map((row, idx) => (
              <div
                key={row.feature}
                className={`grid grid-cols-[1fr_180px_180px] gap-px px-6 py-4 transition-colors hover:bg-white/[0.02] ${
                  idx % 2 === 0 ? '' : 'bg-white/[0.01]'
                }`}
              >
                {/* Feature */}
                <span className="self-center text-[13px] font-medium text-white/70">
                  {row.feature}
                </span>

                {/* Bots */}
                <div className="flex flex-col items-center justify-center gap-1 text-center">
                  <StatusBadge positive={row.bots.positive} />
                  <span className="text-[11px] leading-tight text-white/35">
                    {row.bots.value}
                  </span>
                </div>

                {/* PulseScribe */}
                <div className="flex flex-col items-center justify-center gap-1 text-center">
                  <StatusBadge positive={row.pulseScribe.positive} />
                  <span className="text-[11px] leading-tight text-cyan-200/70">
                    {row.pulseScribe.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Technical callout */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: '🔊',
              title: 'OS Audio Pipeline',
              body: 'Taps directly into your system\'s audio output and mic input using platform-native APIs — the same way your speakers and headphones work.',
            },
            {
              icon: '🔒',
              title: 'Zero Network Footprint',
              body: 'Audio never leaves your machine on the Free tier. No PCAP, no DNS leak, no proxy traffic that corporate firewalls can fingerprint.',
            },
            {
              icon: '👻',
              title: 'Invisible to All Participants',
              body: 'There is no bot participant, no calendar entry, no app integration — nothing visible to the host, attendees, or meeting platform logs.',
            },
          ].map(({ icon, title, body }) => (
            <div
              key={title}
              className="rounded-xl border border-white/[0.06] bg-elevated p-5 transition hover:border-cyan-400/20"
            >
              <div className="mb-3 text-2xl">{icon}</div>
              <h3 className="mb-1.5 text-[13px] font-semibold text-white/90">{title}</h3>
              <p className="text-[12px] leading-relaxed text-white/45">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function StatusBadge({ positive }: { positive: boolean }) {
  return positive ? (
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success/15 text-[11px] text-success">
      ✓
    </span>
  ) : (
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-danger/15 text-[11px] text-danger">
      ✕
    </span>
  );
}
