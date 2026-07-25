'use client';

import { useOSDetection } from './useOSDetection';

const PLATFORM_LOGOS = [
  { name: 'Google Meet', initials: 'GM', color: '#34A853' },
  { name: 'Zoom', initials: 'ZM', color: '#2D8CFF' },
  { name: 'Teams', initials: 'MS', color: '#6264A7' },
  { name: 'Webex', initials: 'WX', color: '#00B4D8' },
];

export function HeroSection() {
  const { downloadUrl, downloadLabel, buttonIcon, isDetected } = useOSDetection();

  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 pb-20 pt-32">
      {/* ── Radial glow background ──────────────────────────────────────── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        {/* Primary indigo glow */}
        <div className="absolute left-1/2 top-[-10%] h-[700px] w-[700px] -translate-x-1/2 rounded-full bg-indigo-500/[0.12] blur-[120px]" />
        {/* Cyan accent glow */}
        <div className="absolute left-1/3 top-[20%] h-[400px] w-[400px] -translate-x-1/2 rounded-full bg-cyan-400/[0.07] blur-[100px]" />
        {/* Dot grid */}
        <div className="dot-grid absolute inset-0 opacity-40" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl text-center">
        {/* ── Anti-bot badge ────────────────────────────────────────────── */}
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.06] px-4 py-1.5 text-[12px] font-medium text-cyan-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
          </span>
          No bots. No calendar access. No IT alerts.
        </div>

        {/* ── Headline ──────────────────────────────────────────────────── */}
        <h1 className="mb-6 text-5xl font-black leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
          Your meetings,{' '}
          <br className="hidden sm:block" />
          <span className="gradient-text">transcribed & analyzed</span>
          <br className="hidden sm:block" />
          in real time.
        </h1>

        {/* ── Sub-headline ──────────────────────────────────────────────── */}
        <p className="mx-auto mb-10 max-w-2xl text-[17px] leading-relaxed text-white/55">
          PulseScribe is a slim desktop side-panel that captures your mic and system audio
          locally — no meeting bots, no calendar permissions, invisible to corporate IT.
          Ask your AI copilot anything while the call is happening.
        </p>

        {/* ── CTA buttons ───────────────────────────────────────────────── */}
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <a
            href={downloadUrl}
            className="glow-border group relative inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-7 py-3.5 text-[15px] font-semibold text-white shadow-glow-indigo transition-all duration-200 hover:opacity-90 hover:shadow-glow-cyan"
          >
            {buttonIcon === 'windows' && <WindowsIcon />}
            {buttonIcon === 'apple' && <AppleIcon />}
            {buttonIcon === 'download' && <DownloadIcon />}
            {isDetected ? downloadLabel : (
              <span className="flex items-center gap-2">
                <span className="h-3.5 w-28 animate-pulse rounded bg-white/20" />
              </span>
            )}
          </a>
          <a
            href="#pricing"
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-7 py-3.5 text-[15px] font-medium text-white/70 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
          >
            View pricing
            <ArrowIcon />
          </a>
        </div>

        {/* ── Platform compatibility ────────────────────────────────────── */}
        <div className="mt-14 flex flex-col items-center gap-4">
          <p className="text-[12px] font-medium uppercase tracking-widest text-white/25">
            Works with every meeting platform
          </p>
          <div className="flex items-center gap-5">
            {PLATFORM_LOGOS.map(({ name, initials, color }) => (
              <div
                key={name}
                title={name}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-[11px] font-bold transition hover:border-white/15"
                style={{ color }}
              >
                {initials}
              </div>
            ))}
          </div>
        </div>

        {/* ── Social proof strip ────────────────────────────────────────── */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-[12px] text-white/30">
          <span className="flex items-center gap-1.5">
            <span className="text-success">✓</span> Local audio processing
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-success">✓</span> No cloud recording
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-success">✓</span> Undetectable by IT
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-success">✓</span> Works on any call
          </span>
        </div>
      </div>
    </section>
  );
}

function WindowsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.9-1.801" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2v8M5 7l3 3 3-3M3 12h10" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}
