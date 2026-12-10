import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/styles/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        'primary-deep': 'var(--color-primary-deep)',
        'on-primary': 'var(--color-on-primary)',
        secondary: 'var(--color-secondary)',
        'on-secondary': 'var(--color-on-secondary)',
        accent: 'var(--color-accent)',
        surface: 'var(--color-surface)',
        'surface-alt': 'var(--color-surface-alt)',
        'on-surface': 'var(--color-on-surface)',
        muted: 'var(--color-muted)',
        border: 'var(--color-border)',
        hint: 'var(--color-hint)',
        check: 'var(--color-check)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        error: 'var(--color-error)',
      },
      fontFamily: {
        display: ['var(--font-noto-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-be-vietnam-pro)', 'system-ui', 'sans-serif'],
        piece: ['var(--font-noto-serif-sc)', '"KaiTi"', '"STKaiti"', 'serif'],
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '16px',
      },
      boxShadow: {
        piece: '0 3px 6px rgba(0, 0, 0, 0.32)',
        'piece-lifted': '0 10px 20px rgba(0, 0, 0, 0.45)',
        panel: '0 2px 8px rgba(0, 0, 0, 0.16)',
      },
    },
  },
  plugins: [],
};

export default config;
