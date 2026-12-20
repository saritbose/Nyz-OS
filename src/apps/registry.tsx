import type { ReactNode } from "react";
import type { AppId, AppManifest } from "../kernel/types";

export const APP_MANIFESTS: Record<AppId, AppManifest> = {
  terminal: {
    id: "terminal",
    title: "nyz://sh — Terminal",
    shortLabel: "TERM",
    defaultSize: { width: 620, height: 390 },
  },
  synth: {
    id: "synth",
    title: "NYZ-01 // Focus Synth",
    shortLabel: "SYNTH",
    defaultSize: { width: 460, height: 340 },
  },
  studio: {
    id: "studio",
    title: "Shapeshifter Studio",
    shortLabel: "STUDIO",
    defaultSize: { width: 480, height: 360 },
  },
};

export function renderAppBody(appId: AppId): ReactNode {
  switch (appId) {
    case "terminal":
      return (
        <div className="p-4 text-xs leading-relaxed select-text">
          <p className="opacity-70">
            Nyz Kernel Shell v0.1.0 — OPFS Mount Pending (Milestone 2)
          </p>
          <p className="mt-2">
            <span style={{ color: "var(--nyz-accent)" }}>sarit@nyz:~$</span> _
          </p>
        </div>
      );
    case "synth":
      return (
        <div className="p-4 text-xs opacity-80">
          Web Audio oscillator rack coming in Milestone 3.
        </div>
      );
    case "studio":
      return (
        <div className="p-4 text-xs opacity-80">
          Live CSS token sliders & JSON preset exporter coming in Milestone 3.
        </div>
      );
  }
}
