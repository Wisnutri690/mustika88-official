import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Barlow Condensed"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        brand: {
          primary: '#0F172A',
          accent: '#B45309',
          accentHover: '#92400E',
        },
        showroom: {
          navy: '#1E3A8A',
          navyBright: '#1D4ED8',
          orange: '#EA580C',
          orangeHover: '#C2410C',
          wa: '#15803D',
          waHover: '#166534',
        },
      },
    },
  },
  plugins: [],
};

export default config;
