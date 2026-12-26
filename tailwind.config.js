/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cellio: {
          blue: '#1458DD',
          amber: '#FFB800',
          deep: '#103FA3',
          navy: '#15243B',
          mid: '#5487ED',
          soft: '#DCE8FF',
          light: '#EFF5FF',
          amberSoft: '#FFF3D1',
          bg: '#F8FAFD',
          surface: '#FFFFFF',
          text: '#172033',
          muted: '#64748B',
          border: '#E2E8F0',
          success: '#16865B',
          warning: '#B7791F',
          error: '#C93636',
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Manrope"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Gujarati"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(21, 36, 59, 0.04), 0 1px 3px rgba(21, 36, 59, 0.06)',
        elevated: '0 8px 24px -6px rgba(21, 36, 59, 0.12), 0 2px 6px rgba(21, 36, 59, 0.05)',
      },
    },
  },
  plugins: [],
};
