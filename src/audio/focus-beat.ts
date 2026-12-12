import type { BeatMode } from '../core/types';

/**
 * Exact millisecond interval per word at the given WPM — used for previewing
 * beats at the user's real reading speed.
 */
export function computeBeatStepIntervalMs(wpm: number): number {
  const safeWpm = Math.max(80, Math.min(1200, wpm));
  return Math.round(60_000 / safeWpm);
}

/**
 * Breathing modulation frequency for `ambient` focus drone, proportional to WPM
 * (e.g. ~1.25 Hz at 300 WPM = one gentle breath every 4 words).
 */
export function computeAmbientBreathHz(wpm: number): number {
  const safeWpm = Math.max(80, Math.min(1200, wpm));
  return Number((safeWpm / 240).toFixed(2));
}

/**
 * Procedural zero-dependency Web Audio API focus beat & rhythm synthesizer.
 * Every rhythmic mode (`pulse`, `lofi`, `tick`) is 100% phase-locked to each
 * word/chunk transition so audio cadence always matches the text speed and
 * breathes naturally with punctuation pauses and WPM changes.
 */
export class FocusBeatEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private mode: BeatMode = 'off';
  private volume = 0.35;
  private wpm = 300;
  private isRunning = false;
  private barStep = 0;

  // Ambient brown-noise + WPM-synced breathing LFO nodes
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientGain: GainNode | null = null;

  // Preview timers
  private previewStopId: ReturnType<typeof setTimeout> | null = null;
  private previewStepId: ReturnType<typeof setTimeout> | null = null;

  constructor(mode: BeatMode, volume: number, wpm: number) {
    this.mode = mode;
    this.volume = volume;
    this.wpm = wpm;
  }

  /** Must be called inside a user gesture to unlock AudioContext on iOS/Safari. */
  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }

  configure(options: { mode?: BeatMode; volume?: number; wpm?: number }): void {
    const prevMode = this.mode;
    if (options.mode !== undefined) this.mode = options.mode;
    if (options.volume !== undefined) this.volume = Math.min(1, Math.max(0.05, options.volume));
    if (options.wpm !== undefined) this.wpm = options.wpm;

    const ctx = this.ctx;
    if (ctx && this.isRunning) {
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.05);
      }
      if (this.ambientLfo) {
        this.ambientLfo.frequency.setTargetAtTime(computeAmbientBreathHz(this.wpm), ctx.currentTime, 0.12);
      }
      if (prevMode !== this.mode) {
        this.stopAmbientDrone();
        this.barStep = 0;
        if (this.mode === 'off') {
          this.stop();
        } else if (this.mode === 'ambient') {
          this.startAmbientDrone();
        }
      }
    }
  }

  start(): void {
    this.clearPreview();
    if (this.mode === 'off') {
      this.stop();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    if (this.isRunning) return;
    this.isRunning = true;
    this.barStep = 0;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.14);

    if (this.mode === 'ambient') {
      this.startAmbientDrone();
    }
  }

  stop(): void {
    this.clearPreview();
    if (!this.isRunning) return;
    this.isRunning = false;
    this.barStep = 0;

    const ctx = this.ctx;
    if (ctx && this.masterGain) {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.045);
    }

    this.stopAmbientDrone();
  }

  /**
   * Called on every word/chunk display during active playback.
   * Locks every rhythmic mode directly to the exact visual cadence of the text.
   */
  onWordAdvance(isSentenceStart: boolean): void {
    if (!this.isRunning || this.mode === 'off' || this.mode === 'ambient') return;
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + 0.004;
    // Scale envelope decay smoothly so high WPMs stay crisp and never smear
    const wordSec = computeBeatStepIntervalMs(this.wpm) / 1000;
    const maxDecay = Math.min(0.16, Math.max(0.032, wordSec * 0.72));

    if (this.mode === 'pulse') {
      this.playPulseStep(this.barStep % 4, now, maxDecay);
    } else if (this.mode === 'lofi') {
      this.playLofiStep(this.barStep % 8, now, maxDecay);
    } else if (this.mode === 'tick') {
      this.playWoodTap(now, isSentenceStart, Math.min(0.045, maxDecay));
    }

    this.barStep += 1;
  }

  /**
   * Auditions the chosen beat for ~2.6s at the user's EXACT current WPM.
   */
  preview(mode: BeatMode): void {
    this.clearPreview();
    if (mode === 'off') {
      this.stop();
      return;
    }

    this.unlock();
    this.mode = mode;
    this.stopAmbientDrone();
    this.isRunning = false;
    this.start();

    if (mode !== 'ambient') {
      let stepCount = 0;
      const runPreviewStep = () => {
        if (!this.isRunning || this.mode !== mode) return;
        this.onWordAdvance(stepCount % 4 === 0);
        stepCount += 1;
        this.previewStepId = setTimeout(runPreviewStep, computeBeatStepIntervalMs(this.wpm));
      };
      runPreviewStep();
    }

    this.previewStopId = setTimeout(() => {
      this.clearPreview();
      this.stop();
    }, 2600);
  }

  destroy(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
    }
  }

  // =========================================================================
  // Audio Graph & Word-Locked Voices
  // =========================================================================

  private clearPreview(): void {
    if (this.previewStopId !== null) {
      clearTimeout(this.previewStopId);
      this.previewStopId = null;
    }
    if (this.previewStepId !== null) {
      clearTimeout(this.previewStepId);
      this.previewStepId = null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;
    this.noiseBuffer = this.createBrownNoiseBuffer(ctx);
    return ctx;
  }

  private createBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    return buffer;
  }

  /** Warm rounded 4-word pulse synced 1:1 with each word. */
  private playPulseStep(step: number, time: number, decaySec: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    const isDownbeat = step === 0;
    const isMidbeat = step === 2;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDownbeat ? 196 : isMidbeat ? 156 : 138, time);
    osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 130.8 : 104, time + decaySec);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isDownbeat ? 520 : 360, time);

    const peak = isDownbeat ? 0.36 : isMidbeat ? 0.22 : 0.13;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decaySec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + decaySec + 0.015);
  }

  /** 8-word Lo-Fi bar where every word is one crisp 8th-note in the groove. */
  private playLofiStep(step: number, time: number, decaySec: number): void {
    if (step === 0 || step === 3 || step === 4) {
      this.playSoftKick(time, step === 0 ? 0.42 : step === 4 ? 0.26 : 0.18, decaySec);
    }
    if (step === 2 || step === 6) {
      this.playSoftRim(time, Math.min(0.06, decaySec));
    }
    this.playSoftHat(time, step % 2 === 0 ? 0.085 : 0.045, Math.min(0.04, decaySec));
  }

  private playSoftKick(time: number, level: number, decaySec: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + Math.min(0.1, decaySec));

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decaySec);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + decaySec + 0.015);
  }

  private playSoftRim(time: number, decaySec: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, time);
    osc.frequency.exponentialRampToValueAtTime(190, time + decaySec * 0.7);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, time);
    filter.Q.setValueAtTime(1.8, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.16, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decaySec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + decaySec + 0.012);
  }

  private playSoftHat(time: number, level: number, decaySec: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(3600, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decaySec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(time, Math.random() * 1.5, decaySec + 0.01);
  }

  private playWoodTap(time: number, isAccent: boolean, decaySec: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isAccent ? 500 : 660, time);
    osc.frequency.exponentialRampToValueAtTime(isAccent ? 300 : 410, time + decaySec * 0.8);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, time);

    const peak = isAccent ? 0.24 : 0.14;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decaySec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + decaySec + 0.01);
  }

  /** Warm filtered brown-noise focus bed with breathing synced to WPM. */
  private startAmbientDrone(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(280, ctx.currentTime);

    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.32, ctx.currentTime);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(computeAmbientBreathHz(this.wpm), ctx.currentTime);
    lfoGain.gain.setValueAtTime(0.08, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(bedGain.gain);

    src.connect(lowpass);
    lowpass.connect(bedGain);
    bedGain.connect(this.masterGain);

    src.start();
    lfo.start();

    this.ambientSource = src;
    this.ambientLfo = lfo;
    this.ambientGain = bedGain;
  }

  private stopAmbientDrone(): void {
    try {
      this.ambientSource?.stop();
      this.ambientSource?.disconnect();
    } catch {
      // Ignore already stopped
    }
    try {
      this.ambientLfo?.stop();
      this.ambientLfo?.disconnect();
    } catch {
      // Ignore already stopped
    }
    this.ambientGain?.disconnect();
    this.ambientSource = null;
    this.ambientLfo = null;
    this.ambientGain = null;
  }
}
