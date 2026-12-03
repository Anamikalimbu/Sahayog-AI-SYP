const colors = require("tailwindcss/colors");

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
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
          400: "#36a7f7",
          500: "#0b8be7",
          600: "#006ec5",
          700: "#0158a0",
          800: "#054a83",
          900: "#0b3f6d",
          950: "#072848",
        },
        surface: {
          page: "rgb(var(--surface-page) / <alpha-value>)",
          card: "rgb(var(--surface-card) / <alpha-value>)",
          raised: "rgb(var(--surface-raised) / <alpha-value>)",
          muted: "rgb(var(--surface-raised) / <alpha-value>)",
          border: "rgb(var(--surface-border) / <alpha-value>)",
          divider: "rgb(var(--surface-divider) / <alpha-value>)",
        },
        text: {
          primary: "rgb(var(--text-primary) / <alpha-value>)",
          secondary: "rgb(var(--text-secondary) / <alpha-value>)",
          muted: "rgb(var(--text-muted) / <alpha-value>)",
          inverse: "rgb(var(--text-inverse) / <alpha-value>)",
        },
        primary: {
          DEFAULT: "rgb(var(--primary) / <alpha-value>)",
          hover: "rgb(var(--primary-hover) / <alpha-value>)",
          active: "rgb(var(--primary-active) / <alpha-value>)",
          ring: "rgb(var(--primary-ring) / <alpha-value>)",
        },
        success: colors.emerald,
        warning: colors.amber,
        danger: colors.red,
        info: colors.sky,
        crisis: {
          critical: "#dc2626", // Red for critical priority only
          high: "#ea580c",     // Orange for high priority
          medium: "#d97706",   // Amber for medium priority
          low: "#16a34a",      // Green for low priority
          info: "#0284c7",     // Sky for information
        },
      },
      backgroundImage: {
        "gradient-brand": "var(--gradient-brand)",
        "gradient-brand-strong": "var(--gradient-brand-strong)",
        "gradient-hero": "var(--gradient-hero)",
        "gradient-surface": "var(--gradient-surface)",
        "gradient-soft": "var(--gradient-soft)",
        "gradient-danger": "var(--gradient-danger)",
        "gradient-success": "var(--gradient-success)",
      },
    },
  },
  plugins: [],
};
