import daisyui from "daisyui";
import daisyThemes from "daisyui/src/theming/themes.js";

// "minimal" is the default light theme (inspired by the clean white/blue chat UI);
// "verba" (custom dark) and the 32 built-in DaisyUI themes remain selectable in ThemeSelector.
const minimalTheme = {
  "color-scheme": "light",
  primary: "#437fef",
  "primary-content": "#ffffff",
  secondary: "#098cf1",
  "secondary-content": "#ffffff",
  accent: "#06f63e",
  "accent-content": "#000000",
  neutral: "#404040",
  "neutral-content": "#ffffff",
  "base-100": "#ffffff",
  "base-200": "#f7f7f7",
  "base-300": "#cccccc",
  "base-content": "#000000",
  info: "#098cf1",
  success: "#16a34a",
  warning: "#f59e0b",
  error: "#ef4444",
  "--rounded-box": "1rem",
  "--rounded-btn": "0.25rem",
};

// "verba" is the app's custom dark theme.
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
    themes: [{ minimal: minimalTheme }, { verba: verbaTheme }, ...Object.keys(daisyThemes)],
  },
};
