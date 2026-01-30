/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'replit-dark': '#0e1525',
        'replit-darker': '#0a0f1a',
        'replit-sidebar': '#1c2333',
        'replit-border': '#2b3245',
        'replit-hover': '#2b3245',
        'replit-accent': '#0079f2',
        'replit-green': '#00c853',
        'replit-orange': '#ff9100',
        'replit-red': '#ff5252',
      },
    },
  },
  plugins: [],
}
