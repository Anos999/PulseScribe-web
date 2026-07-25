'use client';

import { useState } from 'react';
import type { TrustAccordionItem } from '@/types';

const TRUST_ITEMS: TrustAccordionItem[] = [
  {
    id: 'windows-smartscreen',
    platform: 'windows',
    title: 'Windows SmartScreen Warning',
    icon: '🪟',
    steps: [
      'Double-click the downloaded `PulseScribe-x.x.x-portable-win-x64.exe` file.',
      'A blue "Windows protected your PC" dialog appears — this is expected.',
      'Click "More info" (the small text link below the warning message).',
      'A "Run anyway" button appears at the bottom right — click it.',
      'PulseScribe launches. Windows will remember this choice for future launches.',
    ],
    reassurance:
      'SmartScreen warns on any application that does not yet have a large enough install base to build a "reputation score" with Microsoft, regardless of whether the software is safe. PulseScribe is open-source — every line of code is publicly auditable on GitHub. We are in the process of obtaining an EV code-signing certificate which will eliminate this warning entirely in a future release.',
  },
  {
    id: 'macos-gatekeeper',
    platform: 'macos',
    title: 'macOS Gatekeeper Warning',
    icon: '🍎',
    steps: [
      'Open the downloaded `PulseScribe-x.x.x-mac-arm64.dmg` (or x64) file.',
      'Drag PulseScribe to your Applications folder as shown in the installer.',
      'The first time you open PulseScribe, macOS shows: "Cannot be opened because the developer cannot be verified."',
      'Do NOT click "Move to Trash". Instead, click "Cancel" to close this dialog.',
      'Open System Settings → Privacy & Security. Scroll down until you see the PulseScribe blocked message.',
      'Click "Open Anyway" next to the PulseScribe entry.',
      'A final confirmation dialog appears — click "Open". PulseScribe will now launch normally.',
    ],
    reassurance:
      'Apple Gatekeeper displays this warning for applications distributed outside the Mac App Store and signed without a paid Apple Developer ID certificate ($99/year). PulseScribe is fully transparent software with public source code. The macOS permission you grant is local and does not send any data to Apple. Our Apple Developer ID certificate enrollment is in progress and will resolve this in an upcoming release.',
  },
  {
    id: 'enterprise-it',
    platform: 'windows',
    title: 'Enterprise IT & MDM Environments',
    icon: '🏢',
    steps: [
      'Forward your IT team the PulseScribe GitHub repository link for source review.',
      'PulseScribe uses standard OS audio APIs (WASAPI on Windows, CoreAudio on macOS) — the same APIs used by Zoom, Teams, and Slack themselves.',
      'No inbound network listeners, no server ports, no elevated process privileges are required.',
      'For managed device allowlisting: the application ID is `com.pulsescribe.app` and the binary hash for each release is published in the GitHub release notes.',
      'A Group Policy Object (GPO) template for Windows MDM allowlisting is available on our GitHub repository.',
    ],
    reassurance:
      'PulseScribe is designed for security-conscious professionals. It requires the same OS permissions as your video conferencing software — microphone and screen recording — and nothing else. It does not install browser extensions, modify system files, or establish persistent background services beyond a standard application tray process.',
  },
];

export function TrustShield() {
  const [openId, setOpenId] = useState<string | null>(null);

  const toggle = (id: string) => setOpenId((prev) => (prev === id ? null : id));

  return (
    <section id="security" className="relative py-24">
      {/* Background glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-0 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/[0.07] blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-3xl px-6 lg:px-8">
        {/* Header */}
        <div className="mb-10 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-warning/20 bg-warning/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-warning">
            🔒 Developer Trust Shield
          </div>
          <h2 className="mb-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
            Unsigned binary, fully auditable code.
          </h2>
          <p className="mx-auto max-w-xl text-[15px] text-white/50">
            PulseScribe is distributed as an unsigned binary while we complete our code-signing
            certificate enrollment. Your OS will warn you — this is standard for indie software.
            Here is exactly what to do.
          </p>
        </div>

        {/* Accordion */}
        <div className="space-y-3">
          {TRUST_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`overflow-hidden rounded-xl border transition-all duration-200 ${
                  isOpen
                    ? 'border-indigo-400/30 bg-indigo-500/[0.06] shadow-glow-sm'
                    : 'border-white/[0.07] bg-elevated hover:border-white/[0.12]'
                }`}
              >
                {/* Accordion trigger */}
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  aria-expanded={isOpen}
                  aria-controls={`accordion-content-${item.id}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{item.icon}</span>
                    <span className="text-[14px] font-semibold text-white/85">
                      {item.title}
                    </span>
                  </div>
                  <ChevronIcon open={isOpen} />
                </button>

                {/* Accordion content */}
                <div
                  id={`accordion-content-${item.id}`}
                  role="region"
                  className={`transition-all duration-300 ease-in-out ${
                    isOpen ? 'max-h-[800px] opacity-100' : 'max-h-0 overflow-hidden opacity-0'
                  }`}
                >
                  <div className="border-t border-white/[0.06] px-5 pb-5 pt-4">
                    {/* Steps */}
                    <ol className="mb-5 space-y-2.5">
                      {item.steps.map((step, idx) => (
                        <li key={idx} className="flex gap-3">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-[10px] font-bold text-indigo-300">
                            {idx + 1}
                          </span>
                          <span className="text-[13px] leading-relaxed text-white/65">
                            {step.includes('`') ? (
                              <FormattedStep text={step} />
                            ) : (
                              step
                            )}
                          </span>
                        </li>
                      ))}
                    </ol>

                    {/* Reassurance block */}
                    <div className="rounded-lg border border-success/15 bg-success/[0.05] px-4 py-3.5">
                      <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-success">
                        <span>✓</span> Why this is safe
                      </div>
                      <p className="text-[12px] leading-relaxed text-white/50">
                        {item.reassurance}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Source code callout */}
        <div className="mt-8 flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-elevated px-5 py-4">
          <div>
            <p className="mb-0.5 text-[13px] font-semibold text-white/85">
              100% open-source. Audit every line.
            </p>
            <p className="text-[12px] text-white/40">
              PulseScribe is MIT-licensed. Every commit is public and reproducible builds are published.
            </p>
          </div>
          <a
            href="https://github.com/pulsescribe/pulsescribe"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.05] px-4 py-2 text-[12px] font-semibold text-white/70 transition hover:bg-white/[0.09] hover:text-white"
          >
            <GitHubIcon />
            View Source
          </a>
        </div>
      </div>
    </section>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 text-white/40 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

/** Renders inline code backtick spans inside step text */
function FormattedStep({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('`') && part.endsWith('`') ? (
          <code
            key={i}
            className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[11px] text-cyan-200"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}
