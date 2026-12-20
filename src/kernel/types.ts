export type ThemeId = "hardware" | "brutalist" | "retro";

export type AppId = "terminal" | "synth" | "studio";

export type GravityMode = "earth" | "zero-g";

export type DaemonMood = "idle" | "smug" | "panicking" | "sleeping" | "annoyed";

export interface AppManifest {
  id: AppId;
  title: string;
  shortLabel: string;
  defaultSize: { width: number; height: number };
}

export interface WindowInstance {
  id: string;
  appId: AppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
}
