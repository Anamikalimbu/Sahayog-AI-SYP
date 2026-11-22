/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./lib/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f7ff",
          100: "#e0effe",
          200: "#bae0fd",
          300: "#7cc5fb",
          400: "#36a5f7",
          500: "#0c87eb",
          600: "#006699",
          700: "#1D4E89",
          800: "#134074",
          900: "#0B2545",
          950: "#07172d",
        },
        // Nepal flag crimson — used for primary CTA buttons, branding accents
        crimson: {
          50:  "#fff0f3",
          100: "#ffe0e6",
          200: "#ffc0cc",
          300: "#ff8fa3",
          400: "#ff4d6d",
          500: "#e8163a",
          600: "#DC143C",  // Nepal flag crimson
          700: "#b30f30",
          800: "#920d27",
          900: "#7a0d22",
          950: "#44040f",
        },
        crisis: {
          critical: "#DC2626", // Red used ONLY for critical severity
          high: "#EA580C",     // Warm burnt orange
          medium: "#D97706",   // Warm amber for warnings
          low: "#0D9488",      // Calm teal
          resolved: "#16A34A", // Trustworthy green
        },
        nepal: {
          crimson: "#DC143C",
          blue: "#003893",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-noto-sans)",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        devanagari: [
          "var(--font-noto-devanagari)",
          "Mukti",
          "Kalimati",
          "sans-serif",
        ],
      },
      screens: {
        xs: "360px",
      },
    },
  },
  plugins: [],
};
