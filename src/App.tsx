import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { BiosBoot } from "./shell/BiosBoot";
import { TopBar } from "./shell/TopBar";
import { Dock } from "./shell/Dock";
import { WindowFrame } from "./shell/WindowFrame";
import { useWindowStore } from "./store/useWindowStore";

export default function App() {
  const [booted, setBooted] = useState(false);
  const windows = useWindowStore((s) => s.windows);
  const openApp = useWindowStore((s) => s.openApp);

  const handleBootComplete = useCallback(() => {
    setBooted(true);
  }, []);

  useEffect(() => {
    if (booted && windows.length === 0) {
      openApp("terminal");
    }
  }, [booted, windows.length, openApp]);

  return (
    <main className="nyz-wallpaper relative h-screen w-screen overflow-hidden">
      {!booted && <BiosBoot onComplete={handleBootComplete} />}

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
