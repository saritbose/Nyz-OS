import { create } from "zustand";
import type { GravityMode } from "../kernel/types";
import { soundEngine } from "../kernel/audio";

interface ChaosState {
  chaosEnabled: boolean;
  gravityMode: GravityMode;
  daemonVisible: boolean;
  setChaos: (enabled: boolean, mode?: GravityMode) => void;
  toggleChaos: () => void;
  setGravityMode: (mode: GravityMode) => void;
  setDaemonVisible: (visible: boolean) => void;
}

export const useChaosStore = create<ChaosState>()((set, get) => ({
  chaosEnabled: false,
  gravityMode: "earth",
  daemonVisible: true,

  setChaos: (enabled, mode) => {
    const prev = get().chaosEnabled;
    if (prev !== enabled) {
      soundEngine.playChaosToggle(enabled);
    }
    set((state) => ({
      chaosEnabled: enabled,
      gravityMode: mode ?? state.gravityMode,
    }));
  },

  toggleChaos: () => {
    const next = !get().chaosEnabled;
    soundEngine.playChaosToggle(next);
    set({ chaosEnabled: next });
  },

  setGravityMode: (mode) => {
    soundEngine.playClick();
    set({ gravityMode: mode });
  },

  setDaemonVisible: (visible) => set({ daemonVisible: visible }),
}));
