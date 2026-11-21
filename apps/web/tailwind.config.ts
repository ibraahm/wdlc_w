import type { Config } from 'tailwindcss';

// Colours are the tokens in globals.css; components there carry the look, so
// utilities here are for layout and the occasional one-off.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: 'var(--navy)',
        gold: 'var(--gold)',
        cream: 'var(--cream)',
        ink: 'var(--ink)',
        'ink-2': 'var(--ink-2)',
        muted: 'var(--muted)',
        line: 'var(--line)',
      },
      fontFamily: {
        display: ['var(--font-brand-serif)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;
