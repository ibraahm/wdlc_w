import type { Config } from 'tailwindcss';

// The console's design tokens. The palette, type scale, radii and shadows
// replace Tailwind's defaults, so a utility outside this set generates no CSS.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#ffffff',
      // Brand
      navy: { DEFAULT: '#0b1f3a', hover: '#17325c', 50: '#eef2f8', 100: '#dbe3ef' },
      gold: { DEFAULT: '#c8960c', light: '#e8b020', ink: '#7a5a07', 50: '#fbf5e3' },
      // Surfaces and lines
      canvas: '#f5f3ee',
      sunken: '#faf9f6',
      line: { DEFAULT: '#e4dfd5', strong: '#8d8779' },
      // Secondary text; primary text is navy
      muted: '#586172',
      // Status: a solid, a text colour that passes AA on its tint, and the tint
      success: { DEFAULT: '#1c7c4a', ink: '#14613a', 50: '#e7f4ec' },
      warning: { DEFAULT: '#c77700', ink: '#8a5300', 50: '#fdf2dc' },
      danger: { DEFAULT: '#b42318', ink: '#a01f15', 50: '#fdecea' },
    },
    fontFamily: {
      sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
    },
    fontSize: {
      xs: ['0.75rem', '1rem'],
      sm: ['0.8125rem', '1.25rem'],
      base: ['0.875rem', '1.375rem'],
      lg: ['1rem', '1.5rem'],
      xl: ['1.25rem', '1.75rem'],
      '2xl': ['1.5rem', '2rem'],
      '3xl': ['2rem', '2.25rem'],
    },
    borderRadius: { none: '0', sm: '4px', DEFAULT: '8px', lg: '12px', full: '9999px' },
    borderColor: ({ theme }) => ({ ...theme('colors'), DEFAULT: '#e4dfd5' }),
    boxShadow: {
      none: 'none',
      sm: '0 1px 2px rgba(11, 31, 58, 0.06)',
      pop: '0 12px 32px rgba(11, 31, 58, 0.18)',
    },
  },
  // Colours are written as plain values; an opacity is asked for with the slash form (bg-navy/50).
  corePlugins: { textOpacity: false, backgroundOpacity: false, borderOpacity: false, divideOpacity: false, placeholderOpacity: false, ringOpacity: false },
  plugins: [],
};

export default config;
