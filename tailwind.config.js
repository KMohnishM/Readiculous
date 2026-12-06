/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        paper: '#FAF8F5',
        ink: '#1F2328',
        hairline: '#E6E1D8',
        terracotta: {
          DEFAULT: '#C26D53',
          soft: '#F9EBE6',
        },
        sage: {
          DEFAULT: '#5E806A',
          soft: '#EAF1EC',
        },
        slatepill: {
          DEFAULT: '#56758F',
          soft: '#EAF0F5',
        },
        ochre: {
          DEFAULT: '#B8893A',
          soft: '#FAF2E1',
        },
        night: {
          DEFAULT: '#141619',
          card: '#1C1F24',
          border: '#2A2E35',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
