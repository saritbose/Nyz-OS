import { useEffect, useRef, useState } from "react";
import { executeCommand } from "../kernel/commands";
import { vfs } from "../kernel/vfs";

interface HistoryLine {
  id: number;
  text: string;
  tone: "normal" | "prompt" | "error";
}

export function TerminalApp() {
  const [cwd, setCwd] = useState("/home/sarit");
  const [input, setInput] = useState("");
  const [ready, setReady] = useState(false);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [lines, setLines] = useState<HistoryLine[]>([
    {
      id: 1,
      text: "Nyz Kernel Shell v0.2.0 — Mounting OPFS virtual disk...",
      tone: "normal",
    },
  ]);

  const nextIdRef = useRef(2);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await vfs.init();
      if (cancelled) return;
      setReady(true);
      setLines([
        {
          id: nextIdRef.current++,
          text: "NYZ // SH v0.2.0 — OPFS Mounted at /",
          tone: "normal",
        },
        {
          id: nextIdRef.current++,
          text: 'Type "help", "ls", "cat welcome.txt", or "neofetch".',
          tone: "normal",
        },
      ]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;

    const command = input;
    setInput("");
    setHistoryIdx(-1);

    if (command.trim()) {
      setCmdHistory((prev) => [command, ...prev]);
    }

    const promptLine: HistoryLine = {
      id: nextIdRef.current++,
      text: `sarit@nyz:${cwd}$ ${command}`,
      tone: "prompt",
    };

    const result = await executeCommand(command, cwd);

    if (result.clear) {
      setLines([]);
      return;
    }

    if (result.nextCwd) {
      setCwd(result.nextCwd);
    }

    const outputLines: HistoryLine[] = result.output.map((text) => ({
      id: nextIdRef.current++,
      text,
      tone: result.isError ? "error" : "normal",
    }));

    setLines((prev) => [...prev, promptLine, ...outputLines]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const next = Math.min(historyIdx + 1, cmdHistory.length - 1);
      setHistoryIdx(next);
      setInput(cmdHistory[next]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput("");
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setInput(cmdHistory[next]);
      }
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex h-full cursor-text flex-col p-3 font-mono text-xs leading-relaxed select-text sm:p-3.5"
    >
      <div className="min-h-0 flex-1 space-y-1 overflow-x-auto overflow-y-auto whitespace-pre-wrap wrap-break-word">
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.tone === "error"
                ? "text-red-400"
                : line.tone === "prompt"
                  ? "font-semibold opacity-95"
                  : "opacity-80"
            }
          >
            {line.text}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-2 flex items-center gap-2 pt-2"
      >
        <span
          className="shrink-0 font-bold"
          style={{ color: "var(--nyz-accent)" }}
        >
          <span className="sm:hidden">~$</span>
          <span className="hidden sm:inline">sarit@nyz:{cwd}$</span>
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={!ready}
          autoFocus
          spellCheck={false}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-xs"
        />
      </form>
    </div>
  );
}
