/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      colors: { ink: '#050507', panel: '#0c0c12', line: 'rgba(255,255,255,0.08)', violet: { glow: '#8b5cf6' }, azure: { glow: '#3b82f6' } },
      keyframes: { rise: { '0%': { opacity: '0', transform: 'translateY(24px)' }, '100%': { opacity: '1', transform: 'none' } } },
      animation: { rise: 'rise .9s cubic-bezier(.2,.7,.2,1) both' },
    },
  },
  plugins: [],
}
