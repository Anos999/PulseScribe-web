import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://pulsescribe.app'),
  title: {
    default: 'PulseScribe — Undetectable AI Meeting Assistant',
    template: '%s | PulseScribe',
  },
  description:
    'PulseScribe transcribes your meetings in real time using local audio capture — no bots, no calendar access, no corporate IT alerts. Ask your AI copilot anything while the call is live.',
  keywords: [
    'AI meeting assistant',
    'meeting transcription',
    'real-time transcription',
    'undetectable meeting bot',
    'AI copilot',
    'Zoom transcription',
    'Google Meet transcription',
    'Teams transcription',
  ],
  authors: [{ name: 'PulseScribe', url: 'https://pulsescribe.app' }],
  creator: 'PulseScribe',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://pulsescribe.app',
    siteName: 'PulseScribe',
    title: 'PulseScribe — Undetectable AI Meeting Assistant',
    description:
      'Real-time transcription & AI copilot that runs locally. No bots. No IT flags. Works with any meeting platform.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'PulseScribe — AI Meeting Assistant',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PulseScribe — Undetectable AI Meeting Assistant',
    description:
      'Real-time transcription & AI copilot that runs locally. No bots. No IT flags.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#0B0F19',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="noise-overlay bg-[#0B0F19] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
