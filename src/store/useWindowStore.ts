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
    const offset = (windows.length % 6) * 28;
    const nextZ = topZ + 1;
    const id = `${appId}-${crypto.randomUUID().slice(0, 6)}`;

    const created: WindowInstance = {
      id,
      appId,
      title: manifest.title,
      x: 90 + offset,
      y: 72 + offset,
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
    set((state) => ({
      windows: state.windows.filter((w) => w.id !== id),
      activeId: state.activeId === id ? null : state.activeId,
    })),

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
}));
