import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: [
          '"Archivo"',
          '"Space Grotesk"',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        editorial: '-0.03em',
      },
      lineHeight: {
        'editorial-tight': '0.96',
        editorial: '1.02',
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
