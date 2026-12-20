import { useEffect, useState } from "react";
import type { ThemeId } from "../kernel/types";
import { useThemeStore } from "../store/useThemeStore";

const THEMES: { id: ThemeId; label: string }[] = [
  { id: "hardware", label: "HW" },
  { id: "brutalist", label: "BRUTAL" },
  { id: "retro", label: "Y2K" },
];

export function TopBar() {
  const { theme, setTheme } = useThemeStore();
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
      <div className="flex items-center gap-3">
        <span
          className="font-bold tracking-widest"
          style={{ color: "var(--nyz-accent)" }}
        >
          NYZ // OS
        </span>
        <span className="hidden opacity-60 sm:inline">v0.1.0-alpha</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTheme(item.id)}
              className="px-2 py-0.5 text-[11px] font-semibold transition-opacity"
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

        <span className="opacity-40">|</span>
        <span className="tabular-nums opacity-80">{clock}</span>
      </div>
    </header>
  );
}
