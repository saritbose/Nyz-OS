import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { DaemonMood, ThemeId } from "../kernel/types";
import { useChaosStore } from "../store/useChaosStore";
import { useThemeStore } from "../store/useThemeStore";
import { useWindowStore } from "../store/useWindowStore";
import { kernelBus } from "../kernel/eventBus";
import { soundEngine } from "../kernel/audio";

const POKE_QUIPS = [
  "Do not poke the kernel daemon.",
  "I have root access. Keep clicking and see what happens.",
  'Is this what you call "shipping production code"?',
  "Zero bugs detected. Except the one holding the mouse.",
  "Stop fidgeting and open the terminal.",
  "Your GPU fans are judging you right now.",
  "Bro are you for real",
  "Sarit are you still thinking about rimjhim ?? :)",
];

const THEME_QUIPS: Record<ThemeId, string> = {
  hardware: "Oh look, someone just discovered Dieter Rams.",
  brutalist: "Smoked glass and scanlines. Very mysterious.",
  retro: "1998 called. It wants its 3D bevels back.",
};

function DaemonSprite({ mood, facing }: { mood: DaemonMood; facing: 1 | -1 }) {
  return (
    <svg
      width="44"
      height="36"
      viewBox="0 0 11 9"
      shapeRendering="crispEdges"
      style={{ transform: `scaleX(${facing})` }}
      className="drop-shadow-md"
    >
      {/* Antenna */}
      <rect x="5" y="0" width="1" height="1" fill="var(--nyz-accent)" />
      {/* Body silhouette */}
      <rect x="2" y="1" width="7" height="1" fill="var(--nyz-text)" />
      <rect x="1" y="2" width="9" height="5" fill="var(--nyz-text)" />
      <rect x="2" y="7" width="2" height="2" fill="var(--nyz-text)" />
      <rect x="7" y="7" width="2" height="2" fill="var(--nyz-text)" />

      {/* Face screen cutout */}
      <rect x="2" y="3" width="7" height="3" fill="#0b0d12" />

      {/* Eyes by mood */}
      {mood === "sleeping" && (
        <>
          <rect x="3" y="4" width="2" height="1" fill="#64748b" />
          <rect x="6" y="4" width="2" height="1" fill="#64748b" />
        </>
      )}
      {mood === "panicking" && (
        <>
          <rect x="3" y="3" width="2" height="2" fill="#facc15" />
          <rect x="6" y="3" width="2" height="2" fill="#facc15" />
          <rect x="5" y="5" width="1" height="1" fill="#ef4444" />
        </>
      )}
      {mood === "annoyed" && (
        <>
          <rect x="3" y="4" width="2" height="1" fill="#ef4444" />
          <rect x="6" y="4" width="2" height="1" fill="#ef4444" />
        </>
      )}
      {(mood === "idle" || mood === "smug") && (
        <>
          <rect x="3" y="4" width="1" height="1" fill="var(--nyz-accent)" />
          <rect x="7" y="4" width="1" height="1" fill="var(--nyz-accent)" />
          {mood === "smug" && (
            <rect x="5" y="5" width="2" height="1" fill="var(--nyz-accent)" />
          )}
        </>
      )}
    </svg>
  );
}

export function DesktopDaemon() {
  const visible = useChaosStore((s) => s.daemonVisible);
  const chaosEnabled = useChaosStore((s) => s.chaosEnabled);

  const [x, setX] = useState(110);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [mood, setMood] = useState<DaemonMood>("idle");
  const [speech, setSpeech] = useState<string | null>(
    "nyz-daemon online. Watching your cursor.",
  );

  const speechTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const quipIdxRef = useRef(0);
  const sleepingRef = useRef(false);

  const say = useCallback(
    (text: string, nextMood: DaemonMood = "smug", durationMs = 4200) => {
      setSpeech(text);
      setMood(nextMood);
      sleepingRef.current = nextMood === "sleeping";

      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      speechTimerRef.current = window.setTimeout(() => {
        setSpeech(null);
        setMood((curr) => (curr === "sleeping" ? "sleeping" : "idle"));
      }, durationMs);
    },
    [],
  );

  // Autonomous roaming loop along the bottom edge
  useEffect(() => {
    if (!visible) return;
    const stepMs = chaosEnabled ? 650 : 2800;

    const timer = window.setInterval(() => {
      if (sleepingRef.current && !chaosEnabled) return;

      const maxX = Math.max(120, window.innerWidth - 110);
      setX((prev) => {
        const delta = (Math.random() - 0.5) * (chaosEnabled ? 340 : 210);
        const next = Math.max(36, Math.min(maxX, prev + delta));
        setFacing(next >= prev ? 1 : -1);
        return next;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [visible, chaosEnabled]);

  // Idle sleep detector (falls asleep after 25s of inactivity)
  useEffect(() => {
    if (!visible) return;

    const resetIdle = () => {
      if (sleepingRef.current) {
        sleepingRef.current = false;
        say(
          "Oh, you are back. Thought you finally went to touch grass.",
          "annoyed",
          3600,
        );
      }
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        sleepingRef.current = true;
        setMood("sleeping");
        setSpeech("zZz... zero productivity detected...");
      }, 25000);
    };

    resetIdle();
    window.addEventListener("pointerdown", resetIdle);
    window.addEventListener("keydown", resetIdle);
    return () => {
      window.removeEventListener("pointerdown", resetIdle);
      window.removeEventListener("keydown", resetIdle);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, [visible, say]);

  // Live OS event subscriptions (themes, chaos mode, window spam, terminal roasts)
  useEffect(() => {
    const offTheme = useThemeStore.subscribe((state, prev) => {
      if (state.theme !== prev.theme) {
        say(THEME_QUIPS[state.theme], "smug");
      }
    });

    const offChaos = useChaosStore.subscribe((state, prev) => {
      if (state.chaosEnabled !== prev.chaosEnabled) {
        if (state.chaosEnabled) {
          say(
            "WHO FLIPPED THE GRAVITY BREAKER?! MY CONTAINMENT FIELD!",
            "panicking",
            5200,
          );
        } else {
          say(
            "Gravity restored. Please never touch yellow switches again.",
            "annoyed",
            3800,
          );
        }
      } else if (state.chaosEnabled && state.gravityMode !== prev.gravityMode) {
        say(
          state.gravityMode === "zero-g"
            ? "Zero-G engaged. Hope you bolted your terminal down."
            : "1G slam engaged. Rip your dock.",
          "panicking",
          3600,
        );
      }
    });

    const offWindows = useWindowStore.subscribe((state, prev) => {
      if (state.windows.length >= 3 && prev.windows.length < 3) {
        say(
          "Three windows open and still pretending this is productive.",
          "smug",
        );
      }
    });

    const offSay = kernelBus.on("daemon:say", ({ text, mood: m }) => {
      soundEngine.playDaemonChirp();
      say(text, m ?? "smug");
    });

    return () => {
      offTheme();
      offChaos();
      offWindows();
      offSay();
    };
  }, [say]);

  if (!visible) return null;

  const handlePoke = () => {
    soundEngine.playDaemonChirp();
    const line = POKE_QUIPS[quipIdxRef.current % POKE_QUIPS.length];
    quipIdxRef.current += 1;
    say(line, chaosEnabled ? "panicking" : "annoyed");
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30">
      <motion.div
        animate={{ x, y: chaosEnabled ? [0, -10, 0] : [0, -3, 0] }}
        transition={{
          x: {
            type: "spring",
            stiffness: chaosEnabled ? 180 : 90,
            damping: 18,
          },
          y: {
            repeat: Infinity,
            duration: chaosEnabled ? 0.35 : 1.6,
            ease: "easeInOut",
          },
        }}
        className="relative inline-flex flex-col items-center"
      >
        <AnimatePresence>
          {speech && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.95 }}
              className="nyz-panel mb-2 max-w-56 px-2.5 py-1.5 text-center text-[11px] leading-snug font-medium"
            >
              {speech}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={handlePoke}
          title="Poke Nyz Daemon"
          className="pointer-events-auto cursor-pointer bg-transparent p-1 transition-transform hover:scale-110 active:scale-95"
        >
          <DaemonSprite mood={mood} facing={facing} />
        </button>
      </motion.div>
    </div>
  );
}
