import { create } from "zustand";
import { DEFAULT_THEME, THEMES } from "../constants";

const STORAGE_KEY = "verba-theme";

const saved = localStorage.getItem(STORAGE_KEY);
const initialTheme = THEMES.includes(saved) ? saved : DEFAULT_THEME;
document.documentElement.setAttribute("data-theme", initialTheme);

export const useThemeStore = create((set) => ({
  theme: initialTheme,
  setTheme: (theme) => {
    localStorage.setItem(STORAGE_KEY, theme);
    document.documentElement.setAttribute("data-theme", theme);
    set({ theme });
  },
}));
