import { useEffect } from "react";
import { animate, motion, useDragControls, useMotionValue } from "motion/react";
import { Minus, Square, X } from "lucide-react";
import type { WindowInstance } from "../kernel/types";
import { useWindowStore } from "../store/useWindowStore";
import { useChaosStore } from "../store/useChaosStore";
import { chaosPhysics } from "../kernel/physics";
import { renderAppBody } from "../apps/registry";

interface WindowFrameProps {
  win: WindowInstance;
}

const SPRING = { type: "spring" as const, stiffness: 420, damping: 34 };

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
  const chaosEnabled = useChaosStore((s) => s.chaosEnabled);

  const mvX = useMotionValue(win.x);
  const mvY = useMotionValue(win.y);
  const mvRotate = useMotionValue(0);

  // Sync normal layout OR smoothly fly back upright when Chaos turns OFF
  useEffect(() => {
    if (chaosEnabled || win.isMinimized) return;

    const targetX = win.isMaximized ? 0 : win.x;
    const targetY = win.isMaximized ? 36 : win.y;

    const ax = animate(mvX, targetX, SPRING);
    const ay = animate(mvY, targetY, SPRING);
    const ar = animate(mvRotate, 0, SPRING);

    return () => {
      ax.stop();
      ay.stop();
      ar.stop();
    };
  }, [
    win.x,
    win.y,
    win.isMaximized,
    win.isMinimized,
    chaosEnabled,
    mvX,
    mvY,
    mvRotate,
  ]);

  // Register this window as a 2D rigid body while Chaos Mode is ON
  useEffect(() => {
    if (!chaosEnabled || win.isMinimized) return;

    mvX.stop();
    mvY.stop();
    mvRotate.stop();

    chaosPhysics.register({
      id: win.id,
      x: mvX.get(),
      y: mvY.get(),
      width: win.width,
      height: win.height,
      onFrame: (x, y, rotation) => {
        mvX.set(x);
        mvY.set(y);
        mvRotate.set(rotation);
      },
    });

    return () => {
      chaosPhysics.unregister(win.id);
    };
  }, [
    chaosEnabled,
    win.id,
    win.width,
    win.height,
    win.isMinimized,
    mvX,
    mvY,
    mvRotate,
  ]);

  if (win.isMinimized) return null;

  const isActive = activeId === win.id;

  return (
    <motion.section
      drag={!win.isMaximized}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{
        opacity: 1,
        scale: 1,
        width: win.isMaximized ? "100vw" : win.width,
        height: win.isMaximized ? "calc(100vh - 36px)" : win.height,
      }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={SPRING}
      onPointerDown={() => focusWindow(win.id)}
      onDragStart={() => {
        if (chaosEnabled) {
          chaosPhysics.setDragging(win.id, true);
        }
      }}
      onDragEnd={(_, info) => {
        if (chaosEnabled) {
          chaosPhysics.releaseDrag(
            win.id,
            mvX.get(),
            mvY.get(),
            info.velocity.x,
            info.velocity.y,
          );
          return;
        }

        const clampedX = Math.max(
          0,
          Math.min(window.innerWidth - 160, mvX.get()),
        );
        const clampedY = Math.max(
          36,
          Math.min(window.innerHeight - 100, mvY.get()),
        );
        updatePosition(win.id, clampedX, clampedY);
      }}
      style={{
        x: mvX,
        y: mvY,
        rotate: mvRotate,
        zIndex: win.zIndex,
      }}
      className={`nyz-panel absolute top-0 left-0 flex flex-col overflow-hidden ${
        isActive ? "ring-1 ring-(--nyz-accent)" : "opacity-95"
      }`}
    >
      <header
        onPointerDown={(e) => {
          focusWindow(win.id);
          if (!win.isMaximized) dragControls.start(e);
        }}
        onDoubleClick={() => {
          if (!chaosEnabled) toggleMaximize(win.id);
        }}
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
            className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-sm hover:opacity-75"
          >
            <Minus size={12} />
          </button>
          <button
            type="button"
            aria-label="Maximize"
            disabled={chaosEnabled}
            onClick={(e) => {
              e.stopPropagation();
              toggleMaximize(win.id);
            }}
            className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-sm hover:opacity-75 disabled:opacity-30"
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
            className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-sm hover:text-(--nyz-accent)"
          >
            <X size={13} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-auto">{renderAppBody(win.appId)}</div>
    </motion.section>
  );
}
