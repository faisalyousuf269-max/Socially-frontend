import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: 'rgb(var(--canvas) / <alpha-value>)',
          deep: 'rgb(var(--canvas-deep) / <alpha-value>)',
        },
        surface: 'rgb(var(--surface) / <alpha-value>)',
        elevated: {
          DEFAULT: 'rgb(var(--elevated) / <alpha-value>)',
          2: 'rgb(var(--elevated-2) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          soft: 'rgb(var(--ink-soft) / <alpha-value>)',
        },
        muted: 'rgb(var(--muted) / <alpha-value>)',
        faint: 'rgb(var(--faint) / <alpha-value>)',
        line: {
          DEFAULT: 'rgb(var(--line) / <alpha-value>)',
          strong: 'rgb(var(--line-strong) / <alpha-value>)',
        },
        brand: {
          DEFAULT: 'rgb(var(--brand) / <alpha-value>)',
          bright: 'rgb(var(--brand-bright) / <alpha-value>)',
          soft: 'rgb(var(--brand-soft) / <alpha-value>)',
          deep: 'rgb(var(--brand-deep) / <alpha-value>)',
          wash: 'rgb(var(--brand-wash) / <alpha-value>)',
        },
        onBrand: 'rgb(var(--on-brand) / <alpha-value>)',
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          soft: 'rgb(var(--accent-soft) / <alpha-value>)',
          deep: 'rgb(var(--accent-deep) / <alpha-value>)',
        },
        success: 'rgb(var(--success) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
        warning: 'rgb(var(--warning) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Instrument Serif', 'Fraunces', 'Georgia', 'serif'],
      },
      fontSize: {
        '2xs': ['10px', { lineHeight: '14px', letterSpacing: '0.02em' }],
      },
      letterSpacing: {
        tightest: '-0.045em',
      },
      boxShadow: {
        card: '0 1px 2px rgb(var(--shadow-key) / 0.05), 0 18px 40px -30px rgb(var(--shadow-key) / 0.32)',
        soft: '0 1px 2px rgb(var(--shadow-key) / 0.04), 0 10px 30px -24px rgb(var(--shadow-key) / 0.28)',
        lift: '0 40px 90px -46px rgb(var(--shadow-key) / 0.5), 0 2px 6px rgb(var(--shadow-key) / 0.06)',
        nav: '0 1px 2px rgb(var(--shadow-key) / 0.06), 0 26px 60px -42px rgb(var(--shadow-key) / 0.42)',
        glow: '0 1px 0 rgb(255 255 255 / 0.32) inset, 0 14px 30px -16px rgb(var(--brand) / 0.55)',
        aura: '0 0 0 1px rgb(var(--brand) / 0.16), 0 24px 62px -28px rgb(var(--accent) / 0.22)',
        press: '0 1px 2px rgb(var(--shadow-key) / 0.12) inset',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-7px)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(7px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
        'sheen-sweep': {
          '0%': { transform: 'translateX(-120%) skewX(-18deg)' },
          '100%': { transform: 'translateX(220%) skewX(-18deg)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.9s infinite',
        float: 'float 8s ease-in-out infinite',
        'fade-up': 'fade-up .38s cubic-bezier(.22,.8,.3,1) both',
        'pulse-soft': 'pulse-soft 2.6s ease-in-out infinite',
        'sheen-sweep': 'sheen-sweep .9s ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
