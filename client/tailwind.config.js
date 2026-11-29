/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./lib/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f7ff",
          100: "#e0effe",
          200: "#bae0fd",
          300: "#7cc5fb",
          400: "#36a7f7",
          500: "#0b8be7",
          600: "#006ec5",
          700: "#0158a0",
          800: "#054a83",
          900: "#0b3f6d",
          950: "#072848",
        },
        crisis: {
          critical: "#dc2626", // Red for critical priority only
          high: "#ea580c",     // Orange for high priority
          medium: "#d97706",   // Amber for medium priority
          low: "#16a34a",      // Green for low priority
          info: "#0284c7",     // Sky for information
        }
      }
    },
  },
  plugins: [],
}
