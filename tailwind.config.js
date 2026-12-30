/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fbf5e2',
          100: '#f4e9c5',
          200: '#e9d79d',
          300: '#d6bd62',
          400: '#d4af37',
          500: '#85600e',
          600: '#6d4e09',
          700: '#594007',
          800: '#3f2f08',
          900: '#22211e',
          950: '#181818',
        },
        slate: {
            850: '#151f32'
        },
        surface: {
          50: '#faf8f4',
          100: '#f3efe6',
          800: '#22211e',
          850: '#2b2a26',
          900: '#181818',
          950: '#10100f',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Segoe UI', 'system-ui', 'sans-serif'],
        heading: ['Plus Jakarta Sans', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.03)',
        'soft-dark': '0 4px 20px -2px rgba(0, 0, 0, 0.25)',
        'glow-rose': '0 0 20px rgba(244, 63, 94, 0.15)',
        'glow-rose-dark': '0 0 24px rgba(244, 63, 94, 0.2)',
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.35)',
        'elevated': '0 1px 3px rgba(0,0,0,0.04), 0 6px 16px rgba(0,0,0,0.04)',
        'elevated-dark': '0 1px 3px rgba(0,0,0,0.2), 0 6px 16px rgba(0,0,0,0.3)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        'slide-up': 'slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in': 'scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'spin-slow': 'spin 2s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(15px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.97)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        }
      }
    },
  },
  plugins: [],
}
