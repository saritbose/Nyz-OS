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
  const { windows, openApp } = useWindowStore();

  return (
    <nav className="nyz-panel fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 px-3 py-2">
      {DOCK_ITEMS.map(({ id, label, icon: Icon }) => {
        const isOpen = windows.some((w) => w.appId === id);
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              soundEngine.playWindowOpen();
              openApp(id);
            }}
            className="group relative flex items-center gap-2 px-3 py-1.5 text-xs font-medium transition-transform hover:-translate-y-0.5"
            style={{ borderRadius: "var(--nyz-radius)" }}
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
