import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, VolumeX } from "lucide-react";
import { soundEngine, type SynthParams } from "../kernel/audio";

const DRONE_NOTES = [
  { label: "C2", freq: 65.41 },
  { label: "D2", freq: 73.42 },
  { label: "F2", freq: 87.31 },
  { label: "G2", freq: 98.0 },
  { label: "C3", freq: 130.81 },
];

export function SynthApp() {
  const [params, setParams] = useState<SynthParams>(() =>
    soundEngine.getSynthParams(),
  );
  const [pomoMode, setPomoMode] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 60fps Live Oscilloscope
  useEffect(() => {
    let rafId = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const { width, height } = canvas;
          ctx.clearRect(0, 0, width, height);

          // Center guide line
          ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, height / 2);
          ctx.lineTo(width, height / 2);
          ctx.stroke();

          const accent =
            getComputedStyle(document.documentElement)
              .getPropertyValue("--nyz-accent")
              .trim() || "#f59e0b";
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.beginPath();

          const analyser = soundEngine.getAnalyser();
          if (analyser) {
            const data = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteTimeDomainData(data);
            const slice = width / data.length;
            let x = 0;
            for (let i = 0; i < data.length; i++) {
              const v = data[i] / 128.0;
              const y = (v * height) / 2;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
              x += slice;
            }
          } else {
            ctx.moveTo(0, height / 2);
            ctx.lineTo(width, height / 2);
          }
          ctx.stroke();
        }
      }
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Pomodoro Timer
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          soundEngine.playBootChime();
          const nextMode = pomoMode === "focus" ? "break" : "focus";
          setPomoMode(nextMode);
          setRunning(false);
          return nextMode === "focus" ? 25 * 60 : 5 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, pomoMode]);

  const update = (patch: Partial<SynthParams>) => {
    setParams(soundEngine.updateSynth(patch));
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="flex h-full flex-col gap-3.5 p-3 text-xs sm:p-4">
      {/* Live Oscilloscope */}
      <div className="relative shrink-0 overflow-hidden border border-current/20 bg-black/85 p-1">
        <canvas
          ref={canvasRef}
          width={420}
          height={74}
          className="h-18.5 w-full"
        />
        <span className="nyz-display pointer-events-none absolute top-1.5 left-2 text-[10px] tracking-widest text-white/60">
          NYZ-01 // LIVE DAC SCOPE
        </span>
      </div>

      {/* Sound Generators */}
      <div className="space-y-3 sm:space-y-2.5">
        <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="flex items-center justify-between sm:w-28 sm:shrink-0">
            <span className="font-semibold">BROWN NOISE</span>
            <span className="tabular-nums opacity-75 sm:hidden">
              {Math.round(params.brownVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={params.brownVolume}
            onChange={(e) => update({ brownVolume: Number(e.target.value) })}
            className="nyz-slider w-full sm:flex-1"
          />
          <span className="hidden w-9 text-right tabular-nums opacity-75 sm:inline">
            {Math.round(params.brownVolume * 100)}%
          </span>
        </label>

        <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="flex items-center justify-between sm:w-28 sm:shrink-0">
            <span className="font-semibold">RAIN TEXTURE</span>
            <span className="tabular-nums opacity-75 sm:hidden">
              {Math.round(params.rainVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={params.rainVolume}
            onChange={(e) => update({ rainVolume: Number(e.target.value) })}
            className="nyz-slider w-full sm:flex-1"
          />
          <span className="hidden w-9 text-right tabular-nums opacity-75 sm:inline">
            {Math.round(params.rainVolume * 100)}%
          </span>
        </label>

        <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="flex items-center justify-between sm:w-28 sm:shrink-0">
            <span className="font-semibold">AMBIENT DRONE</span>
            <span className="tabular-nums opacity-75 sm:hidden">
              {Math.round(params.droneVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={params.droneVolume}
            onChange={(e) => update({ droneVolume: Number(e.target.value) })}
            className="nyz-slider w-full sm:flex-1"
          />
          <span className="hidden w-9 text-right tabular-nums opacity-75 sm:inline">
            {Math.round(params.droneVolume * 100)}%
          </span>
        </label>

        <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="flex items-center justify-between sm:w-28 sm:shrink-0">
            <span className="opacity-75">FILTER CUTOFF</span>
            <span className="tabular-nums opacity-75 sm:hidden">
              {params.droneCutoff}Hz
            </span>
          </div>
          <input
            type="range"
            min={120}
            max={1800}
            step={20}
            value={params.droneCutoff}
            onChange={(e) => update({ droneCutoff: Number(e.target.value) })}
            className="nyz-slider w-full sm:flex-1"
          />
          <span className="hidden w-12 text-right tabular-nums opacity-75 sm:inline">
            {params.droneCutoff}Hz
          </span>
        </label>
      </div>

      {/* Root Note Selector + Kill Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {DRONE_NOTES.map((note) => {
            const active = Math.abs(params.droneFreq - note.freq) < 0.5;
            return (
              <button
                key={note.label}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  update({ droneFreq: note.freq });
                }}
                className="nyz-btn cursor-pointer px-2.5 py-1.5 text-[11px] font-bold sm:px-2 sm:py-1"
                style={
                  active
                    ? { background: "var(--nyz-accent)", color: "#ffffff" }
                    : undefined
                }
              >
                {note.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setParams(soundEngine.stopAllSynth());
          }}
          className="nyz-btn flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold sm:py-1"
        >
          <VolumeX size={12} />
          KILL ALL
        </button>
      </div>

      {/* Pomodoro Strip */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-3">
        <div>
          <div className="text-[10px] tracking-wider uppercase opacity-65">
            {pomoMode === "focus" ? "DEEP FOCUS" : "RECHARGE BREAK"}
          </div>
          <div className="nyz-display text-lg font-bold tabular-nums">
            {mins}:{secs}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setRunning((r) => !r);
            }}
            className="nyz-btn flex cursor-pointer items-center gap-1 px-3 py-1.5 font-semibold"
          >
            {running ? <Pause size={12} /> : <Play size={12} />}
            {running ? "PAUSE" : "START"}
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setRunning(false);
              setSecondsLeft(pomoMode === "focus" ? 25 * 60 : 5 * 60);
            }}
            className="nyz-btn cursor-pointer p-2 sm:p-1.5"
            aria-label="Reset timer"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
