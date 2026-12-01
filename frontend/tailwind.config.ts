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
        swiss: {
          white: '#FFFFFF',
          black: '#0A0A0A',
          blackElevated: '#141414',
          blackBorder: '#262626',
          subtle: '#F8F9FA',
          panel: '#F3F4F6',
          line: '#E5E7EB',
          lineStrong: '#D4D4D8',
          muted: '#52525B',
          navy: '#1E3A8A',
          navyHover: '#172E6E',
          orange: '#EA580C',
          orangeHover: '#C2410C',
        },
        catalog: {
          canvas: '#09090B',
          header: '#0D0E12',
          surface: '#111215',
          elevated: '#18191E',
          hover: '#202228',
          border: '#27272A',
          borderStrong: '#3F3F46',
          ink: '#FAFAFA',
          secondary: '#D4D4D8',
          muted: '#A1A1AA',
          subtle: '#71717A',
          accent: '#8B1E24',
          accentHover: '#A3242B',
          accentMuted: '#3B1216',
          accentText: '#FECACA',
          accentBorder: '#7F1D1D',
        },
      },
    },
  },
  plugins: [],
};

export default config;
