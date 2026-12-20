import { create } from "zustand";
import type { ThemeId } from "../kernel/types";

interface ThemeState {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

const STORAGE_KEY = "nyz:theme";

function getInitialTheme(): ThemeId {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "hardware" || saved === "brutalist" || saved === "retro") {
    return saved;
  }
  return "brutalist";
}

export const useThemeStore = create<ThemeState>()((set) => {
  const initial = getInitialTheme();
  document.documentElement.dataset.theme = initial;

  return {
    theme: initial,
    setTheme: (theme) => {
      document.documentElement.dataset.theme = theme;
      localStorage.setItem(STORAGE_KEY, theme);
      set({ theme });
    },
  };
});
