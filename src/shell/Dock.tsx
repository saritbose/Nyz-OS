import { Terminal, Radio, Sliders } from "lucide-react";
import type { AppId } from "../kernel/types";
import { useWindowStore } from "../store/useWindowStore";
import { soundEngine } from "../kernel/audio";

const DOCK_ITEMS: { id: AppId; label: string; icon: typeof Terminal }[] = [
  { id: "terminal", label: "Terminal", icon: Terminal },
  { id: "synth", label: "Synth", icon: Radio },
  { id: "studio", label: "Studio", icon: Sliders },
];

export function Dock() {
  const { windows, activeId, openApp } = useWindowStore();

  return (
    <nav className="nyz-panel fixed bottom-3 left-1/2 z-40 flex max-w-[calc(100vw-16px)] -translate-x-1/2 items-center gap-1 px-2 py-1.5 sm:bottom-4 sm:gap-2 sm:px-3 sm:py-2">
      {DOCK_ITEMS.map(({ id, label, icon: Icon }) => {
        const win = windows.find((w) => w.appId === id);
        const isOpen = Boolean(win);
        const isActive = Boolean(
          win && win.id === activeId && !win.isMinimized,
        );

        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              soundEngine.playWindowOpen();
              openApp(id);
            }}
            className="group relative flex cursor-pointer items-center gap-1.5 px-2.5 py-2 text-[11px] font-medium transition-transform hover:-translate-y-0.5 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs"
            style={{
              borderRadius: "var(--nyz-radius)",
              background: isActive
                ? "color-mix(in srgb, var(--nyz-accent) 18%, transparent)"
                : "transparent",
            }}
          >
            <Icon size={15} />
            <span>{label}</span>
            {isOpen && (
              <span
                className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full"
                style={{ background: "var(--nyz-accent)" }}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
