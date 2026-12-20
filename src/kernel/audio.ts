import type { ThemeId } from "./types";

export interface SynthParams {
  brownVolume: number;
  rainVolume: number;
  droneVolume: number;
  droneFreq: number;
  droneCutoff: number;
}

class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;

  private sfxMuted = false;
  private sfxPitch = 1;
  private lastBounceAt = 0;

  // Continuous Focus Synth nodes
  private synthStarted = false;
  private brownGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;

  private synthParams: SynthParams = {
    brownVolume: 0,
    rainVolume: 0,
    droneVolume: 0,
    droneFreq: 130.81, // C3
    droneCutoff: 420,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.82;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private withReadyContext(
    fn: (ctx: AudioContext, master: GainNode) => void,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const master = this.masterGain;

    if (ctx.state === "suspended") {
      void ctx.resume().then(() => fn(ctx, master));
    } else {
      fn(ctx, master);
    }
  }

  private ensureSynthGraph(): void {
    if (this.synthStarted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.synthStarted = true;
    const sampleRate = ctx.sampleRate;
    const bufferLen = sampleRate * 2;

    // 1. Procedural Brown Noise Buffer
    const brownBuffer = ctx.createBuffer(1, bufferLen, sampleRate);
    const brownData = brownBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      brownData[i] = lastOut * 3.2;
    }
    const brownSource = ctx.createBufferSource();
    brownSource.buffer = brownBuffer;
    brownSource.loop = true;

    const brownFilter = ctx.createBiquadFilter();
    brownFilter.type = "lowpass";
    brownFilter.frequency.value = 380;

    this.brownGain = ctx.createGain();
    this.brownGain.gain.value = 0;

    brownSource.connect(brownFilter);
    brownFilter.connect(this.brownGain);
    this.brownGain.connect(this.masterGain);
    brownSource.start();

    // 2. Procedural Rain / Static Shimmer Buffer
    const rainBuffer = ctx.createBuffer(1, bufferLen, sampleRate);
    const rainData = rainBuffer.getChannelData(0);
    for (let i = 0; i < bufferLen; i++) {
      rainData[i] = (Math.random() * 2 - 1) * 0.45;
    }
    const rainSource = ctx.createBufferSource();
    rainSource.buffer = rainBuffer;
    rainSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.7;

    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;

    rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSource.start();

    // 3. Dual-Oscillator Detuned Ambient Drone
    this.droneOscA = ctx.createOscillator();
    this.droneOscB = ctx.createOscillator();
    this.droneOscA.type = "sine";
    this.droneOscB.type = "triangle";
    this.droneOscA.frequency.value = this.synthParams.droneFreq;
    this.droneOscB.frequency.value = this.synthParams.droneFreq * 1.006;

    this.droneFilter = ctx.createBiquadFilter();
    this.droneFilter.type = "lowpass";
    this.droneFilter.frequency.value = this.synthParams.droneCutoff;
    this.droneFilter.Q.value = 2.2;

    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0;

    this.droneOscA.connect(this.droneFilter);
    this.droneOscB.connect(this.droneFilter);
    this.droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    this.droneOscA.start();
    this.droneOscB.start();
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  getSynthParams(): SynthParams {
    return { ...this.synthParams };
  }

  setSfxConfig(muted: boolean, pitch: number): void {
    this.sfxMuted = muted;
    this.sfxPitch = pitch;
  }

  updateSynth(patch: Partial<SynthParams>): SynthParams {
    this.synthParams = { ...this.synthParams, ...patch };
    this.ensureSynthGraph();
    const ctx = this.ctx;
    if (!ctx) return this.synthParams;

    const now = ctx.currentTime;
    this.brownGain?.gain.setTargetAtTime(
      this.synthParams.brownVolume * 0.55,
      now,
      0.06,
    );
    this.rainGain?.gain.setTargetAtTime(
      this.synthParams.rainVolume * 0.35,
      now,
      0.06,
    );
    this.droneGain?.gain.setTargetAtTime(
      this.synthParams.droneVolume * 0.28,
      now,
      0.08,
    );
    this.droneOscA?.frequency.setTargetAtTime(
      this.synthParams.droneFreq,
      now,
      0.08,
    );
    this.droneOscB?.frequency.setTargetAtTime(
      this.synthParams.droneFreq * 1.006,
      now,
      0.08,
    );
    this.droneFilter?.frequency.setTargetAtTime(
      this.synthParams.droneCutoff,
      now,
      0.08,
    );

    return { ...this.synthParams };
  }

  stopAllSynth(): SynthParams {
    return this.updateSynth({ brownVolume: 0, rainVolume: 0, droneVolume: 0 });
  }

  // ===================================================================
  // UI SOUND EFFECTS
  // ===================================================================
  playClick(theme?: ThemeId): void {
    if (this.sfxMuted) return;
    this.withReadyContext((ctx, master) => {
      const activeTheme =
        theme ??
        (document.documentElement.dataset.theme as ThemeId | undefined) ??
        "brutalist";
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (activeTheme === "hardware") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(920 * this.sfxPitch, now);
        osc.frequency.exponentialRampToValueAtTime(
          180 * this.sfxPitch,
          now + 0.028,
        );
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      } else if (activeTheme === "retro") {
        osc.type = "square";
        osc.frequency.setValueAtTime(1180 * this.sfxPitch, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520 * this.sfxPitch, now);
        osc.frequency.exponentialRampToValueAtTime(
          240 * this.sfxPitch,
          now + 0.04,
        );
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      }

      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.05);
    });
  }

  playWindowOpen(): void {
    if (this.sfxMuted) return;
    this.withReadyContext((ctx, master) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(260 * this.sfxPitch, now);
      osc.frequency.exponentialRampToValueAtTime(
        580 * this.sfxPitch,
        now + 0.09,
      );

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.11);
    });
  }

  playBootChime(): void {
    if (this.sfxMuted) return;
    this.withReadyContext((ctx, master) => {
      const now = ctx.currentTime;
      const notes = [261.63, 392.0, 587.33]; // C4, G4, D5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq * this.sfxPitch, now + idx * 0.07);

        gain.gain.setValueAtTime(0.001, now + idx * 0.07);
        gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.07 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.55);

        osc.connect(gain);
        gain.connect(master);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.6);
      });
    });
  }

  playPanicAlarm(): void {
    if (this.sfxMuted) return;
    this.withReadyContext((ctx, master) => {
      const now = ctx.currentTime;
      [0, 0.28].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(520, now + offset);
        osc.frequency.linearRampToValueAtTime(160, now + offset + 0.24);

        gain.gain.setValueAtTime(0.24, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.26);

        osc.connect(gain);
        gain.connect(master);
        osc.start(now + offset);
        osc.stop(now + offset + 0.27);
      });
    });
  }

  playChaosToggle(enabled: boolean): void {
    if (this.sfxMuted) return;
    this.withReadyContext((ctx, master) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = enabled ? "sawtooth" : "triangle";

      if (enabled) {
        // Gravity containment power-down drop
        osc.frequency.setValueAtTime(340 * this.sfxPitch, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.38);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      } else {
        // Containment restored power-up sweep
        osc.frequency.setValueAtTime(140 * this.sfxPitch, now);
        osc.frequency.exponentialRampToValueAtTime(
          560 * this.sfxPitch,
          now + 0.22,
        );
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      }

      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.44);
    });
  }

  playBounce(intensity: number): void {
    if (this.sfxMuted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBounceAt < 95 || intensity < 1.8) return;
    this.lastBounceAt = nowMs;

    this.withReadyContext((ctx, master) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const clamped = Math.min(1, intensity / 18);

      osc.type = "triangle";
      osc.frequency.setValueAtTime((120 + clamped * 90) * this.sfxPitch, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);

      gain.gain.setValueAtTime(0.04 + clamped * 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.075);
    });
  }

  playDaemonChirp(): void {
    if (this.sfxMuted) return;
    this.withReadyContext((ctx, master) => {
      const now = ctx.currentTime;
      const notes = [680, 960];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(freq * this.sfxPitch, now + i * 0.055);
        gain.gain.setValueAtTime(0.06, now + i * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.05);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.055);
      });
    });
  }
}

export const soundEngine = new ProceduralAudioEngine();
