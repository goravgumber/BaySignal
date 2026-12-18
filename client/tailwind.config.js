/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        stone: {
          base: 'var(--bs-bg)',
          surface: 'var(--bs-surface)',
          muted: 'var(--bs-surface-muted)',
          border: 'var(--bs-border)',
          dark: 'var(--bs-dark-surface)'
        },
        ink: {
          DEFAULT: 'var(--bs-ink)',
          muted: 'var(--bs-ink-muted)',
          onDark: 'var(--bs-on-dark)'
        },
        signal: {
          accent: 'var(--bs-accent)',
          green: 'var(--bs-green)',
          amber: 'var(--bs-amber)',
          red: 'var(--bs-red)'
        }
      },
      fontFamily: {
        sans: ['var(--bs-font-sans)'],
        mono: ['var(--bs-font-mono)']
      }
    }
  },
  plugins: []
}
