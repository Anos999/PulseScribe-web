'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useOSDetection } from '@/components/landing/useOSDetection';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { downloadUrl, downloadLabel } = useOSDetection();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const navLinks = [
    { href: '#features', label: 'Features' },
    { href: '#pricing', label: 'Pricing' },
    { href: '#vs-bots', label: 'vs. Bots' },
    { href: '#security', label: 'Security' },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/[0.06] bg-[#0B0F19]/90 backdrop-blur-xl'
          : 'bg-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 shadow-glow-indigo transition-shadow group-hover:shadow-glow-cyan">
            <span className="text-[13px] font-black text-white">P</span>
          </div>
          <span className="text-[15px] font-bold tracking-tight text-white">
            Pulse<span className="gradient-text">Scribe</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <ul className="hidden items-center gap-6 md:flex">
          {navLinks.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className="text-[13px] font-medium text-white/50 transition hover:text-white/90"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop CTA */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/auth"
            className="text-[13px] font-medium text-white/55 transition hover:text-white/90"
          >
            Sign in
          </Link>
          <a
            href={downloadUrl}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-400 to-indigo-500 px-4 py-2 text-[13px] font-semibold text-white shadow-glow-indigo transition hover:opacity-90 hover:shadow-glow-cyan"
          >
            <DownloadIcon />
            {downloadLabel}
          </a>
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          <span className="relative flex h-4 w-5 flex-col justify-between">
            <span className={`block h-px w-full bg-white/70 transition-all ${mobileOpen ? 'translate-y-[7px] rotate-45' : ''}`} />
            <span className={`block h-px bg-white/70 transition-all ${mobileOpen ? 'opacity-0' : 'w-3/4'}`} />
            <span className={`block h-px w-full bg-white/70 transition-all ${mobileOpen ? '-translate-y-[9px] -rotate-45' : ''}`} />
          </span>
        </button>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-white/[0.06] bg-[#0B0F19]/95 px-6 py-4 backdrop-blur-xl md:hidden">
          <ul className="mb-4 space-y-3">
            {navLinks.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="block text-[14px] font-medium text-white/60 transition hover:text-white"
                  onClick={() => setMobileOpen(false)}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2">
            <Link
              href="/auth"
              className="rounded-lg border border-white/[0.08] py-2.5 text-center text-[13px] font-medium text-white/60"
            >
              Sign in
            </Link>
            <a
              href={downloadUrl}
              className="rounded-lg bg-gradient-to-r from-cyan-400 to-indigo-500 py-2.5 text-center text-[13px] font-semibold text-white"
            >
              {downloadLabel}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

function DownloadIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2v8M5 7l3 3 3-3" />
      <path d="M3 12h10" />
    </svg>
  );
}
