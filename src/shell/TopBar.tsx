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

  return (
    <header className="nyz-panel fixed top-0 right-0 left-0 z-40 flex h-9 items-center justify-between rounded-none! border-x-0! border-t-0! px-4 text-xs">
      <div className="flex items-center gap-2.5">
        <span className="nyz-display font-bold tracking-widest text-(--nyz-accent)">
          NYZ // OS
        </span>
        <span className="hidden opacity-60 sm:inline">v0.4.0</span>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onOpenPalette();
          }}
          className="nyz-btn flex cursor-pointer items-center gap-1.5 px-2 py-0.5 text-[11px]"
        >
          <Command size={11} />
          <span>Ctrl+K</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
        {/* Striped-yellow Zero-Gravity Chaos Breaker */}
        <button
          type="button"
          onClick={toggleChaos}
          className={`nyz-hazard flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase transition-transform active:scale-95 ${
            chaosEnabled ? "animate-pulse" : ""
          }`}
        >
          <AlertTriangle size={11} />
          <span>{chaosEnabled ? "RESTORE GRAVITY" : "DO NOT PRESS"}</span>
        </button>

        {chaosEnabled && (
          <button
            type="button"
            onClick={() =>
              setGravityMode(gravityMode === "earth" ? "zero-g" : "earth")
            }
            className="nyz-btn cursor-pointer px-2 py-0.5 text-[10px] font-bold"
            style={{ background: "var(--nyz-accent)", color: "#ffffff" }}
          >
            {gravityMode === "earth" ? "1G DROP" : "0G FLOAT"}
          </button>
        )}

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
          className="cursor-pointer p-1 opacity-80 hover:opacity-100"
        >
          {sfxMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>

        <span className="opacity-40">|</span>
        <span className="tabular-nums opacity-80">{clock}</span>
      </div>
    </header>
  );
}
