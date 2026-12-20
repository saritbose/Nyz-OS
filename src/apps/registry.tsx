import type { ReactNode } from "react";
import type { AppId, AppManifest } from "../kernel/types";
import { TerminalApp } from "./TerminalApp";
import { SynthApp } from "./SynthApp";
import { StudioApp } from "./StudioApp";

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
    defaultSize: { width: 470, height: 410 },
  },
  studio: {
    id: "studio",
    title: "Shapeshifter Studio",
    shortLabel: "STUDIO",
    defaultSize: { width: 500, height: 500 },
  },
};

export function renderAppBody(appId: AppId): ReactNode {
  switch (appId) {
    case "terminal":
      return <TerminalApp />;
    case "synth":
      return <SynthApp />;
    case "studio":
      return <StudioApp />;
  }
}
