import type { AppId, ThemeId } from "./types";
import { kernelBus } from "./eventBus";
import { resolvePath, vfs } from "./vfs";

export interface CommandResult {
  output: string[];
  nextCwd?: string;
  clear?: boolean;
  isError?: boolean;
}

const VALID_THEMES: ThemeId[] = ["hardware", "brutalist", "retro"];
const VALID_APPS: AppId[] = ["terminal", "synth", "studio"];
const BOOT_TIME = Date.now();

function tokenize(input: string): string[] {
  const matches = input.match(/"[^"]*"|'[^']*'|[^\s]+/g) ?? [];
  return matches.map((token) => token.replace(/^['"]|['"]$/g, ""));
}

export async function executeCommand(
  rawInput: string,
  cwd: string,
): Promise<CommandResult> {
  const trimmed = rawInput.trim();
  if (!trimmed) return { output: [] };

  // Trigger Kernel Panic on destructive root wipe
  if (/^(sudo\s+)?rm\s+(-rf|-fr|-r\s+-f)\s+\/(\s|$)/.test(trimmed)) {
    kernelBus.emit("kernel:panic", {
      reason: "CRITICAL_VFS_CORRUPTION: Root inode tree unlinked by user",
      command: trimmed,
    });
    return {
      output: ["[FATAL] Unmounting / ... goodbye."],
      isError: true,
    };
  }

  // Handle simple output redirection: echo "hello" > file.txt
  const redirectIndex = trimmed.indexOf(">");
  if (redirectIndex !== -1 && trimmed.startsWith("echo ")) {
    const left = trimmed
      .slice(5, redirectIndex)
      .trim()
      .replace(/^['"]|['"]$/g, "");
    const target = trimmed.slice(redirectIndex + 1).trim();
    if (!target) {
      return {
        output: ["sh: syntax error near unexpected token `newline`"],
        isError: true,
      };
    }
    const fullPath = resolvePath(cwd, target);
    await vfs.writeFile(fullPath, left + "\n");
    return { output: [] };
  }

  const [cmd, ...args] = tokenize(trimmed);

  try {
    switch (cmd) {
      case "help":
        return {
          output: [
            "NYZ // SH BUILT-IN COMMANDS:",
            "  ls [dir]               List files on OPFS disk",
            "  cd [dir]               Change directory (~ or /home/sarit)",
            "  pwd                    Print current working directory",
            "  cat <file>             Read file contents",
            "  mkdir <dir>            Create directory",
            "  touch <file>           Create empty file",
            "  echo <text> [> file]   Print text or write to a file",
            "  rm <target>            Delete file or directory",
            "  theme <hw|brutal|y2k>  Shapeshift OS theme live",
            "  open <synth|studio>    Launch an OS app via Event Bus",
            "  neofetch               Display Nyz system telemetry",
            "  clear                  Clear terminal buffer",
            "  whoami                 Show operator profile",
            "  uptime                 Show Nyz OS session uptime",
            "  gravity <on|zero|off>  Toggle 2D window physics chaos",
            "  daemon <show|hide|roast> Control the desktop daemon",
          ],
        };

      case "clear":
        return { output: [], clear: true };

      case "pwd":
        return { output: [cwd] };

      case "ls": {
        const target = args[0] ? resolvePath(cwd, args[0]) : cwd;
        const entries = await vfs.list(target);
        if (entries.length === 0) return { output: ["(empty)"] };
        return {
          output: [
            entries
              .map((e) => (e.kind === "directory" ? `${e.name}/` : e.name))
              .join("   "),
          ],
        };
      }

      case "cd": {
        const rawTarget = args[0] ?? "/home/sarit";
        const target =
          rawTarget === "~" ? "/home/sarit" : resolvePath(cwd, rawTarget);
        const isDir = await vfs.isDirectory(target);
        if (!isDir) {
          return {
            output: [`cd: no such directory: ${rawTarget}`],
            isError: true,
          };
        }
        return { output: [], nextCwd: target };
      }

      case "mkdir": {
        if (!args[0])
          return { output: ["mkdir: missing operand"], isError: true };
        await vfs.mkdir(resolvePath(cwd, args[0]));
        return { output: [] };
      }

      case "touch": {
        if (!args[0])
          return { output: ["touch: missing file operand"], isError: true };
        const fullPath = resolvePath(cwd, args[0]);
        if (!(await vfs.exists(fullPath))) {
          await vfs.writeFile(fullPath, "");
        }
        return { output: [] };
      }

      case "cat": {
        if (!args[0])
          return { output: ["cat: missing file operand"], isError: true };
        const content = await vfs.readFile(resolvePath(cwd, args[0]));
        return { output: content.split("\n") };
      }

      case "echo":
        return { output: [args.join(" ")] };

      case "rm": {
        if (!args[0]) return { output: ["rm: missing operand"], isError: true };
        await vfs.remove(resolvePath(cwd, args[0]));
        return { output: [] };
      }

      case "theme": {
        const aliasMap: Record<string, ThemeId> = {
          hw: "hardware",
          hardware: "hardware",
          brutal: "brutalist",
          brutalist: "brutalist",
          y2k: "retro",
          retro: "retro",
        };
        const resolved = aliasMap[args[0]?.toLowerCase() ?? ""];
        if (!resolved || !VALID_THEMES.includes(resolved)) {
          return {
            output: ["Usage: theme <hardware | brutalist | retro>"],
            isError: true,
          };
        }
        kernelBus.emit("theme:set", { theme: resolved });
        return {
          output: [`[KERNEL] Shapeshifted compositor to "${resolved}".`],
        };
      }

      case "open": {
        const appId = args[0]?.toLowerCase() as AppId;
        if (!VALID_APPS.includes(appId)) {
          return {
            output: ["Usage: open <terminal | synth | studio>"],
            isError: true,
          };
        }
        kernelBus.emit("app:open", { appId });
        return {
          output: [`[KERNEL] Dispatched launch signal for "${appId}".`],
        };
      }

      case "whoami":
        return {
          output: [
            "sarit — root@nyz",
            "Role:   Full-Stack Builder & B.Tech CSE (AIML)",
            "GitHub: https://github.com/saritbose",
          ],
        };

      case "uptime": {
        const totalSeconds = Math.floor((Date.now() - BOOT_TIME) / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        const pad = (n: number) => String(n).padStart(2, "0");
        return {
          output: [
            `up ${pad(hours)}:${pad(minutes)}:${pad(seconds)} (${totalSeconds}s)`,
          ],
        };
      }
      case "chaos":
      case "gravity": {
        const sub = args[0]?.toLowerCase() ?? "on";
        if (sub === "off" || sub === "normal") {
          kernelBus.emit("chaos:set", { enabled: false });
          return { output: ["[KERNEL] Gravity containment restored."] };
        }
        if (sub === "zero" || sub === "0g" || sub === "float") {
          kernelBus.emit("chaos:set", { enabled: true, mode: "zero-g" });
          return {
            output: [
              "[KERNEL] ZERO-GRAVITY FIELD ENGAGED. Grab & fling windows!",
            ],
          };
        }
        kernelBus.emit("chaos:set", { enabled: true, mode: "earth" });
        return {
          output: ["[KERNEL] CONTAINMENT BREACH: 2D gravity physics active."],
        };
      }

      case "daemon": {
        const sub = args[0]?.toLowerCase() ?? "roast";
        if (sub === "hide" || sub === "off") {
          kernelBus.emit("daemon:visible", { visible: false });
          return { output: ["[DAEMON] Fine. Going back to /dev/null."] };
        }
        if (sub === "show" || sub === "on") {
          kernelBus.emit("daemon:visible", { visible: true });
          kernelBus.emit("daemon:say", {
            text: "Missed me already?",
            mood: "smug",
          });
          return { output: ["[DAEMON] Respawned at desktop floor."] };
        }
        kernelBus.emit("daemon:visible", { visible: true });
        kernelBus.emit("daemon:say", {
          text: "Running `daemon roast` instead of fixing your bugs? Bold.",
          mood: "annoyed",
        });
        return { output: ["[DAEMON] Dispatched attitude packet."] };
      }

      case "neofetch": {
        const currentTheme =
          document.documentElement.dataset.theme ?? "brutalist";
        return {
          output: [
            "  █▄░█ █▄█ ▀█     sarit@nyz",
            "  █░▀█ ░█░ █▄     -----------------",
            `  OS:             Nyz Web OS v0.2.0`,
            `  Kernel:         OPFS + EventBus IPC`,
            `  Theme Profile:  ${currentTheme}`,
            `  Resolution:     ${window.innerWidth}x${window.innerHeight}`,
            `  Shell:          nyz-sh`,
            `  GitHub:         github.com/saritbose/nyz-os`,
          ],
        };
      }

      default:
        return {
          output: [
            `nyz-sh: command not found: ${cmd}. Type "help" for commands.`,
          ],
          isError: true,
        };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { output: [`${cmd}: ${message}`], isError: true };
  }
}
