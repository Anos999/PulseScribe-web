import { Navbar } from '@/components/landing/Navbar';
import { HeroSection } from '@/components/landing/HeroSection';
import { FeaturesSection } from '@/components/landing/FeaturesSection';
import { AntiBotSection } from '@/components/landing/AntiBotSection';
import { PricingSection } from '@/components/landing/PricingSection';
import { TrustShield } from '@/components/landing/TrustShield';
import { Footer } from '@/components/landing/Footer';

/**
 * PulseScribe Landing Page
 *
 * Server Component — all data that could be fetched at build time is.
 * Client components (Navbar, HeroSection, TrustShield) are 'use client'
 * because they need browser APIs (scroll, navigator.userAgent, useState).
 * Everything else renders on the server for zero-JS hydration cost.
 */
export default function HomePage() {
  return (
    <main className="relative min-h-screen">
      <Navbar />

      {/* Hero — dynamic OS download button */}
      <HeroSection />

      {/* Feature grid */}
      <FeaturesSection />

      {/* Anti-bot comparison table */}
      <AntiBotSection />

      {/* 3-tier pricing matrix */}
      <PricingSection />

      {/* Unsigned binary trust shield accordion */}
      <TrustShield />

      <Footer />
    </main>
  );
}
