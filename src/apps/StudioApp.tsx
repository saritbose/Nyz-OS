import { useState } from "react";
import { Copy, Download, RotateCcw, Upload, Volume2 } from "lucide-react";
import type { ThemeId } from "../kernel/types";
import { useThemeStore, type WallpaperFx } from "../store/useThemeStore";
import { soundEngine } from "../kernel/audio";

const THEME_CARDS: { id: ThemeId; name: string; vibe: string }[] = [
  { id: "hardware", name: "HARDWARE", vibe: "Matte Dieter Rams" },
  { id: "brutalist", name: "BRUTALIST", vibe: "Smoked Glass HUD" },
  { id: "retro", name: "Y2K RETRO", vibe: "Beveled 98 Chrome" },
];

const FX_OPTIONS: WallpaperFx[] = [
  "default",
  "grid",
  "dots",
  "scanlines",
  "aurora",
];

const ACCENT_SWATCHES = [
  "#ff4d00",
  "#f59e0b",
  "#10b981",
  "#38bdf8",
  "#ec4899",
  "#a855f7",
];

export function StudioApp() {
  const {
    theme,
    wallpaperFx,
    customAccent,
    customBlur,
    customRadius,
    sfxMuted,
    sfxPitch,
    setTheme,
    setWallpaperFx,
    setCustomAccent,
    setCustomBlur,
    setCustomRadius,
    setSfxMuted,
    setSfxPitch,
    resetCustom,
    exportPresetJson,
    importPresetJson,
  } = useThemeStore();

  const [jsonInput, setJsonInput] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  const handleCopy = async () => {
    soundEngine.playClick();
    await navigator.clipboard.writeText(exportPresetJson());
    setStatus("Preset JSON copied to clipboard.");
  };

  const handleDownload = () => {
    soundEngine.playClick();
    const blob = new Blob([exportPresetJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nyz-${theme}-preset.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Downloaded .json preset.");
  };

  const handleImport = () => {
    soundEngine.playClick();
    const res = importPresetJson(jsonInput);
    setStatus(
      res.ok ? "Preset applied live!" : (res.error ?? "Failed to import."),
    );
    if (res.ok) setJsonInput("");
  };

  return (
    <div className="space-y-4 p-3 text-xs sm:p-4">
      {/* Base OS Architecture */}
      <section className="space-y-1.5">
        <div className="text-[10px] font-bold tracking-widest uppercase opacity-65">
          OS Shell Architecture
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {THEME_CARDS.map((card) => {
            const active = theme === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setTheme(card.id);
                  soundEngine.playClick(card.id);
                }}
                className="nyz-btn cursor-pointer p-2 text-left"
                style={
                  active
                    ? {
                        borderColor: "var(--nyz-accent)",
                        outline: "1px solid var(--nyz-accent)",
                      }
                    : undefined
                }
              >
                <div className="nyz-display text-[11px] font-bold">
                  {card.name}
                </div>
                <div className="mt-0.5 hidden text-[10px] opacity-70 sm:block">
                  {card.vibe}
                </div>{" "}
              </button>
            );
          })}
        </div>
      </section>

      {/* Wallpaper FX */}
      <section className="space-y-1.5">
        <div className="text-[10px] font-bold tracking-widest uppercase opacity-65">
          Wallpaper Shader FX
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FX_OPTIONS.map((fx) => (
            <button
              key={fx}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setWallpaperFx(fx);
              }}
              className="nyz-btn cursor-pointer px-2.5 py-1 text-[11px] font-semibold uppercase"
              style={
                wallpaperFx === fx
                  ? { background: "var(--nyz-accent)", color: "#ffffff" }
                  : undefined
              }
            >
              {fx}
            </button>
          ))}
        </div>
      </section>

      {/* Live Token Sliders */}
      <section className="space-y-2.5 border-t border-current/15 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-widest uppercase opacity-65">
            Live CSS Token Overrides
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              resetCustom();
              setStatus("Reset overrides to theme defaults.");
            }}
            className="flex cursor-pointer items-center gap-1 text-[10px] opacity-75 hover:opacity-100"
          >
            <RotateCcw size={11} />
            Reset
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>Accent Hex</span>
          <div className="flex items-center gap-1.5">
            {ACCENT_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Accent ${hex}`}
                onClick={() => {
                  soundEngine.playClick();
                  setCustomAccent(hex);
                }}
                className="h-5 w-5 cursor-pointer rounded-full border border-white/40"
                style={{
                  background: hex,
                  outline:
                    customAccent === hex ? "2px solid currentColor" : "none",
                }}
              />
            ))}
            <input
              type="color"
              value={customAccent ?? "#f59e0b"}
              onChange={(e) => setCustomAccent(e.target.value)}
              className="h-5 w-6 cursor-pointer bg-transparent"
            />
          </div>
        </div>

        <label className="flex items-center justify-between gap-3">
          <span className="w-24">Glass Blur</span>
          <input
            type="range"
            min={0}
            max={32}
            value={customBlur ?? (theme === "brutalist" ? 20 : 0)}
            onChange={(e) => setCustomBlur(Number(e.target.value))}
            className="nyz-slider flex-1"
          />
          <span className="w-10 text-right tabular-nums opacity-75">
            {customBlur ?? (theme === "brutalist" ? 20 : 0)}px
          </span>
        </label>

        <label className="flex items-center justify-between gap-3">
          <span className="w-24">Corner Radius</span>
          <input
            type="range"
            min={0}
            max={20}
            value={
              customRadius ??
              (theme === "brutalist" ? 14 : theme === "hardware" ? 6 : 0)
            }
            onChange={(e) => setCustomRadius(Number(e.target.value))}
            className="nyz-slider flex-1"
          />
          <span className="w-10 text-right tabular-nums opacity-75">
            {customRadius ??
              (theme === "brutalist" ? 14 : theme === "hardware" ? 6 : 0)}
            px
          </span>
        </label>
      </section>

      {/* Sound Lab */}
      <section className="space-y-2 border-t border-current/15 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-widest uppercase opacity-65">
            Web Audio SFX Lab
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => soundEngine.playBootChime()}
              className="nyz-btn flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[10px]"
            >
              <Volume2 size={11} /> Chime
            </button>
            <button
              type="button"
              onClick={() => setSfxMuted(!sfxMuted)}
              className="nyz-btn cursor-pointer px-2 py-0.5 text-[10px] font-semibold"
            >
              {sfxMuted ? "UNMUTE" : "MUTE"}
            </button>
          </div>
        </div>

        <label className="flex items-center justify-between gap-3">
          <span className="w-24">SFX Pitch</span>
          <input
            type="range"
            min={0.6}
            max={1.6}
            step={0.05}
            value={sfxPitch}
            onChange={(e) => {
              setSfxPitch(Number(e.target.value));
              soundEngine.playClick();
            }}
            className="nyz-slider flex-1"
          />
          <span className="w-10 text-right tabular-nums opacity-75">
            {sfxPitch.toFixed(2)}x
          </span>
        </label>
      </section>

      {/* JSON Preset Export / Import */}
      <section className="space-y-2 border-t border-current/15 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-widest uppercase opacity-65">
            Shareable JSON Preset
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="nyz-btn flex cursor-pointer items-center gap-1 px-2 py-1 text-[10px]"
            >
              <Copy size={11} /> Copy JSON
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="nyz-btn flex cursor-pointer items-center gap-1 px-2 py-1 text-[10px]"
            >
              <Download size={11} /> Export
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:gap-1.5">
          <input
            type="text"
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder="Paste preset JSON here to load..."
            className="min-w-0 flex-1 border border-current/25 bg-black/15 px-2 py-1.5 text-base outline-none select-text sm:py-1 sm:text-[11px]"
          />
          <button
            type="button"
            onClick={handleImport}
            disabled={!jsonInput.trim()}
            className="nyz-btn flex cursor-pointer items-center justify-center gap-1 px-2.5 py-1.5 text-[10px] font-bold disabled:opacity-40 sm:py-1"
          >
            <Upload size={11} /> Apply
          </button>
        </div>
        {status && (
          <div
            className="text-[11px] font-semibold"
            style={{ color: "var(--nyz-accent)" }}
          >
            {status}
          </div>
        )}
      </section>
    </div>
  );
}
