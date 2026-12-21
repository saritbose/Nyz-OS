# NYZ // OS

> [!NOTE]
> **Sunday Evening Boredom Disclaimer:** This is a chaotic side project built with **Gemini Neon** and vibe-coded by me ([Sarit Bose](https://github.com/saritbose)) because I was way too bored on a Sunday evening and wanted to see how far an over-engineered Web OS could go. Built for fun, experimentation, and aesthetic chaos—not pretending I hand-wrote every line from scratch.

An over-engineered, zero-asset Web Operating System built with React, TypeScript, Tailwind CSS v4, Motion, and Zustand. Features a live CSS design-token shapeshifter, a persistent browser-native virtual file system (OPFS), procedural Web Audio synthesis, a 60fps 2D rigid-body chaos physics engine, and an autonomous desktop daemon.

**[Live Demo](https://nyz-os.vercel.app)** · **[Report a Bug](https://github.com/saritbose/nyz-os/issues)**

![Nyz OS Demo](./docs/demo.gif)

## Highlights

- **Shapeshifter Design Token Engine:** Hot-swap the entire OS live between **Hardware Minimalist** (Dieter Rams / Teenage Engineering), **Cyber-Brutalist Glass** (smoked glass + CRT scanlines), and **Y2K Neo-Retro** (beveled 3D chrome + pixel typography) with zero reloads.
- **Persistent Virtual File System (OPFS):** Built on the browser's Origin Private File System (`navigator.storage.getDirectory()`), so files and directories created in the terminal survive page refreshes at native speed.
- **Interactive Shell (`nyz://sh`) & Kernel Panic:** Supports `ls`, `cd`, `pwd`, `cat`, `mkdir`, `touch`, `echo >`, `rm`, `whoami`, `uptime`, `neofetch`, live OS control commands (`theme`, `open`, `gravity`, `daemon`), command history, and a cinematic BSOD meltdown on `sudo rm -rf /`.
- **Zero-Asset Procedural Web Audio Engine:** Synthesizes theme-specific mechanical UI clicks, boot chimes, panic sirens, collision thuds, and a continuous **NYZ-01 Focus Synth** (Brown Noise, Rain Texture, detuned Dual-Oscillator Drone, Pomodoro timer, and 60fps `AnalyserNode` oscilloscope) purely through the Web Audio API.
- **Live Theme & Sound Studio:** Customize accent colors, glass blur, corner radius, wallpaper FX (`grid`, `dots`, `scanlines`, `aurora`), and SFX pitch live—with shareable `.json` preset export and import.
- **Zero-Gravity Chaos Switch:** Flip the TopBar hazard breaker to detach every open window into a 60fps 2D rigid-body physics simulation (`1G Drop` or `0G Float`) with wall/dock bounces, window-to-window collisions, and grab-and-fling momentum while apps remain fully usable.
- **Snarky Desktop Daemon & Command Palette:** Autonomous pixel-art desktop daemon that reacts to themes, window count, chaos breaches, and user inactivity, paired with a Raycast-style `Ctrl+K` / `Cmd+K` launcher.
- **Fully Responsive Adaptive Shell:** Free-floating stackable windows on desktop and landscape tablets (`>= 768px`), adaptive full-height app sheets with 1-tap theme cycling and touch-draggable Chaos cards on mobile (`< 768px`).

---

## Architecture

Nyz separates presentation, window state, inter-process communication, storage, and physics into strict isolated modules so adding a new app does not couple to shell internals:

```text
┌─────────────────────────────────────────────────────────────┐
│                   PRESENTATION / SHELL                      │
│   TopBar · Dock · WindowFrame · CommandPalette · Daemon     │
├───────────────────┴────────────────┴────────────────────────┤
│             STATE & VIEWPORT LAYER (Zustand)                │
│   useWindowStore · useThemeStore · useChaosStore · Viewport │
├─────────────────────────────────────────────────────────────┤
│                    APP REGISTRY (Plugins)                   │
│       Terminal (nyz://sh) · Focus Synth · Theme Studio      │
├──────────────────────┬──────────────────┬───────────────────┤
│   KERNEL EVENT BUS   │   OPFS VFS DISK  │  2D CHAOS PHYSICS │
│   Typed Pub/Sub IPC  │  Persistent I/O  │  60fps AABB Loop  │
├──────────────────────┴──────────────────┴───────────────────┤
│           DESIGN TOKENS (CSS Vars) & WEB AUDIO DAC          │
│      Live data-theme / data-fx · Procedural SFX & Synth     │
└─────────────────────────────────────────────────────────────┘
```

### Key Engineering Decisions & Trade-offs

- **Zero-Re-Render 2D Physics (`MotionValue` + `requestAnimationFrame`):** Driving window coordinates through React state at 60fps would stall the main thread. Instead, `src/kernel/physics.ts` computes rigid-body positions and pushes them directly into `motion/react` `MotionValue`s inside `WindowFrame.tsx`, keeping React re-renders at zero during Chaos Mode.
- **Decoupled Kernel Event Bus (`src/kernel/eventBus.ts`):** The shell parser (`src/kernel/commands.ts`) has zero React or Zustand imports. Commands like `theme hw`, `open synth`, `gravity zero`, and `sudo rm -rf /` emit typed kernel events that the shell subscribes to cleanly.
- **Isolated Window Stacking Context:** Wrapping all desktop windows in a single `relative z-10` container lets windows freely elevate their internal `z-index` on focus without ever leaking above system overlays (`TopBar`, `Dock`, `CommandPalette`, or `KernelPanic`).
- **OPFS Over `localStorage`:** Using the browser's Origin Private File System gives true hierarchical directory/file semantics without stringifying giant JSON blobs on every write. _Trade-off:_ storage is local to the browser origin (abstracted inside `src/kernel/vfs.ts` so a cloud backend can be swapped in later).
- **Single Shared Viewport Subscription (`useSyncExternalStore`):** `src/hooks/useViewport.ts` maintains one global `resize`/`orientationchange` listener instead of attaching per-window resize listeners.

---

## Tech Stack

| Layer                | Technology                                                                          |
| :------------------- | :---------------------------------------------------------------------------------- |
| Framework & Language | React 19, TypeScript (strict), Vite                                                 |
| Styling & Theming    | Tailwind CSS v4 (`@tailwindcss/vite`), CSS Custom Properties                        |
| Motion & Physics     | `motion/react` (`MotionValue`, springs, drag controls), Custom 2D AABB Engine       |
| State Management     | Zustand                                                                             |
| Persistence & Audio  | Browser OPFS API, Native Web Audio API (`AnalyserNode`, oscillators, noise buffers) |
| Icons & Typography   | Lucide React, JetBrains Mono, Space Grotesk, Silkscreen                             |

---

## Shortcuts & Terminal Reference

### Keyboard Shortcuts

- **`Ctrl + K` / `Cmd + K`** — Open / close Command Palette
- **`Space` / `Enter` (or Tap)** — Skip BIOS POST boot screen
- **`Arrow Up` / `Arrow Down`** — Cycle terminal command history
- **`Esc`** — Dismiss Command Palette

### Selected `nyz://sh` Commands

```bash
help                    # List all available built-in commands
ls / cd / pwd / mkdir   # Navigate and manage OPFS directories
echo "hi" > note.txt    # Write persistent files to OPFS disk
cat welcome.txt         # Read file contents
theme hw | brutal | y2k # Live shapeshift OS architecture
open synth | studio     # Dispatch app launch over Kernel Event Bus
gravity on | zero | off # Trigger 1G gravity drop or 0G space float
daemon show|hide|roast  # Interact with the roaming desktop daemon
neofetch / whoami       # System telemetry and operator info
sudo rm -rf /           # Trigger Kernel Panic meltdown
```

---

## Local Development

**Prerequisites:** Node.js 18+ and npm.

```bash
# 1. Clone the repository
git clone [https://github.com/saritbose/nyz-os.git](https://github.com/saritbose/nyz-os.git)
cd nyz-os

# 2. Install dependencies
npm install

# 3. Start local dev server
npm run dev
```

### Verification Commands

```bash
npx tsc --noEmit   # Strict TypeScript type check
npm run lint       # ESLint check
npm run build      # Production bundle check (outputs to dist/)
npm run preview    # Preview production build locally
```

---

## Project Structure

```text
src/
├── apps/          # App plugins (TerminalApp, SynthApp, StudioApp, registry)
├── hooks/         # Shared viewport store (useViewport)
├── kernel/        # Pure TS core (vfs, commands, eventBus, audio, physics, types)
├── shell/         # OS chrome (BiosBoot, TopBar, Dock, WindowFrame, CommandPalette, Daemon, KernelPanic)
├── store/         # Zustand state slices (useWindowStore, useThemeStore, useChaosStore)
└── styles/        # Design tokens and wallpaper FX layers (themes.css)
```

---

## License

MIT — see [LICENSE](./LICENSE) for details. Built by [Sarit Bose](https://github.com/saritbose).
