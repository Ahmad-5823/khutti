/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'system-ui', '-apple-system', 'Segoe UI', 'Tahoma', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#effaf8',
          100: '#d7f2ec',
          200: '#b0e4d9',
          300: '#7fcfc0',
          400: '#4fb4a4',
          500: '#33998a',
          600: '#277b70',
          700: '#22635b',
          800: '#1f504b',
          900: '#1c433f',
        },
        paper: '#f6f5f1',
        ink: {
          900: '#0f1214',
          850: '#14181b',
          800: '#1a1f23',
          700: '#242a2f',
          600: '#30373d',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15, 18, 20, 0.04), 0 4px 16px rgba(15, 18, 20, 0.05)',
        lift: '0 8px 30px rgba(15, 18, 20, 0.12)',
      },
      keyframes: {
        'sheet-in': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pop-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(-12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'sheet-in': 'sheet-in 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        'fade-in': 'fade-in 200ms ease-out',
        'pop-in': 'pop-in 200ms ease-out',
        'toast-in': 'toast-in 220ms ease-out',
      },
    },
  },
  plugins: [],
};
