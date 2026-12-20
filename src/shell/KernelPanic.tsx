import { motion } from "motion/react";
import { kernelBus } from "../kernel/eventBus";
import { useEffect } from "react";
import { soundEngine } from "../kernel/audio";

interface KernelPanicProps {
  reason: string;
  command: string;
}

const HEX_DUMP = [
  "0x00007FF8A410: DEAD BEEF 0000 0000  F00D CAFE 1337 C0DE",
  "0x00007FF8A420: 4E59 5A5F 4B45 524E  454C 5F48 414C 5421",
  "0x00007FF8A430: ERR_OPFS_ROOT_GONE   INODE_TABLE=NULL",
  "0x00007FF8A440: STACK_TRACE: vfs.ts:112 -> commands.ts:28 -> App.tsx:19",
];

export function KernelPanic({ reason, command }: KernelPanicProps) {
  useEffect(() => {
    soundEngine.playPanicAlarm();
  }, []);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{
        opacity: 1,
        x: [0, -10, 10, -6, 6, 0],
      }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-50 flex flex-col justify-between gap-6 overflow-y-auto bg-[#0b1b6b] p-4 font-mono text-white select-none sm:p-8"
    >
      <div className="max-w-2xl space-y-5">
        <div className="inline-block bg-white px-3 py-1 text-sm font-bold tracking-widest text-[#0b1b6b]">
          NYZ // KERNEL PANIC — FATAL EXCEPTION 0x000000EF
        </div>

        <p className="text-sm leading-relaxed text-blue-100">
          Your system encountered an unrecoverable user-inflicted catastrophe
          and has been halted to prevent further damage to your ego.
        </p>

        <div className="space-y-1 border border-blue-300/30 bg-black/30 p-3 text-xs wrap-break-word sm:p-4">
          <div className="text-amber-300">TRIGGER: {command}</div>
          <div className="text-red-300">REASON: {reason}</div>
          <div className="mt-3 space-y-0.5 text-blue-200/80">
            {HEX_DUMP.map((row) => (
              <div key={row}>{row}</div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => kernelBus.emit("system:reboot", undefined)}
          className="cursor-pointer border-2 border-white bg-white px-5 py-2.5 text-xs font-bold tracking-wider text-[#0b1b6b] transition hover:bg-transparent hover:text-white"
        >
          REINSTALL NYZ OS &amp; REBOOT
        </button>
      </div>

      <div className="text-[11px] text-blue-200/70">
        NYZ-SH CRASH HANDLER // COLLECTING ZERO TELEMETRY BECAUSE EVERYTHING IS
        ON FIRE
      </div>
    </motion.div>
  );
}
