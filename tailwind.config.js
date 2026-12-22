/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: '#FFF8F5',
        sidebar: '#7C2D2D',
        surface: '#FFFFFF',
        elevated: '#FFF3EE',
        border: '#F3D9D1',
        brand: {
          red: '#E35252',
          coral: '#F05F4B',
          vibrant: '#FA7950',
          orange: '#FFA142',
        },
        warm: {
          bg: '#FFF8F5',
          text: '#292524',
          muted: '#78716C',
          border: '#F3D9D1',
        },
        accent: {
          DEFAULT: '#E35252',
          hover: '#CF4040',
          soft: 'rgba(227, 82, 82, 0.10)',
        },
        violet: {
          50: '#FFF8F5',
          100: '#FEEBE6',
          200: '#FAD3C8',
          300: '#FFA142',
          400: '#FA7950',
          500: '#F05F4B',
          600: '#E35252',
          700: '#CC3E3E',
          800: '#A83232',
          900: '#7C2626',
          950: '#451212',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
