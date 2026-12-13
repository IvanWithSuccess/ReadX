import { computeFitWordScale, splitOrp } from '../core/orp';
import {
  type CalibrationBreakdown,
  estimateCalibrationBreakdown,
  getSpeedPresets,
} from '../core/presets';
import { computeChunkDelayMs } from '../core/tokenizer';
import type { Language, Token } from '../core/types';
import { getCalibrationTokens } from '../data/samples';
import type { Translations } from '../i18n';
import { ICONS } from './icons';

export interface CalibrationViewController {
  element: HTMLElement;
  isOpen: () => boolean;
  open: (lang: Language, t: Translations, isFirstLaunch?: boolean) => void;
  close: () => void;
}

const START_WPM = 180;
const STEP_WPM = 15;
const STEP_DWELL_MS = 3800;
const MIN_WORDS_PER_STEP = 10;
const MAX_TEST_WPM = 720;

/**
 * Full-screen in-stage Speed Calibration view.
 * Renders directly over the full viewport using the exact same focal reticle
 * and locked word slot height as the main reader — zero popup box, zero vertical jumping.
 */
export function createCalibrationView(
  onApply: (calibratedBaseWpm: number) => void,
  onDismiss?: () => void,
): CalibrationViewController {
  const overlay = document.createElement('section');
  overlay.className = 'cal-fullscreen';
  overlay.id = 'calibration-view';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'cal-view-title');
  overlay.hidden = true;

  // Top bar
  const topBar = document.createElement('header');
  topBar.className = 'cal-top-bar';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'cal-top-title-wrap';
  const brandMark = document.createElement('span');
  brandMark.className = 'brand-mark';
  brandMark.setAttribute('aria-hidden', 'true');
  brandMark.innerHTML = 'R<span class="accent">X</span>';
  const titleEl = document.createElement('h1');
  titleEl.id = 'cal-view-title';
  titleEl.className = 'cal-top-title';
  titleWrap.append(brandMark, titleEl);

  const topRight = document.createElement('div');
  topRight.className = 'cal-top-right';
  const liveBadge = document.createElement('span');
  liveBadge.className = 'cal-live-pill';
  liveBadge.hidden = true;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn';
  closeBtn.innerHTML = ICONS.close;
  closeBtn.addEventListener('click', () => close());

  topRight.append(liveBadge, closeBtn);
  topBar.append(titleWrap, topRight);

  // Center area: switches smoothly between full-screen reticle stage & result card
  const centerArea = document.createElement('div');
  centerArea.className = 'cal-center';

  // Reticle stage (shared across Intro & Running so the reticle NEVER jumps)
  const reticleStage = document.createElement('div');
  reticleStage.className = 'cal-reticle-stage';

  const reticleFrame = document.createElement('div');
  reticleFrame.className = 'reticle-frame';

  const topLine = document.createElement('div');
  topLine.className = 'reticle-line reticle-line-top';
  topLine.setAttribute('aria-hidden', 'true');

  const wordSlot = document.createElement('div');
  wordSlot.className = 'word-slot';

  const wordDisplay = document.createElement('div');
  wordDisplay.className = 'word-display';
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

  reticleFrame.append(topLine, wordSlot, bottomLine);
  reticleStage.append(reticleFrame);

  // Result view (shown cleanly in center after Stop)
  const resultWrap = document.createElement('div');
  resultWrap.className = 'cal-result-wrap';
  resultWrap.hidden = true;

  centerArea.append(reticleStage, resultWrap);

  // Bottom dock (fixed structure so height stays calm & predictable)
  const bottomDock = document.createElement('footer');
  bottomDock.className = 'cal-bottom-dock';

  overlay.append(topBar, centerArea, bottomDock);

  let phase: 'intro' | 'running' | 'result' = 'intro';
  let currentLang: Language = 'ru';
  let currentT: Translations | null = null;
  let firstLaunchMode = false;
  let tokens: Token[] = [];
  let tokenIndex = 0;
  let currentWpm = START_WPM;
  let wordsAtCurrentStep = 0;
  let elapsedAtCurrentStepMs = 0;
  let breakdown: CalibrationBreakdown = estimateCalibrationBreakdown(340, START_WPM);
  let selectedComfortWpm = breakdown.comfortWpm;
  let timerId: ReturnType<typeof setTimeout> | null = null;
  let openState = false;

  function stopTimer(): void {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function paintFocalWord(rawText: string): void {
    const parts = splitOrp(rawText);
    beforeEl.textContent = parts.before;
    pivotEl.textContent = parts.pivot;
    afterEl.textContent = parts.after;

    const containerW = wordDisplay.clientWidth || Math.min(window.innerWidth - 32, 860);
    const rootFontSize = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--reader-font-size') || '54',
    );
    const basePx = window.innerWidth <= 640 ? Math.min(rootFontSize, 44) : rootFontSize;
    wordDisplay.style.setProperty('--word-scale', String(computeFitWordScale(parts, containerW, basePx)));
  }

  function finishTest(): void {
    stopTimer();
    breakdown = estimateCalibrationBreakdown(currentWpm, START_WPM);
    selectedComfortWpm = breakdown.comfortWpm;
    phase = 'result';
    render();
  }

  function close(): void {
    if (!openState) return;
    stopTimer();
    openState = false;
    phase = 'intro';
    overlay.hidden = true;
    onDismiss?.();
  }

  function startRun(): void {
    stopTimer();
    tokens = getCalibrationTokens(currentLang);
    tokenIndex = 0;
    currentWpm = START_WPM;
    wordsAtCurrentStep = 0;
    elapsedAtCurrentStepMs = 0;
    phase = 'running';
    render();
  }

  // Tapping directly on the stage during the test stops immediately
  reticleStage.addEventListener('click', () => {
    if (phase === 'running') {
      finishTest();
    }
  });

  function render(): void {
    const t = currentT;
    if (!t) return;

    titleEl.textContent = t.calTitle;
    closeBtn.setAttribute('aria-label', t.close);
    bottomDock.innerHTML = '';

    if (phase === 'intro') {
      liveBadge.hidden = false;
      liveBadge.textContent = `${START_WPM} → ${MAX_TEST_WPM} ${t.wpmUnit}`;
      reticleStage.hidden = false;
      resultWrap.hidden = true;
      paintFocalWord(t.calReadyWord);

      const lead = document.createElement('p');
      lead.className = 'cal-dock-lead';
      lead.textContent = t.calIntroLead;

      const desc = document.createElement('p');
      desc.className = 'cal-dock-desc';
      desc.textContent = t.calIntroDesc;

      const actions = document.createElement('div');
      actions.className = 'cal-actions';

      if (firstLaunchMode) {
        const skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.className = 'ghost-btn';
        skipBtn.textContent = t.calSkipBtn;
        skipBtn.addEventListener('click', () => close());
        actions.append(skipBtn);
      }

      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'primary-btn';
      startBtn.textContent = t.calStartBtn;
      startBtn.addEventListener('click', startRun);

      actions.append(startBtn);
      bottomDock.append(lead, desc, actions);
      startBtn.focus();
      return;
    }

    if (phase === 'running') {
      liveBadge.hidden = false;
      liveBadge.textContent = `${currentWpm} ${t.wpmUnit}`;
      reticleStage.hidden = false;
      resultWrap.hidden = true;

      const hint = document.createElement('div');
      hint.className = 'dock-whisper';
      hint.textContent = t.calRunningHint;

      const actions = document.createElement('div');
      actions.className = 'cal-actions';

      const slowerBtn = document.createElement('button');
      slowerBtn.type = 'button';
      slowerBtn.className = 'ghost-btn';
      slowerBtn.textContent = t.calSlowerBtn;
      slowerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        currentWpm = Math.max(START_WPM, currentWpm - STEP_WPM * 2);
        wordsAtCurrentStep = 0;
        elapsedAtCurrentStepMs = 0;
        liveBadge.textContent = `${currentWpm} ${t.wpmUnit}`;
      });

      const stopBtn = document.createElement('button');
      stopBtn.type = 'button';
      stopBtn.className = 'primary-btn';
      stopBtn.textContent = t.calStopBtn;
      stopBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        finishTest();
      });

      actions.append(slowerBtn, stopBtn);
      bottomDock.append(hint, actions);

      const stepLoop = () => {
        const tk = tokens[tokenIndex % tokens.length];
        if (!tk) {
          finishTest();
          return;
        }
        paintFocalWord(tk.text);
        liveBadge.textContent = `${currentWpm} ${t.wpmUnit}`;

        const delay = computeChunkDelayMs(
          tokens,
          tokenIndex % tokens.length,
          { wpm: currentWpm, chunkSize: 1, smartPauses: true, rampUp: tokenIndex < 5 },
          tokenIndex,
        );

        timerId = setTimeout(() => {
          timerId = null;
          if (phase !== 'running') return;
          tokenIndex += 1;
          wordsAtCurrentStep += 1;
          elapsedAtCurrentStepMs += delay;

          if (elapsedAtCurrentStepMs >= STEP_DWELL_MS && wordsAtCurrentStep >= MIN_WORDS_PER_STEP) {
            wordsAtCurrentStep = 0;
            elapsedAtCurrentStepMs = 0;
            if (currentWpm >= MAX_TEST_WPM) {
              finishTest();
              return;
            }
            currentWpm = Math.min(MAX_TEST_WPM, currentWpm + STEP_WPM);
          }

          stepLoop();
        }, delay);
      };

      stepLoop();
      return;
    }

    // phase === 'result'
    liveBadge.hidden = true;
    reticleStage.hidden = true;
    resultWrap.hidden = false;
    resultWrap.innerHTML = '';

    const heading = document.createElement('p');
    heading.className = 'cal-intro-lead';
    heading.textContent = t.calResultHeading;

    const heroRow = document.createElement('div');
    heroRow.className = 'setting-row';

    const hero = document.createElement('div');
    hero.className = 'cal-result-hero';
    hero.innerHTML = `<span class="cal-result-number">${selectedComfortWpm}</span><span class="cal-result-unit">${t.wpmUnit}</span>`;

    const nudgePill = document.createElement('div');
    nudgePill.className = 'wpm-pill';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'wpm-step-btn';
    minusBtn.textContent = '−';
    minusBtn.setAttribute('aria-label', '−10');
    minusBtn.addEventListener('click', () => {
      selectedComfortWpm = Math.max(120, selectedComfortWpm - 10);
      render();
    });

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'wpm-step-btn';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('aria-label', '+10');
    plusBtn.addEventListener('click', () => {
      selectedComfortWpm = Math.min(800, selectedComfortWpm + 10);
      render();
    });

    nudgePill.append(minusBtn, plusBtn);
    heroRow.append(hero, nudgePill);

    const breakdownLine = document.createElement('span');
    breakdownLine.className = 'setting-hint';
    breakdownLine.textContent = t.calResultBreakdown
      .replace('{stop}', `${breakdown.stopWpm} ${t.wpmUnit}`)
      .replace('{limit}', `${breakdown.estimatedLimitWpm} ${t.wpmUnit}`);

    const sub = document.createElement('p');
    sub.className = 'cal-intro-desc';
    sub.textContent = t.calResultSub;

    const presets = getSpeedPresets(selectedComfortWpm);
    const grid = document.createElement('div');
    grid.className = 'preset-grid';
    for (const preset of presets) {
      const card = document.createElement('div');
      card.className = 'preset-card';
      if (preset.id === 'comfort') {
        card.setAttribute('aria-pressed', 'true');
      }
      card.innerHTML = `
        <div class="preset-card-top">
          <span class="preset-card-name">${t.presetLabels[preset.id]}</span>
          <span class="preset-card-wpm">${preset.wpm}</span>
        </div>
        <span class="preset-card-hint">${t.presetHints[preset.id]}</span>
      `;
      grid.append(card);
    }

    resultWrap.append(heading, heroRow, breakdownLine, sub, grid);

    const actions = document.createElement('div');
    actions.className = 'cal-actions';

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'ghost-btn';
    retryBtn.textContent = t.calRetryBtn;
    retryBtn.addEventListener('click', startRun);

    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'primary-btn';
    applyBtn.textContent = t.calApplyBtn;
    applyBtn.addEventListener('click', () => {
      onApply(selectedComfortWpm);
      close();
    });

    actions.append(retryBtn, applyBtn);
    bottomDock.append(actions);
    applyBtn.focus();
  }

  window.addEventListener('keydown', (e) => {
    if (!openState) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (phase === 'intro') {
        startRun();
      } else if (phase === 'running') {
        finishTest();
      }
    }
  });

  window.addEventListener('resize', () => {
    if (!openState || phase === 'result') return;
    const text =
      phase === 'intro'
        ? (currentT?.calReadyWord ?? 'Ready')
        : (tokens[tokenIndex % Math.max(tokens.length, 1)]?.text ?? '');
    if (text) paintFocalWord(text);
  });

  return {
    element: overlay,
    isOpen: () => openState,
    open(lang, t, isFirstLaunch = false) {
      stopTimer();
      currentLang = lang;
      currentT = t;
      firstLaunchMode = isFirstLaunch;
      phase = 'intro';
      openState = true;
      overlay.hidden = false;
      render();
    },
    close,
  };
}
