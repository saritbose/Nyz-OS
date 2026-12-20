import { useEffect } from "react";
import { animate, motion, useDragControls, useMotionValue } from "motion/react";
import { Minus, Square, X } from "lucide-react";
import type { WindowInstance } from "../kernel/types";
import { useWindowStore } from "../store/useWindowStore";
import { useChaosStore } from "../store/useChaosStore";
import { useViewport } from "../hooks/useViewport";
import { chaosPhysics } from "../kernel/physics";
import { renderAppBody } from "../apps/registry";

interface WindowFrameProps {
  win: WindowInstance;
}

const SPRING = { type: "spring" as const, stiffness: 420, damping: 34 };

export function WindowFrame({ win }: WindowFrameProps) {
  const dragControls = useDragControls();
  const viewport = useViewport();
  const {
    activeId,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximize,
    updatePosition,
  } = useWindowStore();
  const chaosEnabled = useChaosStore((s) => s.chaosEnabled);

  const {
    width: vw,
    height: vh,
    isMobile,
    topBarHeight,
    dockReserve,
  } = viewport;

  // Compute responsive dimensions for every device & mode
  const effectiveWidth = chaosEnabled
    ? isMobile
      ? Math.min(win.width, Math.max(250, Math.round(vw * 0.84)))
      : Math.min(win.width, vw - 24)
    : isMobile
      ? Math.max(260, vw - 16)
      : win.isMaximized
        ? vw
        : Math.min(win.width, vw - 24);

  const effectiveHeight = chaosEnabled
    ? isMobile
      ? Math.min(win.height, Math.max(240, Math.round(vh * 0.48)))
      : Math.min(
          win.height,
          Math.max(260, vh - topBarHeight - dockReserve - 20),
        )
    : isMobile
      ? Math.max(240, vh - topBarHeight - dockReserve - 12)
      : win.isMaximized
        ? vh - topBarHeight
        : Math.min(
            win.height,
            Math.max(260, vh - topBarHeight - dockReserve - 16),
          );

  const targetX = isMobile
    ? 8
    : win.isMaximized
      ? 0
      : Math.max(8, Math.min(Math.max(8, vw - effectiveWidth - 8), win.x));

  const targetY = isMobile
    ? topBarHeight + 6
    : win.isMaximized
      ? topBarHeight
      : Math.max(
          topBarHeight + 4,
          Math.min(Math.max(topBarHeight + 4, vh - dockReserve - 80), win.y),
        );

  const canDrag = chaosEnabled || (!isMobile && !win.isMaximized);

  const mvX = useMotionValue(targetX);
  const mvY = useMotionValue(targetY);
  const mvRotate = useMotionValue(0);

  // Sync normal layout OR smoothly fly upright when Chaos turns OFF
  useEffect(() => {
    if (chaosEnabled || win.isMinimized) return;

    const ax = animate(mvX, targetX, SPRING);
    const ay = animate(mvY, targetY, SPRING);
    const ar = animate(mvRotate, 0, SPRING);

    return () => {
      ax.stop();
      ay.stop();
      ar.stop();
    };
  }, [targetX, targetY, win.isMinimized, chaosEnabled, mvX, mvY, mvRotate]);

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
      width: effectiveWidth,
      height: effectiveHeight,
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
    effectiveWidth,
    effectiveHeight,
    win.isMinimized,
    mvX,
    mvY,
    mvRotate,
  ]);

  if (win.isMinimized) return null;

  const isActive = activeId === win.id;

  return (
    <motion.section
      drag={canDrag}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{
        opacity: 1,
        scale: 1,
        width: effectiveWidth,
        height: effectiveHeight,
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
          8,
          Math.min(Math.max(8, vw - effectiveWidth - 8), mvX.get()),
        );
        const clampedY = Math.max(
          topBarHeight + 4,
          Math.min(
            Math.max(topBarHeight + 4, vh - dockReserve - 80),
            mvY.get(),
          ),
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
          if (canDrag) dragControls.start(e);
        }}
        onDoubleClick={() => {
          if (!chaosEnabled && !isMobile) toggleMaximize(win.id);
        }}
        className={`nyz-titlebar flex h-10 shrink-0 touch-none items-center justify-between px-3 sm:h-9 ${
          canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-default"
        }`}
      >
        <span className="nyz-display truncate pr-2 text-xs font-semibold tracking-wide">
          {win.title}
        </span>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            aria-label="Minimize"
            onClick={(e) => {
              e.stopPropagation();
              minimizeWindow(win.id);
            }}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm hover:opacity-75 sm:h-5 sm:w-5"
          >
            <Minus size={13} />
          </button>
          {!isMobile && (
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
          )}
          <button
            type="button"
            aria-label="Close"
            onClick={(e) => {
              e.stopPropagation();
              closeWindow(win.id);
            }}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm hover:text-(--nyz-accent) sm:h-5 sm:w-5"
          >
            <X size={14} />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        {renderAppBody(win.appId)}
      </div>
    </motion.section>
  );
}
