import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#0F172A',
          accent: '#B45309',
          accentHover: '#92400E',
        },
      },
    },
  },
  plugins: [],
};

export default config;
