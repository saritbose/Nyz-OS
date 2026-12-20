import type { GravityMode } from "./types";
import { soundEngine } from "./audio";

export interface PhysicsBodyConfig {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  onFrame: (x: number, y: number, rotation: number) => void;
}

interface PhysicsBody extends PhysicsBodyConfig {
  vx: number;
  vy: number;
  rotation: number;
  vr: number;
  dragging: boolean;
}

function getBounds() {
  const isMobile = window.innerWidth < 768;
  const topBound = isMobile ? 46 : 38;
  const dockReserve = isMobile ? 86 : 78;
  return {
    maxWidth: window.innerWidth,
    topBound,
    floorY: Math.max(topBound + 180, window.innerHeight - dockReserve),
  };
}

class ChaosPhysicsEngine {
  private bodies = new Map<string, PhysicsBody>();
  private rafId: number | null = null;
  private lastTime = 0;
  private running = false;
  private mode: GravityMode = "earth";

  setMode(mode: GravityMode): void {
    const changed = this.mode !== mode;
    this.mode = mode;
    if (changed && this.running) {
      this.impulseAll(mode === "zero-g" ? 7 : 4);
    }
  }

  register(config: PhysicsBodyConfig): void {
    const { maxWidth, topBound, floorY } = getBounds();
    const safeX = Math.max(
      0,
      Math.min(Math.max(0, maxWidth - config.width), config.x),
    );
    const safeY = Math.max(
      topBound,
      Math.min(Math.max(topBound, floorY - config.height), config.y),
    );

    const existing = this.bodies.get(config.id);
    if (existing) {
      existing.width = config.width;
      existing.height = config.height;
      existing.x = Math.max(
        0,
        Math.min(Math.max(0, maxWidth - config.width), existing.x),
      );
      existing.y = Math.max(
        topBound,
        Math.min(Math.max(topBound, floorY - config.height), existing.y),
      );
      existing.onFrame = config.onFrame;
      return;
    }

    this.bodies.set(config.id, {
      ...config,
      x: safeX,
      y: safeY,
      vx: (Math.random() - 0.5) * 9,
      vy:
        this.mode === "zero-g"
          ? (Math.random() - 0.5) * 8
          : -2 - Math.random() * 4,
      rotation: 0,
      vr: (Math.random() - 0.5) * 2.4,
      dragging: false,
    });
  }

  unregister(id: string): void {
    this.bodies.delete(id);
  }

  setDragging(id: string, dragging: boolean): void {
    const body = this.bodies.get(id);
    if (!body) return;
    body.dragging = dragging;
    if (dragging) {
      body.vx = 0;
      body.vy = 0;
      body.vr = 0;
    }
  }

  releaseDrag(
    id: string,
    x: number,
    y: number,
    velX: number,
    velY: number,
  ): void {
    const body = this.bodies.get(id);
    if (!body) return;
    body.dragging = false;
    body.x = x;
    body.y = y;
    body.vx = Math.max(-28, Math.min(28, velX / 60));
    body.vy = Math.max(-28, Math.min(28, velY / 60));
    body.vr = Math.max(-4, Math.min(4, body.vx * 0.14));
  }

  impulseAll(strength = 6): void {
    this.bodies.forEach((b) => {
      if (b.dragging) return;
      b.vx += (Math.random() - 0.5) * strength * 2;
      b.vy +=
        this.mode === "zero-g"
          ? (Math.random() - 0.5) * strength * 2
          : -strength;
      b.vr += (Math.random() - 0.5) * 2.2;
    });
  }

  start(mode: GravityMode): void {
    this.mode = mode;
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.impulseAll(mode === "zero-g" ? 6 : 4);
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.bodies.clear();
  }

  private tick = (now: number): void => {
    if (!this.running) return;

    const dt = Math.min((now - this.lastTime) / 16.667, 2);
    this.lastTime = now;

    const { maxWidth, topBound, floorY } = getBounds();
    const gravity = this.mode === "earth" ? 0.58 : 0;
    const restitution = this.mode === "earth" ? 0.56 : 0.94;
    const airDrag = this.mode === "earth" ? 0.996 : 0.999;

    const list = Array.from(this.bodies.values());

    for (const b of list) {
      if (b.dragging) continue;

      b.vy += gravity * dt;
      b.vx *= airDrag;
      b.vy *= airDrag;

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rotation += b.vr * dt;

      if (b.rotation > 16) {
        b.rotation = 16;
        b.vr *= -0.5;
      } else if (b.rotation < -16) {
        b.rotation = -16;
        b.vr *= -0.5;
      }

      if (b.x < 0) {
        b.x = 0;
        soundEngine.playBounce(Math.abs(b.vx));
        b.vx = Math.abs(b.vx) * restitution;
        b.vr += b.vy * 0.04;
      } else if (b.x + b.width > maxWidth) {
        b.x = Math.max(0, maxWidth - b.width);
        soundEngine.playBounce(Math.abs(b.vx));
        b.vx = -Math.abs(b.vx) * restitution;
        b.vr -= b.vy * 0.04;
      }

      if (b.y < topBound) {
        b.y = topBound;
        soundEngine.playBounce(Math.abs(b.vy));
        b.vy = Math.abs(b.vy) * restitution;
      }

      if (b.y + b.height > floorY) {
        b.y = Math.max(topBound, floorY - b.height);
        const impact = Math.abs(b.vy);
        soundEngine.playBounce(impact);
        b.vy = -impact * restitution;
        b.vx *= this.mode === "earth" ? 0.88 : 0.98;
        b.vr *= 0.82;
        if (this.mode === "earth" && impact < 1.2) {
          b.vy = 0;
        }
      }

      b.vr *= this.mode === "earth" ? 0.96 : 0.992;
    }

    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];

        const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const oy =
          Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);

        if (ox <= 0 || oy <= 0) continue;

        if (ox < oy) {
          const dir = a.x < b.x ? -1 : 1;
          if (!a.dragging) a.x += dir * ox * 0.5;
          if (!b.dragging) b.x -= dir * ox * 0.5;
          soundEngine.playBounce(Math.abs(a.vx - b.vx));
          const temp = a.vx;
          if (!a.dragging) a.vx = b.vx * restitution + dir * 0.6;
          if (!b.dragging) b.vx = temp * restitution - dir * 0.6;
          a.vr += dir * 0.35;
          b.vr -= dir * 0.35;
        } else {
          const dir = a.y < b.y ? -1 : 1;
          if (!a.dragging) a.y += dir * oy * 0.5;
          if (!b.dragging) b.y -= dir * oy * 0.5;
          soundEngine.playBounce(Math.abs(a.vy - b.vy));
          const temp = a.vy;
          if (!a.dragging) a.vy = b.vy * restitution;
          if (!b.dragging) b.vy = temp * restitution;
        }
      }
    }

    for (const b of list) {
      if (!b.dragging) {
        b.onFrame(b.x, b.y, b.rotation);
      }
    }

    this.rafId = window.requestAnimationFrame(this.tick);
  };
}

export const chaosPhysics = new ChaosPhysicsEngine();
