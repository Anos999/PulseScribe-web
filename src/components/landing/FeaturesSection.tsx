const FEATURES = [
  {
    icon: '🎙️',
    title: 'Dual-Channel Audio Capture',
    description:
      'Harvests your microphone and the meeting\'s system audio simultaneously using OS-native APIs — the same pathway your speakers use. Zero network trace.',
    gradient: 'from-cyan-400/10 to-cyan-400/5',
    border: 'border-cyan-400/15',
    tag: 'All tiers',
  },
  {
    icon: '⚡',
    title: 'Real-Time Transcription',
    description:
      'Deepgram nova-2 processes every word as it\'s spoken via a secure WebSocket stream. Interim results appear instantly; final segments lock in with high accuracy.',
    gradient: 'from-indigo-500/10 to-indigo-500/5',
    border: 'border-indigo-500/15',
    tag: 'All tiers',
  },
  {
    icon: '🤖',
    title: 'Live Meeting Copilot',
    description:
      '"What did the client say the budget was?" Ask anything. The AI has full context of the live transcript and answers in seconds — while the call is still running.',
    gradient: 'from-violet-500/10 to-violet-500/5',
    border: 'border-violet-500/15',
    tag: 'Plus & Pro',
  },
  {
    icon: '📋',
    title: 'Executive Summary Export',
    description:
      'One click generates a structured Markdown executive summary: key decisions, action items, open questions, and speaker attribution — saved as a .md file.',
    gradient: 'from-indigo-500/10 to-violet-500/5',
    border: 'border-indigo-400/15',
    tag: 'Plus & Pro',
  },
  {
    icon: '🗣️',
    title: 'Advanced Speaker Diarization',
    description:
      'Powered by Deepgram\'s diarization model, each speaker gets a distinct label (Speaker 1, Speaker 2…) — not just "Me" vs "Meeting". Critical for multi-party calls.',
    gradient: 'from-amber-500/10 to-amber-500/5',
    border: 'border-amber-500/15',
    tag: 'Pro only',
  },
  {
    icon: '👁️',
    title: 'Visual Context Snapshots',
    description:
      'Capture your screen mid-call and send it to the AI alongside your question. Analyze shared charts, spreadsheets, slide decks, and diagrams in real time.',
    gradient: 'from-cyan-400/10 to-indigo-500/5',
    border: 'border-cyan-400/15',
    tag: 'Pro only',
  },
  {
    icon: '📡',
    title: '1-Click Slack & Notion Sync',
    description:
      'Post the meeting summary directly to your team\'s Slack channel or Notion workspace with a single click. No copy-paste, no context switching.',
    gradient: 'from-success/10 to-success/5',
    border: 'border-success/15',
    tag: 'Pro only',
  },
  {
    icon: '🔒',
    title: 'Private by Default',
    description:
      'On the Free tier, all audio processing stays on your machine. No recording uploaded to any server. Enterprise-grade encryption for session tokens via OS keychain.',
    gradient: 'from-white/5 to-white/[0.02]',
    border: 'border-white/08',
    tag: 'All tiers',
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="relative py-24">
      {/* Background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute right-0 top-1/4 h-[500px] w-[500px] translate-x-1/3 rounded-full bg-violet-500/[0.06] blur-[120px]" />
        <div className="absolute left-0 bottom-1/4 h-[400px] w-[400px] -translate-x-1/3 rounded-full bg-cyan-400/[0.05] blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-6 lg:px-8">
        {/* Header */}
        <div className="mb-14 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
            Features
          </div>
          <h2 className="mb-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
            Everything you need.
            <br />
            <span className="gradient-text">Nothing you don&apos;t.</span>
          </h2>
          <p className="mx-auto max-w-xl text-[16px] text-white/50">
            A focused set of tools built for professionals who need intelligence during calls —
            not a bloated SaaS dashboard you never open.
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-b ${feature.gradient} ${feature.border} p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-glow-sm`}
            >
              {/* Shine on hover */}
              <div className="pointer-events-none absolute inset-0 bg-card-shine opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

              {/* Tier badge */}
              <div className="mb-3 flex items-center justify-between">
                <span className="text-2xl">{feature.icon}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                    feature.tag === 'Pro only'
                      ? 'bg-amber-500/15 text-amber-300'
                      : feature.tag === 'Plus & Pro'
                      ? 'bg-indigo-500/15 text-indigo-300'
                      : 'bg-white/[0.06] text-white/35'
                  }`}
                >
                  {feature.tag}
                </span>
              </div>

              <h3 className="mb-2 text-[13px] font-semibold leading-tight text-white/90">
                {feature.title}
              </h3>
              <p className="text-[12px] leading-relaxed text-white/45">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
