/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sand: {
          50:  '#FDFAF4',
          100: '#F5EDD8',
          200: '#E8D9BE',
          300: '#D5C5A5',
          400: '#B8A880',
          500: '#9A8B6A',
          600: '#7A6B50',
          700: '#5C5038',
          800: '#3D3425',
          900: '#2C2418',
          950: '#1A150E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
};
