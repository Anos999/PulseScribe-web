import Link from 'next/link';
import { RELEASES_LATEST_URL, RELEASES_REPOSITORY_URL } from '@/lib/githubReleases';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/[0.06] bg-[#0B0F19] py-14">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500">
                <span className="text-[12px] font-black text-white">P</span>
              </div>
              <span className="text-[14px] font-bold text-white">PulseScribe</span>
            </div>
            <p className="mb-4 text-[12px] leading-relaxed text-white/35">
              Real-time AI meeting intelligence. Runs locally. Invisible to IT.
            </p>
            <div className="flex items-center gap-3">
              <a
                href="https://twitter.com/pulsescribe"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Twitter"
                className="text-white/25 transition hover:text-white/70"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href={RELEASES_REPOSITORY_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="text-white/25 transition hover:text-white/70"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Product */}
          <div>
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-widest text-white/30">
              Product
            </h3>
            <ul className="space-y-2.5">
              {[
                { href: '#features', label: 'Features' },
                { href: '#pricing', label: 'Pricing' },
                { href: '#vs-bots', label: 'vs. Meeting Bots' },
                { href: '#security', label: 'Security & Trust' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-[13px] text-white/40 transition hover:text-white/75"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-widest text-white/30">
              Legal
            </h3>
            <ul className="space-y-2.5">
              {[
                { href: '/privacy', label: 'Privacy Policy' },
                { href: '/terms', label: 'Terms of Service' },
                { href: '/security', label: 'Security Disclosure' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-[13px] text-white/40 transition hover:text-white/75"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Download */}
          <div>
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-widest text-white/30">
              Download
            </h3>
            <ul className="space-y-2.5">
              {[
                {
                  href: RELEASES_LATEST_URL,
                  label: 'All Releases',
                },
                {
                  href: RELEASES_REPOSITORY_URL,
                  label: 'Release Repository',
                },
                { href: '/auth', label: 'Sign In / Register' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <a
                    href={href}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="text-[13px] text-white/40 transition hover:text-white/75"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/[0.05] pt-8 sm:flex-row">
          <p className="text-[12px] text-white/20">
            © {year} PulseScribe. All rights reserved.
          </p>
          <p className="text-[12px] text-white/20">
            Built with Next.js · Deployed on Vercel · Zero cost infrastructure
          </p>
        </div>
      </div>
    </footer>
  );
}
