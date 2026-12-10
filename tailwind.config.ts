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
      /* Chuẩn 5 Window Size Classes cho màn hình lớn của Google Material 3 */
      screens: {
        'm3-medium': '600px',
        'm3-expanded': '840px',
        'm3-large': '1200px',
        'm3-xlarge': '1600px',
      },
      colors: {
        /* Material 3 Expressive Color Roles (đồng bộ qua CSS custom properties) */
        primary: 'var(--color-primary)',
        'primary-deep': 'var(--color-primary-deep)',
        'on-primary': 'var(--color-on-primary)',
        'primary-container': 'var(--color-primary-container)',
        'on-primary-container': 'var(--color-on-primary-container)',

        secondary: 'var(--color-secondary)',
        'on-secondary': 'var(--color-on-secondary)',
        'secondary-container': 'var(--color-secondary-container)',
        'on-secondary-container': 'var(--color-on-secondary-container)',

        tertiary: 'var(--color-tertiary)',
        'on-tertiary': 'var(--color-on-tertiary)',
        'tertiary-container': 'var(--color-tertiary-container)',
        'on-tertiary-container': 'var(--color-on-tertiary-container)',

        accent: 'var(--color-accent)',

        /* 5 cấp độ Surface Container chuẩn Material 3 */
        surface: 'var(--color-surface)',
        'surface-alt': 'var(--color-surface-alt)',
        'surface-container-lowest': 'var(--color-surface-container-lowest)',
        'surface-container-low': 'var(--color-surface-container-low)',
        'surface-container': 'var(--color-surface-container)',
        'surface-container-high': 'var(--color-surface-container-high)',
        'surface-container-highest': 'var(--color-surface-container-highest)',
        'on-surface': 'var(--color-on-surface)',
        'on-surface-variant': 'var(--color-on-surface-variant)',
        muted: 'var(--color-muted)',

        outline: 'var(--color-outline)',
        'outline-variant': 'var(--color-outline-variant)',
        border: 'var(--color-border)',

        hint: 'var(--color-hint)',
        check: 'var(--color-check)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        error: 'var(--color-error)',
        'error-container': 'var(--color-error-container)',
        'on-error-container': 'var(--color-on-error-container)',
      },
      fontFamily: {
        display: ['var(--font-noto-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-be-vietnam-pro)', 'system-ui', 'sans-serif'],
        piece: [
          'var(--font-noto-serif-sc)',
          '"Noto Serif CJK SC"',
          '"Source Han Serif SC"',
          '"Songti SC"',
          '"STKaiti"',
          '"KaiTi"',
          '"DFKai-SB"',
          'serif',
        ],
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '20px',
        '2xl': '24px',
        '3xl': '28px',
        pane: '28px',
      },
      boxShadow: {
        piece: '0 3px 6px rgba(0, 0, 0, 0.32)',
        'piece-lifted': '0 10px 20px rgba(0, 0, 0, 0.45)',
        panel: '0 2px 10px rgba(0, 0, 0, 0.14)',
        'm3-toolbar': '0 8px 28px rgba(0, 0, 0, 0.28), 0 2px 6px rgba(0, 0, 0, 0.16)',
        'm3-fab': '0 6px 18px rgba(217, 107, 75, 0.34), 0 2px 6px rgba(0, 0, 0, 0.2)',
      },
      transitionTimingFunction: {
        'spring-fast': 'var(--motion-spring-spatial-fast)',
        'spring-default': 'var(--motion-spring-spatial-default)',
        'm3-effects': 'var(--motion-effects)',
      },
    },
  },
  plugins: [],
};

export default config;
