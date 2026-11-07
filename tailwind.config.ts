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
        base: '#F7F4EC',
        surface: '#FFFDF7',
        elevated: '#F1EEE5',
        border: '#26231E',

        // ── Accent scale ───────────────────────────────────────────────
        cyan: {
          DEFAULT: '#087E8B',
          200: '#126570',
          300: '#126570',
          400: '#087E8B',
          500: '#006773',
          600: '#00515B',
          dim: 'rgba(8,126,139,0.12)',
          glow: 'rgba(8,126,139,0.2)',
        },
        indigo: {
          DEFAULT: '#4438CA',
          300: '#5145C5',
          400: '#4438CA',
          500: '#3B30B1',
          600: '#30269E',
          dim: 'rgba(68,56,202,0.12)',
          glow: 'rgba(68,56,202,0.2)',
        },
        violet: {
          DEFAULT: '#6941C6',
          dim: 'rgba(105,65,198,0.12)',
        },

        // ── Semantic ───────────────────────────────────────────────────
        success: '#187345',
        warning: '#9A5B00',
        danger: '#C62828',

        // ── Text ──────────────────────────────────────────────────────
        'text-primary': '#211F1A',
        'text-secondary': '#514C43',
        'text-muted': '#777267',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-glow':
          'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(68,56,202,0.12) 0%, transparent 60%)',
        'card-shine':
          'linear-gradient(135deg, rgba(255,255,255,0.35) 0%, transparent 60%)',
        'cyan-indigo':
          'linear-gradient(135deg, #087E8B 0%, #4438CA 100%)',
        'indigo-violet':
          'linear-gradient(135deg, #4438CA 0%, #6941C6 100%)',
      },
      boxShadow: {
        'glow-cyan': '4px 4px 0 #26231E',
        'glow-indigo': '4px 4px 0 #26231E',
        'glow-sm': '3px 3px 0 #26231E',
        card: '4px 4px 0 #26231E',
        'card-hover': '6px 6px 0 #26231E',
      },
      borderWidth: {
        DEFAULT: '2px',
      },
      borderRadius: {
        sm: '2px',
        DEFAULT: '3px',
        md: '4px',
        lg: '5px',
        xl: '6px',
        '2xl': '7px',
        '3xl': '8px',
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
