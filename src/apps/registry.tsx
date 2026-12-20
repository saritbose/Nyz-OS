import type { ReactNode } from "react";
import type { AppId, AppManifest } from "../kernel/types";
import { TerminalApp } from "./TerminalApp";

export const APP_MANIFESTS: Record<AppId, AppManifest> = {
  terminal: {
    id: "terminal",
    title: "nyz://sh — Terminal",
    shortLabel: "TERM",
    defaultSize: { width: 640, height: 400 },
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
      return <TerminalApp />;
    case "synth":
      return (
        <div className="p-4 text-xs opacity-80">
          Web Audio oscillator rack coming in Milestone 3.
        </div>
      );
    case "studio":
      return (
        <div className="p-4 text-xs opacity-80">
          Live CSS token sliders &amp; JSON preset exporter coming in Milestone
          3.
        </div>
      );
  }
}
