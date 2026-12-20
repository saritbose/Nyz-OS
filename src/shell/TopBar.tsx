import { useEffect, useState } from "react";
import { AlertTriangle, Command, Volume2, VolumeX } from "lucide-react";
import type { ThemeId } from "../kernel/types";
import { useThemeStore } from "../store/useThemeStore";
import { useChaosStore } from "../store/useChaosStore";
import { soundEngine } from "../kernel/audio";

const THEMES: { id: ThemeId; label: string }[] = [
  { id: "hardware", label: "HW" },
  { id: "brutalist", label: "BRUTAL" },
  { id: "retro", label: "Y2K" },
];

interface TopBarProps {
  onOpenPalette: () => void;
}

export function TopBar({ onOpenPalette }: TopBarProps) {
  const { theme, setTheme, sfxMuted, setSfxMuted } = useThemeStore();
  const { chaosEnabled, gravityMode, toggleChaos, setGravityMode } =
    useChaosStore();
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString());

  useEffect(() => {
    const id = window.setInterval(
      () => setClock(new Date().toLocaleTimeString()),
      1000,
    );
    return () => window.clearInterval(id);
  }, []);

  const cycleTheme = () => {
    const idx = THEMES.findIndex((t) => t.id === theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    setTheme(next.id);
    soundEngine.playClick(next.id);
  };

  const currentThemeLabel =
    THEMES.find((t) => t.id === theme)?.label ?? "BRUTAL";

  return (
    <header className="nyz-panel fixed top-0 right-0 left-0 z-40 flex h-11 items-center justify-between gap-2 rounded-none! border-x-0! border-t-0! px-2.5 text-xs sm:h-9 sm:px-4">
      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <span className="nyz-display font-bold tracking-widest text-(--nyz-accent)">
          <span className="sm:hidden">NYZ</span>
          <span className="hidden sm:inline">NYZ // OS</span>
        </span>
        <span className="hidden opacity-60 lg:inline">v0.5.0</span>
        <button
          type="button"
          aria-label="Open Command Palette"
          onClick={() => {
            soundEngine.playClick();
            onOpenPalette();
          }}
          className="nyz-btn flex cursor-pointer items-center gap-1.5 px-2 py-1 text-[11px] sm:py-0.5"
        >
          <Command size={12} />
          <span className="hidden sm:inline">Ctrl+K</span>
        </button>
      </div>

      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
        {/* Striped-yellow Zero-Gravity Chaos Breaker */}
        <button
          type="button"
          onClick={toggleChaos}
          className={`nyz-hazard flex shrink-0 cursor-pointer items-center gap-1 px-2 py-1 text-[10px] font-extrabold tracking-wider uppercase transition-transform active:scale-95 sm:py-0.5 ${
            chaosEnabled ? "animate-pulse" : ""
          }`}
        >
          <AlertTriangle size={11} />
          <span className="md:hidden">{chaosEnabled ? "FIX" : "CHAOS"}</span>
          <span className="hidden md:inline">
            {chaosEnabled ? "RESTORE GRAVITY" : "DO NOT PRESS"}
          </span>
        </button>

        {chaosEnabled && (
          <button
            type="button"
            onClick={() =>
              setGravityMode(gravityMode === "earth" ? "zero-g" : "earth")
            }
            className="nyz-btn shrink-0 cursor-pointer px-1.5 py-1 text-[10px] font-bold sm:px-2 sm:py-0.5"
            style={{ background: "var(--nyz-accent)", color: "#ffffff" }}
          >
            <span className="sm:hidden">
              {gravityMode === "earth" ? "1G" : "0G"}
            </span>
            <span className="hidden sm:inline">
              {gravityMode === "earth" ? "1G DROP" : "0G FLOAT"}
            </span>
          </button>
        )}

        {/* Mobile 1-tap theme cycler */}
        <button
          type="button"
          onClick={cycleTheme}
          title="Cycle OS Theme"
          className="shrink-0 cursor-pointer px-2 py-1 text-[10px] font-bold md:hidden"
          style={{
            background: "var(--nyz-accent)",
            color: "#ffffff",
            borderRadius: "var(--nyz-radius)",
          }}
        >
          {currentThemeLabel}
        </button>

        {/* Desktop full theme bar */}
        <div className="hidden items-center gap-1 md:flex">
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTheme(item.id);
                soundEngine.playClick(item.id);
              }}
              className="cursor-pointer px-2 py-0.5 text-[11px] font-semibold transition-opacity"
              style={{
                background:
                  theme === item.id ? "var(--nyz-accent)" : "transparent",
                color: theme === item.id ? "#ffffff" : "var(--nyz-text)",
                borderRadius: "var(--nyz-radius)",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-label="Toggle SFX"
          onClick={() => setSfxMuted(!sfxMuted)}
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center opacity-80 hover:opacity-100 sm:h-auto sm:w-auto sm:p-1"
        >
          {sfxMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>

        <span className="hidden opacity-40 sm:inline">|</span>
        <span className="hidden tabular-nums opacity-80 sm:inline">
          {clock}
        </span>
      </div>
    </header>
  );
}
