import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { BiosBoot } from "./shell/BiosBoot";
import { TopBar } from "./shell/TopBar";
import { Dock } from "./shell/Dock";
import { WindowFrame } from "./shell/WindowFrame";
import { KernelPanic } from "./shell/KernelPanic";
import { CommandPalette } from "./shell/CommandPalette";
import { DesktopDaemon } from "./shell/DesktopDaemon";
import { useWindowStore } from "./store/useWindowStore";
import { useThemeStore } from "./store/useThemeStore";
import { useChaosStore } from "./store/useChaosStore";
import { useViewport } from "./hooks/useViewport";
import { kernelBus } from "./kernel/eventBus";
import { soundEngine } from "./kernel/audio";
import { chaosPhysics } from "./kernel/physics";

export default function App() {
  const [booted, setBooted] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [panic, setPanic] = useState<{
    reason: string;
    command: string;
  } | null>(null);

  const viewport = useViewport();
  const windows = useWindowStore((s) => s.windows);
  const openApp = useWindowStore((s) => s.openApp);
  const unmaximizeAll = useWindowStore((s) => s.unmaximizeAll);
  const clampAllToViewport = useWindowStore((s) => s.clampAllToViewport);
  const setTheme = useThemeStore((s) => s.setTheme);

  const chaosEnabled = useChaosStore((s) => s.chaosEnabled);
  const gravityMode = useChaosStore((s) => s.gravityMode);
  const setChaos = useChaosStore((s) => s.setChaos);
  const setDaemonVisible = useChaosStore((s) => s.setDaemonVisible);

  const handleBootComplete = useCallback(() => {
    setBooted(true);
  }, []);

  useEffect(() => {
    if (booted && windows.length === 0) {
      openApp("terminal");
    }
  }, [booted, windows.length, openApp]);

  // Keep windows safely inside the viewport when resizing or rotating devices
  useEffect(() => {
    clampAllToViewport(viewport.width, viewport.height);
  }, [viewport.width, viewport.height, clampAllToViewport]);

  // Drive the 60fps 2D physics loop when Chaos Switch is ON
  useEffect(() => {
    if (chaosEnabled) {
      unmaximizeAll();
      chaosPhysics.start(gravityMode);
    } else {
      chaosPhysics.stop();
    }
  }, [chaosEnabled, gravityMode, unmaximizeAll]);

  useEffect(() => {
    if (chaosEnabled) {
      chaosPhysics.setMode(gravityMode);
    }
  }, [chaosEnabled, gravityMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        soundEngine.playClick();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const offTheme = kernelBus.on("theme:set", ({ theme }) => setTheme(theme));
    const offOpen = kernelBus.on("app:open", ({ appId }) => {
      soundEngine.playWindowOpen();
      openApp(appId);
    });
    const offPanic = kernelBus.on("kernel:panic", (payload) =>
      setPanic(payload),
    );
    const offReboot = kernelBus.on("system:reboot", () => {
      setChaos(false);
      setPanic(null);
      setBooted(false);
    });
    const offChaos = kernelBus.on("chaos:set", ({ enabled, mode }) =>
      setChaos(enabled, mode),
    );
    const offDaemon = kernelBus.on("daemon:visible", ({ visible }) =>
      setDaemonVisible(visible),
    );

    return () => {
      offTheme();
      offOpen();
      offPanic();
      offReboot();
      offChaos();
      offDaemon();
    };
  }, [setTheme, openApp, setChaos, setDaemonVisible]);

  return (
    <main className="nyz-wallpaper relative h-dvh w-dvw overflow-hidden">
      {!booted && <BiosBoot onComplete={handleBootComplete} />}
      {panic && <KernelPanic reason={panic.reason} command={panic.command} />}

      <TopBar onOpenPalette={() => setPaletteOpen(true)} />

      <div className="relative z-10 h-full w-full">
        <AnimatePresence>
          {windows.map((win) => (
            <WindowFrame key={win.id} win={win} />
          ))}
        </AnimatePresence>
      </div>

      <DesktopDaemon />

      <AnimatePresence>
        {paletteOpen && (
          <CommandPalette onClose={() => setPaletteOpen(false)} />
        )}
      </AnimatePresence>

      <Dock />
    </main>
  );
}
