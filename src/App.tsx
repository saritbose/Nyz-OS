import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { BiosBoot } from "./shell/BiosBoot";
import { TopBar } from "./shell/TopBar";
import { Dock } from "./shell/Dock";
import { WindowFrame } from "./shell/WindowFrame";
import { KernelPanic } from "./shell/KernelPanic";
import { useWindowStore } from "./store/useWindowStore";
import { useThemeStore } from "./store/useThemeStore";
import { kernelBus } from "./kernel/eventBus";

export default function App() {
  const [booted, setBooted] = useState(false);
  const [panic, setPanic] = useState<{
    reason: string;
    command: string;
  } | null>(null);

  const windows = useWindowStore((s) => s.windows);
  const openApp = useWindowStore((s) => s.openApp);
  const setTheme = useThemeStore((s) => s.setTheme);

  const handleBootComplete = useCallback(() => {
    setBooted(true);
  }, []);

  useEffect(() => {
    if (booted && windows.length === 0) {
      openApp("terminal");
    }
  }, [booted, windows.length, openApp]);

  useEffect(() => {
    const offTheme = kernelBus.on("theme:set", ({ theme }) => setTheme(theme));
    const offOpen = kernelBus.on("app:open", ({ appId }) => openApp(appId));
    const offPanic = kernelBus.on("kernel:panic", (payload) =>
      setPanic(payload),
    );
    const offReboot = kernelBus.on("system:reboot", () => {
      setPanic(null);
      setBooted(false);
    });

    return () => {
      offTheme();
      offOpen();
      offPanic();
      offReboot();
    };
  }, [setTheme, openApp]);

  return (
    <main className="nyz-wallpaper relative h-screen w-screen overflow-hidden">
      {!booted && <BiosBoot onComplete={handleBootComplete} />}
      {panic && <KernelPanic reason={panic.reason} command={panic.command} />}

      <TopBar />

      <AnimatePresence>
        {windows.map((win) => (
          <WindowFrame key={win.id} win={win} />
        ))}
      </AnimatePresence>

      <Dock />
    </main>
  );
}
