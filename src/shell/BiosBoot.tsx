import { useEffect, useState } from "react";

const BOOT_LINES = [
  "NYZ-BIOS v0.1.0 // SH-KERNEL INITIALIZATION",
  "CPU: VIRTUAL-NEURAL-CORE @ 4.20GHz [OK]",
  "MEM: 65536KB EXTENDED OPFS BUFFER [OK]",
  "GFX: SHAPESHIFTER TOKEN COMPOSITOR [3 PROFILES LOADED]",
  "AUD: PROCEDURAL WEB-AUDIO DAC [STANDBY]",
  "CHAOS: GRAVITY CONTAINMENT FIELD [NOMINAL]",
  "BOOTING NYZ DESKTOP ENVIRONMENT...",
];

interface BiosBootProps {
  onComplete: () => void;
}

export function BiosBoot({ onComplete }: BiosBootProps) {
  const [visibleCount, setVisibleCount] = useState(1);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") onComplete();
    };
    window.addEventListener("keydown", onKeyDown);

    const timer = window.setInterval(() => {
      setVisibleCount((count) => {
        if (count >= BOOT_LINES.length) {
          window.clearInterval(timer);
          window.setTimeout(onComplete, 450);
          return count;
        }
        return count + 1;
      });
    }, 210);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearInterval(timer);
    };
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col justify-between overflow-y-auto bg-[#050608] p-4 font-mono text-xs text-emerald-400 sm:p-8"
    >
      <div className="space-y-1.5">
        <div className="mb-4 text-sm font-bold tracking-widest text-amber-400">
          █▄░█ █▄█ ▀█ // SYSTEM POST
        </div>
        {BOOT_LINES.slice(0, visibleCount).map((line) => (
          <div key={line}>{line}</div>
        ))}
        <span className="inline-block h-3.5 w-2 animate-pulse bg-emerald-400" />
      </div>
      <div className="text-[11px] text-zinc-500">
        PRESS [SPACE] OR TAP ANYWHERE TO SKIP POST SEQUENCE
      </div>
    </div>
  );
}
