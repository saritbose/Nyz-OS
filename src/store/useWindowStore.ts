import { create } from "zustand";
import type { AppId, WindowInstance } from "../kernel/types";
import { APP_MANIFESTS } from "../apps/registry";

interface WindowState {
  windows: WindowInstance[];
  activeId: string | null;
  topZ: number;
  openApp: (appId: AppId) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  toggleMaximize: (id: string) => void;
  unmaximizeAll: () => void;
  updatePosition: (id: string, x: number, y: number) => void;
  clampAllToViewport: (vw: number, vh: number) => void;
}

export const useWindowStore = create<WindowState>()((set, get) => ({
  windows: [],
  activeId: null,
  topZ: 10,

  openApp: (appId) => {
    const { windows, topZ } = get();
    const existing = windows.find((w) => w.appId === appId);

    if (existing) {
      const nextZ = topZ + 1;
      set({
        topZ: nextZ,
        activeId: existing.id,
        windows: windows.map((w) =>
          w.id === existing.id
            ? { ...w, isMinimized: false, zIndex: nextZ }
            : w,
        ),
      });
      return;
    }

    const manifest = APP_MANIFESTS[appId];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 768;
    const offset = (windows.length % 6) * (isMobile ? 12 : 28);
    const nextZ = topZ + 1;
    const id = `${appId}-${crypto.randomUUID().slice(0, 6)}`;

    const maxX = Math.max(
      8,
      vw - Math.min(manifest.defaultSize.width, vw - 24) - 8,
    );
    const maxY = Math.max(
      48,
      vh - Math.min(manifest.defaultSize.height, vh - 140) - 90,
    );

    const created: WindowInstance = {
      id,
      appId,
      title: manifest.title,
      x: isMobile ? 8 : Math.min(90 + offset, maxX),
      y: isMobile ? 52 : Math.min(64 + offset, maxY),
      width: manifest.defaultSize.width,
      height: manifest.defaultSize.height,
      zIndex: nextZ,
      isMinimized: false,
      isMaximized: false,
    };

    set({
      windows: [...windows, created],
      activeId: id,
      topZ: nextZ,
    });
  },

  closeWindow: (id) =>
    set((state) => {
      const remaining = state.windows.filter((w) => w.id !== id);
      const nextActive =
        state.activeId === id
          ? (remaining
              .filter((w) => !w.isMinimized)
              .sort((a, b) => b.zIndex - a.zIndex)[0]?.id ?? null)
          : state.activeId;
      return {
        windows: remaining,
        activeId: nextActive,
      };
    }),

  focusWindow: (id) =>
    set((state) => {
      const target = state.windows.find((w) => w.id === id);
      if (!target || (state.activeId === id && !target.isMinimized)) {
        return state;
      }
      const nextZ = state.topZ + 1;
      return {
        topZ: nextZ,
        activeId: id,
        windows: state.windows.map((w) =>
          w.id === id ? { ...w, zIndex: nextZ, isMinimized: false } : w,
        ),
      };
    }),

  minimizeWindow: (id) =>
    set((state) => ({
      activeId: state.activeId === id ? null : state.activeId,
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, isMinimized: true } : w,
      ),
    })),

  toggleMaximize: (id) =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, isMaximized: !w.isMaximized } : w,
      ),
    })),

  unmaximizeAll: () =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.isMaximized ? { ...w, isMaximized: false } : w,
      ),
    })),

  updatePosition: (id, x, y) =>
    set((state) => ({
      windows: state.windows.map((w) => (w.id === id ? { ...w, x, y } : w)),
    })),

  clampAllToViewport: (vw, vh) =>
    set((state) => {
      const topBound = vw < 768 ? 50 : 40;
      const dockReserve = vw < 768 ? 88 : 80;
      let changed = false;

      const updated = state.windows.map((w) => {
        const effW = Math.min(w.width, vw - 16);
        const clampedX = Math.max(8, Math.min(Math.max(8, vw - effW - 8), w.x));
        const clampedY = Math.max(
          topBound,
          Math.min(Math.max(topBound, vh - dockReserve - 80), w.y),
        );
        if (clampedX !== w.x || clampedY !== w.y) {
          changed = true;
          return { ...w, x: clampedX, y: clampedY };
        }
        return w;
      });

      return changed ? { windows: updated } : state;
    }),
}));
