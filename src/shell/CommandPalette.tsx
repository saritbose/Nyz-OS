import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Search } from "lucide-react";
import { kernelBus } from "../kernel/eventBus";
import { soundEngine } from "../kernel/audio";
import { useThemeStore } from "../store/useThemeStore";
import { useChaosStore } from "../store/useChaosStore";

interface PaletteAction {
  id: string;
  label: string;
  group: "APPS" | "THEMES" | "AUDIO" | "SYSTEM";
  run: () => void;
}

interface CommandPaletteProps {
  onClose: () => void;
}

export function CommandPalette({ onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);

  const { sfxMuted, setSfxMuted, setWallpaperFx } = useThemeStore();
  const { chaosEnabled, daemonVisible } = useChaosStore();

  const actions = useMemo<PaletteAction[]>(
    () => [
      {
        id: "open-terminal",
        label: "Open Terminal (nyz://sh)",
        group: "APPS",
        run: () => kernelBus.emit("app:open", { appId: "terminal" }),
      },
      {
        id: "open-synth",
        label: "Open NYZ-01 Focus Synth",
        group: "APPS",
        run: () => kernelBus.emit("app:open", { appId: "synth" }),
      },
      {
        id: "open-studio",
        label: "Open Shapeshifter Studio",
        group: "APPS",
        run: () => kernelBus.emit("app:open", { appId: "studio" }),
      },
      {
        id: "theme-hardware",
        label: "Theme: Hardware Minimalist (Dieter Rams)",
        group: "THEMES",
        run: () => kernelBus.emit("theme:set", { theme: "hardware" }),
      },
      {
        id: "theme-brutalist",
        label: "Theme: Cyber-Brutalist Glass",
        group: "THEMES",
        run: () => kernelBus.emit("theme:set", { theme: "brutalist" }),
      },
      {
        id: "theme-retro",
        label: "Theme: Y2K Neo-Retro Chrome",
        group: "THEMES",
        run: () => kernelBus.emit("theme:set", { theme: "retro" }),
      },
      {
        id: "fx-aurora",
        label: "Wallpaper FX: Animated Aurora",
        group: "THEMES",
        run: () => setWallpaperFx("aurora"),
      },
      {
        id: "fx-scanlines",
        label: "Wallpaper FX: CRT Scanlines",
        group: "THEMES",
        run: () => setWallpaperFx("scanlines"),
      },
      {
        id: "audio-mute",
        label: sfxMuted ? "Unmute UI Sound Effects" : "Mute UI Sound Effects",
        group: "AUDIO",
        run: () => setSfxMuted(!sfxMuted),
      },
      {
        id: "audio-chime",
        label: "Play Procedural Boot Chime",
        group: "AUDIO",
        run: () => soundEngine.playBootChime(),
      },
      {
        id: "audio-stop-synth",
        label: "Stop All Synth Audio",
        group: "AUDIO",
        run: () => {
          soundEngine.stopAllSynth();
        },
      },
      {
        id: "sys-chaos-drop",
        label: chaosEnabled
          ? "Chaos: Restore Normal Gravity"
          : "Chaos: Break Gravity (1G Drop)",
        group: "SYSTEM",
        run: () =>
          kernelBus.emit("chaos:set", {
            enabled: !chaosEnabled,
            mode: "earth",
          }),
      },
      {
        id: "sys-chaos-zero",
        label: "Chaos: Zero-Gravity Space Float (0G)",
        group: "SYSTEM",
        run: () =>
          kernelBus.emit("chaos:set", { enabled: true, mode: "zero-g" }),
      },
      {
        id: "sys-daemon-toggle",
        label: daemonVisible
          ? "Hide Snarky Desktop Daemon"
          : "Summon Snarky Desktop Daemon",
        group: "SYSTEM",
        run: () =>
          kernelBus.emit("daemon:visible", { visible: !daemonVisible }),
      },
      {
        id: "sys-reboot",
        label: "Reboot Nyz OS (Replay BIOS)",
        group: "SYSTEM",
        run: () => kernelBus.emit("system:reboot", undefined),
      },
      {
        id: "sys-panic",
        label: "Trigger Kernel Panic (Emergency Meltdown)",
        group: "SYSTEM",
        run: () =>
          kernelBus.emit("kernel:panic", {
            reason: "MANUAL_OVERRIDE: Triggered from Command Palette",
            command: "palette://kernel-panic",
          }),
      },
    ],
    [sfxMuted, setSfxMuted, setWallpaperFx, chaosEnabled, daemonVisible],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [actions, query]);

  const safeIndex = Math.min(selectedIdx, Math.max(0, filtered.length - 1));

  const execute = (action: PaletteAction) => {
    soundEngine.playClick();
    action.run();
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((i) =>
        filtered.length ? (i - 1 + filtered.length) % filtered.length : 0,
      );
    } else if (e.key === "Enter" && filtered[safeIndex]) {
      e.preventDefault();
      execute(filtered[safeIndex]);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-3 pt-14 backdrop-blur-xs sm:pt-24"
    >
      <motion.div
        initial={{ opacity: 0, y: -12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.97 }}
        transition={{ duration: 0.14 }}
        onClick={(e) => e.stopPropagation()}
        className="nyz-panel w-full max-w-lg overflow-hidden"
      >
        <div className="flex items-center gap-2.5 border-b border-current/15 px-3.5 py-2.5">
          <Search size={15} className="opacity-65" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIdx(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, app, or theme..."
            className="w-full bg-transparent text-base outline-none sm:text-xs"
          />
          <kbd className="border border-current/20 px-1.5 py-0.5 text-[10px] opacity-65">
            ESC
          </kbd>
        </div>

        <ul className="max-h-[60dvh] overflow-y-auto p-1.5 sm:max-h-72">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs opacity-60">
              No matching commands.
            </li>
          ) : (
            filtered.map((action, idx) => {
              const active = idx === safeIndex;
              return (
                <li key={action.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => execute(action)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left text-xs sm:py-2"
                    style={{
                      background: active ? "var(--nyz-accent)" : "transparent",
                      color: active ? "#ffffff" : "var(--nyz-text)",
                      borderRadius: "var(--nyz-radius)",
                    }}
                  >
                    <span className="font-medium">{action.label}</span>
                    <span className="text-[10px] tracking-widest opacity-75">
                      {action.group}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </motion.div>
    </div>
  );
}
