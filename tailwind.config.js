/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F9F5F0',
        'cream-dark': '#EFE7DC',
        wood: {
          950: '#1B100A',
          900: '#2B1A12',
          800: '#3E2A1D',
          700: '#5A3F2C',
        },
        gold: {
          50: '#FEF9E7',
          100: '#FDF3CE',
          200: '#FBE79B',
          300: '#F9D95E',
          400: '#F7C92E',
          500: '#F5B301',
          600: '#D99B00',
          700: '#B37F00',
          800: '#8A6200',
          900: '#5C4100',
        },
        whatsapp: '#25D366',
        'whatsapp-dark': '#1DA851',
        success: '#2E7D32',
        warning: '#B26A00',
        error: '#C0392B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(43,26,18,0.06), 0 8px 24px rgba(43,26,18,0.06)',
        'card-hover': '0 4px 12px rgba(43,26,18,0.10), 0 16px 40px rgba(43,26,18,0.12)',
      },
      keyframes: {
        'coin-flip': {
          '0%': { transform: 'rotateY(0deg)' },
          '25%': { transform: 'rotateY(360deg)' },
          '30%': { transform: 'rotateY(360deg)' },
          '100%': { transform: 'rotateY(360deg)' },
        },
      },
      animation: {
        'coin-flip': 'coin-flip 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
