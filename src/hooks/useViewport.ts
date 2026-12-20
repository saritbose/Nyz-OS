import { useSyncExternalStore } from "react";

export interface ViewportInfo {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  topBarHeight: number;
  dockReserve: number;
}

function readViewport(): ViewportInfo {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  return {
    width,
    height,
    isMobile,
    isTablet,
    topBarHeight: isMobile ? 44 : 36,
    dockReserve: isMobile ? 84 : 78,
  };
}

let snapshot: ViewportInfo = readViewport();

function subscribe(callback: () => void): () => void {
  const onResize = () => {
    const next = readViewport();
    if (next.width !== snapshot.width || next.height !== snapshot.height) {
      snapshot = next;
      callback();
    }
  };
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onResize);
  return () => {
    window.removeEventListener("resize", onResize);
    window.removeEventListener("orientationchange", onResize);
  };
}

function getSnapshot(): ViewportInfo {
  return snapshot;
}

export function useViewport(): ViewportInfo {
  return useSyncExternalStore(subscribe, getSnapshot);
}
