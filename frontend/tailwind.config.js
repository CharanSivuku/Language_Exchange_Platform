import daisyui from "daisyui";
import daisyThemes from "daisyui/src/theming/themes.js";

// "verba" is the app's default dark theme; the 32 built-in DaisyUI themes are also available.
const verbaTheme = {
  "color-scheme": "dark",
  primary: "#6d5dfb",
  "primary-content": "#ffffff",
  secondary: "#38bdf8",
  accent: "#22c55e",
  neutral: "#27272a",
  "neutral-content": "#fafafa",
  "base-100": "#0a0a0b",
  "base-200": "#111113",
  "base-300": "#1f1f23",
  "base-content": "#e4e4e7",
  info: "#38bdf8",
  success: "#22c55e",
  warning: "#f59e0b",
  error: "#ef4444",
  "--rounded-box": "0.75rem",
  "--rounded-btn": "0.5rem",
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [{ verba: verbaTheme }, ...Object.keys(daisyThemes)],
  },
};
