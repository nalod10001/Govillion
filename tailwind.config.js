/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f6fa',
          100: '#d9e8f1',
          200: '#b3d1e3',
          300: '#7faecd',
          400: '#4d8ab1',
          500: '#2f6d95',
          600: '#1f567a',
          700: '#174563',
          750: '#123a54',
          800: '#0f2f47',
          850: '#0c2739',
          900: '#0a2130',
          950: '#071826',
        },
        gold: {
          300: '#fcd97a',
          400: '#f7c650',
          500: '#eab639',
          600: '#c99520',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
