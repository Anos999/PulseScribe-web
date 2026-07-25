import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,js,jsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
      },
      colors: {
        // ── Background layers ──────────────────────────────────────────
        base: '#0B0F19',        // deepest bg — as specified
        surface: '#0F1628',     // card bg
        elevated: '#141B2E',    // elevated panels
        border: 'rgba(255,255,255,0.07)',

        // ── Accent scale ───────────────────────────────────────────────
        cyan: {
          DEFAULT: '#22D3EE',
          dim: 'rgba(34,211,238,0.15)',
          glow: 'rgba(34,211,238,0.35)',
        },
        indigo: {
          DEFAULT: '#6366F1',
          dim: 'rgba(99,102,241,0.15)',
          glow: 'rgba(99,102,241,0.35)',
        },
        violet: {
          DEFAULT: '#8B5CF6',
          dim: 'rgba(139,92,246,0.15)',
        },

        // ── Semantic ───────────────────────────────────────────────────
        success: '#22C55E',
        warning: '#F59E0B',
        danger: '#EF4444',

        // ── Text ──────────────────────────────────────────────────────
        'text-primary': 'rgba(255,255,255,0.93)',
        'text-secondary': 'rgba(255,255,255,0.55)',
        'text-muted': 'rgba(255,255,255,0.28)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-glow':
          'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,0.25) 0%, transparent 60%)',
        'card-shine':
          'linear-gradient(135deg, rgba(255,255,255,0.04) 0%, transparent 60%)',
        'cyan-indigo':
          'linear-gradient(135deg, #22D3EE 0%, #6366F1 100%)',
        'indigo-violet':
          'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
      },
      boxShadow: {
        'glow-cyan': '0 0 40px rgba(34,211,238,0.18)',
        'glow-indigo': '0 0 40px rgba(99,102,241,0.22)',
        'glow-sm': '0 0 16px rgba(99,102,241,0.20)',
        card: '0 1px 3px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06)',
        'card-hover': '0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.30)',
      },
      animation: {
        'fade-up': 'fadeUp 0.5s ease-out both',
        'fade-in': 'fadeIn 0.3s ease-out both',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        float: 'float 6s ease-in-out infinite',
        'spin-slow': 'spin 8s linear infinite',
        shimmer: 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
