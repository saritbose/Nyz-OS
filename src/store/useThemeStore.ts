import { create } from "zustand";
import type { ThemeId } from "../kernel/types";
import { soundEngine } from "../kernel/audio";

export type WallpaperFx = "default" | "grid" | "dots" | "scanlines" | "aurora";

export interface ThemeConfig {
  theme: ThemeId;
  wallpaperFx: WallpaperFx;
  customAccent: string | null;
  customBlur: number | null;
  customRadius: number | null;
  sfxMuted: boolean;
  sfxPitch: number;
}

interface ThemeState extends ThemeConfig {
  setTheme: (theme: ThemeId) => void;
  setWallpaperFx: (fx: WallpaperFx) => void;
  setCustomAccent: (hex: string | null) => void;
  setCustomBlur: (px: number | null) => void;
  setCustomRadius: (px: number | null) => void;
  setSfxMuted: (muted: boolean) => void;
  setSfxPitch: (pitch: number) => void;
  resetCustom: () => void;
  exportPresetJson: () => string;
  importPresetJson: (raw: string) => { ok: boolean; error?: string };
}

const STORAGE_KEY = "nyz:theme-config-v2";

const DEFAULT_CONFIG: ThemeConfig = {
  theme: "brutalist",
  wallpaperFx: "default",
  customAccent: null,
  customBlur: null,
  customRadius: null,
  sfxMuted: false,
  sfxPitch: 1,
};

function applyConfigToDom(cfg: ThemeConfig): void {
  const root = document.documentElement;
  root.dataset.theme = cfg.theme;
  root.dataset.fx = cfg.wallpaperFx;

  if (cfg.customAccent)
    root.style.setProperty("--nyz-accent", cfg.customAccent);
  else root.style.removeProperty("--nyz-accent");

  if (cfg.customBlur !== null)
    root.style.setProperty("--nyz-blur", `${cfg.customBlur}px`);
  else root.style.removeProperty("--nyz-blur");

  if (cfg.customRadius !== null)
    root.style.setProperty("--nyz-radius", `${cfg.customRadius}px`);
  else root.style.removeProperty("--nyz-radius");

  soundEngine.setSfxConfig(cfg.sfxMuted, cfg.sfxPitch);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

function loadInitialConfig(): ThemeConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export const useThemeStore = create<ThemeState>()((set, get) => {
  const initial = loadInitialConfig();
  applyConfigToDom(initial);

  const commit = (patch: Partial<ThemeConfig>) => {
    const current = get();
    const next: ThemeConfig = {
      theme: patch.theme ?? current.theme,
      wallpaperFx: patch.wallpaperFx ?? current.wallpaperFx,
      customAccent:
        patch.customAccent !== undefined
          ? patch.customAccent
          : current.customAccent,
      customBlur:
        patch.customBlur !== undefined ? patch.customBlur : current.customBlur,
      customRadius:
        patch.customRadius !== undefined
          ? patch.customRadius
          : current.customRadius,
      sfxMuted: patch.sfxMuted ?? current.sfxMuted,
      sfxPitch: patch.sfxPitch ?? current.sfxPitch,
    };
    applyConfigToDom(next);
    set(next);
  };

  return {
    ...initial,
    setTheme: (theme) => commit({ theme }),
    setWallpaperFx: (wallpaperFx) => commit({ wallpaperFx }),
    setCustomAccent: (customAccent) => commit({ customAccent }),
    setCustomBlur: (customBlur) => commit({ customBlur }),
    setCustomRadius: (customRadius) => commit({ customRadius }),
    setSfxMuted: (sfxMuted) => commit({ sfxMuted }),
    setSfxPitch: (sfxPitch) => commit({ sfxPitch }),
    resetCustom: () =>
      commit({
        wallpaperFx: "default",
        customAccent: null,
        customBlur: null,
        customRadius: null,
        sfxPitch: 1,
      }),
    exportPresetJson: () => {
      const s = get();
      const payload: ThemeConfig = {
        theme: s.theme,
        wallpaperFx: s.wallpaperFx,
        customAccent: s.customAccent,
        customBlur: s.customBlur,
        customRadius: s.customRadius,
        sfxMuted: s.sfxMuted,
        sfxPitch: s.sfxPitch,
      };
      return JSON.stringify(payload, null, 2);
    },
    importPresetJson: (raw) => {
      try {
        const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
        const validThemes: ThemeId[] = ["hardware", "brutalist", "retro"];
        const validFx: WallpaperFx[] = [
          "default",
          "grid",
          "dots",
          "scanlines",
          "aurora",
        ];
        if (parsed.theme && !validThemes.includes(parsed.theme)) {
          return {
            ok: false,
            error: "Invalid theme ID (use hardware, brutalist, or retro).",
          };
        }
        if (parsed.wallpaperFx && !validFx.includes(parsed.wallpaperFx)) {
          return { ok: false, error: "Invalid wallpaperFx value." };
        }
        commit({
          theme: parsed.theme ?? get().theme,
          wallpaperFx: parsed.wallpaperFx ?? "default",
          customAccent:
            typeof parsed.customAccent === "string"
              ? parsed.customAccent
              : null,
          customBlur:
            typeof parsed.customBlur === "number" ? parsed.customBlur : null,
          customRadius:
            typeof parsed.customRadius === "number"
              ? parsed.customRadius
              : null,
          sfxMuted:
            typeof parsed.sfxMuted === "boolean" ? parsed.sfxMuted : false,
          sfxPitch: typeof parsed.sfxPitch === "number" ? parsed.sfxPitch : 1,
        });
        return { ok: true };
      } catch {
        return { ok: false, error: "Malformed JSON preset." };
      }
    },
  };
});
