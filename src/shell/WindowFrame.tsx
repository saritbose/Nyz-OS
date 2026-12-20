import { motion, useDragControls } from "motion/react";
import { Minus, Square, X } from "lucide-react";
import type { WindowInstance } from "../kernel/types";
import { useWindowStore } from "../store/useWindowStore";
import { renderAppBody } from "../apps/registry";

interface WindowFrameProps {
  win: WindowInstance;
}

export function WindowFrame({ win }: WindowFrameProps) {
  const dragControls = useDragControls();
  const {
    activeId,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximize,
    updatePosition,
  } = useWindowStore();

  if (win.isMinimized) return null;

  const isActive = activeId === win.id;

  return (
    <motion.section
      drag={!win.isMaximized}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      initial={{ opacity: 0, scale: 0.95, x: win.x, y: win.y }}
      animate={{
        opacity: 1,
        scale: 1,
        x: win.isMaximized ? 0 : win.x,
        y: win.isMaximized ? 36 : win.y,
        width: win.isMaximized ? "100vw" : win.width,
        height: win.isMaximized ? "calc(100vh - 36px)" : win.height,
      }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      onPointerDown={() => focusWindow(win.id)}
      onDragEnd={(_, info) => {
        const clampedX = Math.max(
          0,
          Math.min(window.innerWidth - 160, win.x + info.offset.x),
        );
        const clampedY = Math.max(
          36,
          Math.min(window.innerHeight - 100, win.y + info.offset.y),
        );
        updatePosition(win.id, clampedX, clampedY);
      }}
      style={{ zIndex: win.zIndex }}
      className={`nyz-panel absolute top-0 left-0 flex flex-col overflow-hidden ${
        isActive ? "ring-1 ring-(--nyz-accent)" : "opacity-95"
      }`}
    >
      <header
        onPointerDown={(e) => {
          focusWindow(win.id);
          if (!win.isMaximized) dragControls.start(e);
        }}
        onDoubleClick={() => toggleMaximize(win.id)}
        className="nyz-titlebar flex h-9 shrink-0 cursor-grab items-center justify-between px-3 active:cursor-grabbing"
      >
        <span className="nyz-display truncate text-xs font-semibold tracking-wide">
          {win.title}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Minimize"
            onClick={(e) => {
              e.stopPropagation();
              minimizeWindow(win.id);
            }}
            className="flex h-5 w-5 items-center justify-center rounded-sm hover:opacity-75"
          >
            <Minus size={12} />
          </button>
          <button
            type="button"
            aria-label="Maximize"
            onClick={(e) => {
              e.stopPropagation();
              toggleMaximize(win.id);
            }}
            className="flex h-5 w-5 items-center justify-center rounded-sm hover:opacity-75"
          >
            <Square size={11} />
          </button>
          <button
            type="button"
            aria-label="Close"
            onClick={(e) => {
              e.stopPropagation();
              closeWindow(win.id);
            }}
            className="flex h-5 w-5 items-center justify-center rounded-sm hover:text-(--nyz-accent)"
          >
            <X size={13} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-auto">{renderAppBody(win.appId)}</div>
    </motion.section>
  );
}
