import { splitOrp } from '../core/orp';
import type { ReaderSettings, Token } from '../core/types';
import type { Translations } from '../i18n';

export interface StageController {
  element: HTMLElement;
  renderWord: (
    tokens: Token[],
    index: number,
    chunk: Token[],
    settings: ReaderSettings,
    isFinished: boolean,
    isPlaying: boolean,
    t: Translations,
  ) => void;
  setReticleVisible: (visible: boolean) => void;
}

function isCoarsePointer(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

export function createStage(options: {
  onStageTap: () => void;
  onSwipePrev: () => void;
  onSwipeNext: () => void;
  onRestart: () => void;
}): StageController {
  const stage = document.createElement('main');
  stage.className = 'stage';
  stage.setAttribute('aria-live', 'off');

  const pageHeading = document.createElement('h1');
  pageHeading.className = 'sr-only';
  pageHeading.textContent = 'ReadX';
  stage.append(pageHeading);

  const frame = document.createElement('div');
  frame.className = 'reticle-frame';

  const topLine = document.createElement('div');
  topLine.className = 'reticle-line reticle-line-top';
  topLine.setAttribute('aria-hidden', 'true');

  const wordDisplay = document.createElement('div');
  wordDisplay.className = 'word-display';
  wordDisplay.setAttribute('role', 'region');
  wordDisplay.setAttribute('aria-label', 'Current word');

  const beforeEl = document.createElement('span');
  beforeEl.className = 'word-before';
  const pivotEl = document.createElement('span');
  pivotEl.className = 'word-pivot';
  const afterEl = document.createElement('span');
  afterEl.className = 'word-after';

  wordDisplay.append(beforeEl, pivotEl, afterEl);

  const bottomLine = document.createElement('div');
  bottomLine.className = 'reticle-line reticle-line-bottom';
  bottomLine.setAttribute('aria-hidden', 'true');

  frame.append(topLine, wordDisplay, bottomLine);

  const contextStrip = document.createElement('div');
  contextStrip.className = 'context-strip';
  contextStrip.hidden = true;

  // Muted contextual whisper hint (changes cleanly between playing & paused states)
  const whisperEl = document.createElement('div');
  whisperEl.className = 'stage-whisper';

  const finishedBanner = document.createElement('div');
  finishedBanner.className = 'finished-banner';
  finishedBanner.hidden = true;

  const finishedLabel = document.createElement('span');
  const restartBtn = document.createElement('button');
  restartBtn.type = 'button';
  restartBtn.className = 'finished-restart-btn';
  restartBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    options.onRestart();
  });
  finishedBanner.append(finishedLabel, restartBtn);

  stage.append(frame, contextStrip, whisperEl, finishedBanner);

  // Touch swipe & tap detection (tap = play/pause, swipe left/right = next/prev sentence)
  let touchStartX = 0;
  let touchStartY = 0;
  let touchHandled = false;

  stage.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchHandled = false;
    },
    { passive: true },
  );

  stage.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        touchHandled = true;
        if (dx > 0) {
          options.onSwipePrev();
        } else {
          options.onSwipeNext();
        }
      }
    },
    { passive: true },
  );

  stage.addEventListener('click', (e) => {
    if (touchHandled) {
      touchHandled = false;
      return;
    }
    if ((e.target as HTMLElement).closest('button')) return;
    options.onStageTap();
  });

  function computeWordScale(text: string, fontSize: number): number {
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const len = Array.from(text).length;
    if (len <= 9) return 1;
    const maxHalfWidth = Math.max(viewportW * 0.44, 120);
    const estimatedHalfChars = Math.max(len * 0.68, 6);
    const estimatedPx = estimatedHalfChars * fontSize * 0.62;
    if (estimatedPx <= maxHalfWidth) return 1;
    return Math.max(0.42, Number((maxHalfWidth / estimatedPx).toFixed(3)));
  }

  function renderWord(
    tokens: Token[],
    index: number,
    chunk: Token[],
    settings: ReaderSettings,
    isFinished: boolean,
    isPlaying: boolean,
    t: Translations,
  ): void {
    const text = chunk.map((tk) => tk.text).join(' ');
    const parts = splitOrp(text);

    beforeEl.textContent = parts.before;
    pivotEl.textContent = parts.pivot;
    afterEl.textContent = parts.after;

    const scale = computeWordScale(text, settings.fontSize);
    wordDisplay.style.setProperty('--word-scale', String(scale));

    frame.classList.toggle('no-reticle', !settings.showReticle);

    if (settings.showContext && tokens.length > 0) {
      const prevStart = Math.max(0, index - 5);
      const nextEnd = Math.min(tokens.length, index + chunk.length + 5);
      const prevStr = tokens
        .slice(prevStart, index)
        .map((tk) => tk.text)
        .join(' ');
      const nextStr = tokens
        .slice(index + chunk.length, nextEnd)
        .map((tk) => tk.text)
        .join(' ');
      contextStrip.textContent = `${prevStr ? `${prevStr} · ` : ''}[ ${text} ]${nextStr ? ` · ${nextStr}` : ''}`;
      contextStrip.hidden = false;
    } else {
      contextStrip.hidden = true;
    }

    if (isFinished) {
      finishedLabel.textContent = t.finishedText;
      restartBtn.textContent = t.restartBook;
      finishedBanner.hidden = false;
      whisperEl.hidden = true;
    } else {
      finishedBanner.hidden = true;
      whisperEl.hidden = false;
      const touch = isCoarsePointer();
      whisperEl.classList.toggle('is-playing-hint', isPlaying);
      whisperEl.classList.toggle('is-paused-hint', !isPlaying);
      if (isPlaying) {
        whisperEl.textContent = touch ? t.playingWhisperTouch : t.playingWhisperDesktop;
      } else {
        whisperEl.textContent = touch ? t.pausedWhisperTouch : t.pausedWhisperDesktop;
      }
    }
  }

  function setReticleVisible(visible: boolean): void {
    frame.classList.toggle('no-reticle', !visible);
  }

  return {
    element: stage,
    renderWord,
    setReticleVisible,
  };
}
