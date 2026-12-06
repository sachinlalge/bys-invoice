/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f5fa',
          100: '#e1ecf5',
          200: '#c3d8eb',
          300: '#95bedc',
          400: '#5f9ec8',
          500: '#3981b2',
          600: '#296796',
          700: '#22537a',
          800: '#1b4363',
          900: '#0a1d30',
          950: '#061320',
        },
        gold: {
          50: '#fdfbf7',
          100: '#fbf6ec',
          200: '#f5ebcf',
          300: '#eedda7',
          400: '#e4c56e',
          500: '#c5a059',
          600: '#b08b43',
          700: '#8e6b33',
          800: '#73552d',
          900: '#5e4528',
        },
        sand: {
          50: '#faf8f5',
          100: '#f4f0e9',
          200: '#e8dfcf',
          300: '#dbcbb0',
          400: '#ccaF8d',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Cinzel', 'Playfair Display', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      }
    },
  },
  plugins: [],
}
