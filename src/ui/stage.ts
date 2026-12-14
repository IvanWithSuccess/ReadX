import { computeFitWordScale, splitOrp } from '../core/orp';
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
  onHoldStart: () => void;
  onHoldEnd: () => void;
  onGestureUnlock?: () => void;
  onSwipePrev: () => void;
  onSwipeNext: () => void;
  onRestart: () => void;
}): StageController {
  const stage = document.createElement('main');
  stage.className = 'stage';
  stage.setAttribute('aria-live', 'off');

  const pageHeading = document.createElement('h1');
  pageHeading.className = 'sr-only';
  pageHeading.textContent = 'Unline';
  stage.append(pageHeading);

  const frame = document.createElement('div');
  frame.className = 'reticle-frame';

  const topLine = document.createElement('div');
  topLine.className = 'reticle-line reticle-line-top';
  topLine.setAttribute('aria-hidden', 'true');

  const wordSlot = document.createElement('div');
  wordSlot.className = 'word-slot';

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
  wordSlot.append(wordDisplay);

  const bottomLine = document.createElement('div');
  bottomLine.className = 'reticle-line reticle-line-bottom';
  bottomLine.setAttribute('aria-hidden', 'true');

  frame.append(topLine, wordSlot, bottomLine);

  const contextStrip = document.createElement('div');
  contextStrip.className = 'context-strip';
  contextStrip.hidden = true;

  // Muted contextual whisper hint (changes cleanly between playing, holding & paused states)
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

  // Gesture state: supports classic Tap, Swipe ←/→, and Hold-to-Read (both dedicated mode & long-press)
  let latestHoldToReadMode = false;
  let latestIsPlaying = false;
  let latestTranslations: Translations | null = null;

  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartAt = 0;
  let suppressNextClickUntil = 0;
  let holdTimer: ReturnType<typeof setTimeout> | null = null;
  let isHolding = false;
  let activePointerType: 'touch' | 'mouse' | null = null;
  let swipeCancelledHold = false;

  const HOLD_DELAY_DEDICATED_MS = 70;
  const HOLD_DELAY_CLASSIC_MS = 260;
  const MOVE_CANCEL_HOLD_PX = 24;
  const SWIPE_THRESHOLD_PX = 54;

  function clearHoldTimer(): void {
    if (holdTimer !== null) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  }

  function updateWhisperText(): void {
    if (!latestTranslations) return;
    if (isHolding) {
      whisperEl.textContent = latestTranslations.holdingWhisper;
      return;
    }
    const touch = isCoarsePointer();
    whisperEl.textContent = touch
      ? latestTranslations.playingWhisperTouch
      : latestTranslations.playingWhisperDesktop;
  }

  function beginHoldPlay(): void {
    holdTimer = null;
    if (swipeCancelledHold) return;
    isHolding = true;
    stage.classList.add('is-holding');
    updateWhisperText();
    options.onHoldStart();
  }

  function endHoldPlay(suppressClick: boolean): void {
    clearHoldTimer();
    const wasHolding = isHolding;
    isHolding = false;
    activePointerType = null;
    stage.classList.remove('is-holding');
    if (wasHolding) {
      if (suppressClick) {
        suppressNextClickUntil = Date.now() + 450;
      }
      options.onHoldEnd();
      updateWhisperText();
    }
  }

  function startPressGesture(
    x: number,
    y: number,
    pointerType: 'touch' | 'mouse',
    target: EventTarget | null,
  ): void {
    if ((target as HTMLElement | null)?.closest('button')) return;
    clearHoldTimer();
    options.onGestureUnlock?.();

    touchStartX = x;
    touchStartY = y;
    touchStartAt = Date.now();
    swipeCancelledHold = false;
    activePointerType = pointerType;

    // Dedicated Hold-to-Read mode starts almost immediately on touch (or mouse when enabled);
    // in classic Tap mode, a deliberate 260ms touch-hold while paused also starts Hold-to-Read.
    if (latestHoldToReadMode) {
      if (!latestIsPlaying) {
        holdTimer = setTimeout(beginHoldPlay, HOLD_DELAY_DEDICATED_MS);
      }
    } else if (pointerType === 'touch' && !latestIsPlaying) {
      holdTimer = setTimeout(beginHoldPlay, HOLD_DELAY_CLASSIC_MS);
    }
  }

  function movePressGesture(x: number, y: number): void {
    if (activePointerType === null) return;
    const dx = x - touchStartX;
    const dy = y - touchStartY;
    const dist = Math.hypot(dx, dy);

    if (dist > MOVE_CANCEL_HOLD_PX) {
      clearHoldTimer();
      // If user immediately swiped horizontally right as hold started (< 200ms), cancel hold for clean swipe
      if (isHolding && Math.abs(dx) > Math.abs(dy) * 1.3 && Date.now() - touchStartAt < 220) {
        swipeCancelledHold = true;
        endHoldPlay(true);
      }
    }
  }

  function finishPressGesture(x: number, y: number, cancelled: boolean): void {
    if (activePointerType === null) return;
    const dx = x - touchStartX;
    const dy = y - touchStartY;
    const wasHolding = isHolding;
    const wasTouch = activePointerType === 'touch';

    clearHoldTimer();

    if (wasHolding) {
      endHoldPlay(true);
      return;
    }

    activePointerType = null;

    if (cancelled) return;

    // Horizontal swipe skips sentence
    if (wasTouch && Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.4) {
      suppressNextClickUntil = Date.now() + 450;
      if (dx > 0) {
        options.onSwipePrev();
      } else {
        options.onSwipeNext();
      }
      return;
    }

    // In dedicated Hold-to-Read mode, a brief tap while paused should not leave playback running
    // (user expects hold=play, release=pause); tapping while already playing (e.g. via Play btn) still pauses.
    if (latestHoldToReadMode && !latestIsPlaying) {
      suppressNextClickUntil = Date.now() + 450;
    }
  }

  stage.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) {
        endHoldPlay(true);
        return;
      }
      startPressGesture(e.touches[0].clientX, e.touches[0].clientY, 'touch', e.target);
    },
    { passive: true },
  );

  stage.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length !== 1) return;
      movePressGesture(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true },
  );

  stage.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches.length !== 1) {
        endHoldPlay(true);
        return;
      }
      finishPressGesture(e.changedTouches[0].clientX, e.changedTouches[0].clientY, false);
    },
    { passive: true },
  );

  stage.addEventListener(
    'touchcancel',
    () => {
      finishPressGesture(touchStartX, touchStartY, true);
    },
    { passive: true },
  );

  // Desktop mouse support when Hold-to-Read mode is explicitly enabled
  stage.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !latestHoldToReadMode) return;
    if (Date.now() < suppressNextClickUntil) return;
    startPressGesture(e.clientX, e.clientY, 'mouse', e.target);
  });

  window.addEventListener('mouseup', (e) => {
    if (activePointerType !== 'mouse') return;
    finishPressGesture(e.clientX, e.clientY, false);
  });

  window.addEventListener('blur', () => {
    if (isHolding || holdTimer !== null) {
      endHoldPlay(true);
    }
  });

  // Suppress native long-press context menu on the reading canvas
  stage.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  stage.addEventListener('click', (e) => {
    if (Date.now() < suppressNextClickUntil) {
      return;
    }
    if ((e.target as HTMLElement).closest('button')) return;
    if (latestHoldToReadMode && !latestIsPlaying) return;
    options.onStageTap();
  });

  function renderWord(
    tokens: Token[],
    index: number,
    chunk: Token[],
    settings: ReaderSettings,
    isFinished: boolean,
    isPlaying: boolean,
    t: Translations,
  ): void {
    latestHoldToReadMode = settings.holdToRead;
    latestIsPlaying = isPlaying;
    latestTranslations = t;

    const text = chunk.map((tk) => tk.text).join(' ');
    const parts = splitOrp(text);

    beforeEl.textContent = parts.before;
    pivotEl.textContent = parts.pivot;
    afterEl.textContent = parts.after;

    const stageWidth =
      wordDisplay.clientWidth || (typeof window !== 'undefined' ? window.innerWidth - 32 : 860);
    const effectiveBaseSize =
      typeof window !== 'undefined' && window.innerWidth <= 640
        ? Math.min(settings.fontSize, 44)
        : settings.fontSize;
    const scale = computeFitWordScale(parts, stageWidth, effectiveBaseSize);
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
      whisperEl.hidden = !isPlaying;
      updateWhisperText();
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
