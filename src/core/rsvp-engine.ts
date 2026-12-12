import { computeChunkDelayMs, getChunkSlice } from './tokenizer';
import type { ReaderSettings, Token } from './types';

export interface EngineSnapshot {
  index: number;
  total: number;
  isPlaying: boolean;
  chunk: Token[];
  isFinished: boolean;
}

export type EngineListener = (snapshot: EngineSnapshot) => void;

export class RsvpEngine {
  private tokens: Token[] = [];
  private index = 0;
  private isPlaying = false;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private rampStep = 0;
  private settings: ReaderSettings;
  private listeners = new Set<EngineListener>();

  constructor(settings: ReaderSettings) {
    this.settings = { ...settings };
  }

  subscribe(listener: EngineListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  load(tokens: Token[], startIndex = 0): void {
    this.pause();
    this.tokens = tokens;
    this.index = this.clampIndex(startIndex);
    this.rampStep = 0;
    this.emit();
  }

  updateSettings(partial: Partial<ReaderSettings>): void {
    this.settings = { ...this.settings, ...partial };
    // Re-emit so chunk display updates immediately if chunkSize changed while paused
    this.emit();
  }

  getSnapshot(): EngineSnapshot {
    const total = this.tokens.length;
    const chunk = getChunkSlice(this.tokens, this.index, this.settings.chunkSize);
    return {
      index: this.index,
      total,
      isPlaying: this.isPlaying,
      chunk,
      isFinished: total > 0 && this.index >= total - 1 && !this.isPlaying,
    };
  }

  getIndex(): number {
    return this.index;
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  play(): void {
    if (this.isPlaying || this.tokens.length === 0) return;
    if (this.index >= this.tokens.length - 1) {
      this.index = 0;
    }
    this.isPlaying = true;
    this.rampStep = 0;
    this.emit();
    this.scheduleNext();
  }

  pause(): void {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.isPlaying) {
      this.isPlaying = false;
      this.emit();
    }
  }

  toggle(): void {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  seek(targetIndex: number): void {
    const clamped = this.clampIndex(targetIndex);
    this.index = clamped;
    this.rampStep = 0;
    this.emit();
    if (this.isPlaying) {
      this.reschedule();
    }
  }

  stepWords(delta: number): void {
    this.seek(this.index + delta);
  }

  previousSentence(): void {
    if (this.tokens.length === 0) return;
    // If we're already partway into a sentence, jump to its start;
    // if we're within the first 2 words of a sentence, jump to the previous sentence's start.
    let cursor = Math.max(0, this.index - 1);
    if (this.tokens[this.index]?.isSentenceStart || (this.index > 0 && this.tokens[this.index - 1]?.isSentenceStart)) {
      cursor = Math.max(0, this.index - 2);
    }
    while (cursor > 0 && !this.tokens[cursor].isSentenceStart) {
      cursor--;
    }
    this.seek(cursor);
  }

  nextSentence(): void {
    if (this.tokens.length === 0) return;
    let cursor = Math.min(this.tokens.length - 1, this.index + 1);
    while (cursor < this.tokens.length - 1 && !this.tokens[cursor].isSentenceStart) {
      cursor++;
    }
    this.seek(cursor);
  }

  destroy(): void {
    this.pause();
    this.listeners.clear();
  }

  private clampIndex(i: number): number {
    if (this.tokens.length === 0) return 0;
    return Math.min(Math.max(0, Math.floor(i)), this.tokens.length - 1);
  }

  private reschedule(): void {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.scheduleNext();
  }

  private scheduleNext(): void {
    if (!this.isPlaying || this.tokens.length === 0) return;

    const currentChunk = getChunkSlice(this.tokens, this.index, this.settings.chunkSize);
    const delay = computeChunkDelayMs(this.tokens, this.index, this.settings, this.rampStep);

    this.timerId = setTimeout(() => {
      this.timerId = null;
      if (!this.isPlaying) return;

      const step = Math.max(1, currentChunk.length);
      const nextIndex = this.index + step;

      if (nextIndex >= this.tokens.length) {
        this.index = this.tokens.length - 1;
        this.isPlaying = false;
        this.emit();
        return;
      }

      this.index = nextIndex;
      this.rampStep += 1;
      this.emit();
      this.scheduleNext();
    }, delay);
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }
}

