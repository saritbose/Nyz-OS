import type { AppId, DaemonMood, GravityMode, ThemeId } from "./types";

export interface KernelEvents {
  "theme:set": { theme: ThemeId };
  "app:open": { appId: AppId };
  "kernel:panic": { reason: string; command: string };
  "system:reboot": undefined;
  "chaos:set": { enabled: boolean; mode?: GravityMode };
  "daemon:visible": { visible: boolean };
  "daemon:say": { text: string; mood?: DaemonMood };
}

type Handler<T> = (payload: T) => void;

class KernelEventBus {
  private listeners = new Map<keyof KernelEvents, Set<Handler<unknown>>>();

  on<K extends keyof KernelEvents>(
    event: K,
    handler: Handler<KernelEvents[K]>,
  ): () => void {
    const existing = this.listeners.get(event) ?? new Set<Handler<unknown>>();
    existing.add(handler as Handler<unknown>);
    this.listeners.set(event, existing);

    return () => {
      existing.delete(handler as Handler<unknown>);
    };
  }

  emit<K extends keyof KernelEvents>(event: K, payload: KernelEvents[K]): void {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    handlers.forEach((fn) => fn(payload));
  }
}

export const kernelBus = new KernelEventBus();
