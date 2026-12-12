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
import { attachLightDismissFallback } from './dialogs';
import { ICONS } from './icons';

export interface CalibrationModalController {
  dialog: HTMLDialogElement;
  open: (lang: Language, t: Translations, isFirstLaunch?: boolean) => void;
  close: () => void;
}

const START_WPM = 180;
const STEP_WPM = 15;
const STEP_DWELL_MS = 3800; // Gentle ~3.8s dwell at every speed tier
const MIN_WORDS_PER_STEP = 10;
const MAX_TEST_WPM = 720;

export function createCalibrationModal(
  onApply: (calibratedBaseWpm: number) => void,
  onDismiss?: () => void,
): CalibrationModalController {
  const dialog = document.createElement('dialog');
  dialog.className = 'cal-dialog';
  dialog.id = 'calibration-dialog';
  dialog.setAttribute('aria-labelledby', 'cal-dialog-title');
  attachLightDismissFallback(dialog);

  const header = document.createElement('div');
  header.className = 'sheet-header';
  const titleEl = document.createElement('h1');
  titleEl.id = 'cal-dialog-title';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn';
  closeBtn.innerHTML = ICONS.close;
  closeBtn.addEventListener('click', () => dialog.close());
  header.append(titleEl, closeBtn);

  const body = document.createElement('div');
  body.className = 'cal-body';
  dialog.append(header, body);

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

  function stopTimer(): void {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function finishTest(): void {
    stopTimer();
    breakdown = estimateCalibrationBreakdown(currentWpm, START_WPM);
    selectedComfortWpm = breakdown.comfortWpm;
    phase = 'result';
    render();
  }

  function render(): void {
    const t = currentT;
    if (!t) return;
    titleEl.textContent = t.calTitle;
    closeBtn.setAttribute('aria-label', t.close);
    body.innerHTML = '';

    if (phase === 'intro') {
      const lead = document.createElement('p');
      lead.className = 'cal-intro-lead';
      lead.textContent = t.calIntroLead;

      const desc = document.createElement('p');
      desc.className = 'cal-intro-desc';
      desc.textContent = t.calIntroDesc;

      const previewBox = document.createElement('div');
      previewBox.className = 'cal-stage-box';
      const topBar = document.createElement('div');
      topBar.className = 'cal-reticle-bar top';
      const sampleWord = document.createElement('div');
      sampleWord.className = 'cal-word-display';
      const parts = splitOrp(currentLang === 'ru' ? 'Приготовились' : 'Ready');
      sampleWord.innerHTML = `<span class="word-before">${parts.before}</span><span class="word-pivot">${parts.pivot}</span><span class="word-after">${parts.after}</span>`;
      const bottomBar = document.createElement('div');
      bottomBar.className = 'cal-reticle-bar bottom';
      previewBox.append(topBar, sampleWord, bottomBar);

      const actions = document.createElement('div');
      actions.className = 'cal-actions';
      if (firstLaunchMode) {
        const skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.className = 'ghost-btn';
        skipBtn.textContent = t.calSkipBtn;
        skipBtn.addEventListener('click', () => dialog.close());
        actions.append(skipBtn);
      } else {
        const spacer = document.createElement('span');
        spacer.className = 'setting-hint';
        spacer.textContent = `${START_WPM} → ${MAX_TEST_WPM} ${t.wpmUnit} · +${STEP_WPM}`;
        actions.append(spacer);
      }

      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'primary-btn';
      startBtn.textContent = t.calStartBtn;
      startBtn.autofocus = true;
      startBtn.addEventListener('click', startRun);

      actions.append(startBtn);
      body.append(lead, desc, previewBox, actions);
      return;
    }

    if (phase === 'running') {
      const stageBox = document.createElement('div');
      stageBox.className = 'cal-stage-box';

      const meterRow = document.createElement('div');
      meterRow.className = 'cal-meter-row';
      const liveWpmEl = document.createElement('span');
      liveWpmEl.className = 'cal-live-wpm';
      liveWpmEl.textContent = `${currentWpm} ${t.wpmUnit}`;
      const stepHint = document.createElement('span');
      stepHint.textContent = `+${STEP_WPM} ${t.wpmUnit}`;
      meterRow.append(liveWpmEl, stepHint);

      const topBar = document.createElement('div');
      topBar.className = 'cal-reticle-bar top';

      const wordDisplay = document.createElement('div');
      wordDisplay.className = 'cal-word-display';
      const beforeEl = document.createElement('span');
      beforeEl.className = 'word-before';
      const pivotEl = document.createElement('span');
      pivotEl.className = 'word-pivot';
      const afterEl = document.createElement('span');
      afterEl.className = 'word-after';
      wordDisplay.append(beforeEl, pivotEl, afterEl);

      const bottomBar = document.createElement('div');
      bottomBar.className = 'cal-reticle-bar bottom';

      const hintEl = document.createElement('span');
      hintEl.className = 'setting-hint';
      hintEl.textContent = t.calRunningHint;

      stageBox.append(meterRow, topBar, wordDisplay, bottomBar, hintEl);

      const actions = document.createElement('div');
      actions.className = 'cal-actions';

      const slowerBtn = document.createElement('button');
      slowerBtn.type = 'button';
      slowerBtn.className = 'ghost-btn';
      slowerBtn.textContent = t.calSlowerBtn;
      slowerBtn.addEventListener('click', () => {
        currentWpm = Math.max(START_WPM, currentWpm - STEP_WPM * 2);
        wordsAtCurrentStep = 0;
        elapsedAtCurrentStepMs = 0;
        liveWpmEl.textContent = `${currentWpm} ${t.wpmUnit}`;
      });

      const stopBtn = document.createElement('button');
      stopBtn.type = 'button';
      stopBtn.className = 'primary-btn';
      stopBtn.textContent = t.calStopBtn;
      stopBtn.addEventListener('click', finishTest);

      actions.append(slowerBtn, stopBtn);
      body.append(stageBox, actions);

      const paintToken = () => {
        const tk = tokens[tokenIndex % tokens.length];
        if (!tk) {
          finishTest();
          return;
        }
        const parts = splitOrp(tk.text);
        beforeEl.textContent = parts.before;
        pivotEl.textContent = parts.pivot;
        afterEl.textContent = parts.after;
        const boxWidth = wordDisplay.clientWidth || Math.min(window.innerWidth - 48, 560);
        const basePx = window.innerWidth <= 640 ? 32 : 42;
        wordDisplay.style.setProperty('--word-scale', String(computeFitWordScale(parts, boxWidth, basePx)));
        liveWpmEl.textContent = `${currentWpm} ${t.wpmUnit}`;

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

          paintToken();
        }, delay);
      };

      paintToken();
      return;
    }

    // phase === 'result'
    const heading = document.createElement('p');
    heading.className = 'cal-intro-lead';
    heading.textContent = t.calResultHeading;

    const heroRow = document.createElement('div');
    heroRow.className = 'setting-row';

    const hero = document.createElement('div');
    hero.className = 'cal-result-hero';
    hero.innerHTML = `<span class="cal-result-number">${selectedComfortWpm}</span><span class="cal-result-unit">${t.wpmUnit}</span>`;

    // Fine-tune ±10 WPM right on the result screen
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
      dialog.close();
    });

    actions.append(retryBtn, applyBtn);
    body.append(heading, heroRow, breakdownLine, sub, grid, actions);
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

  dialog.addEventListener('keydown', (e) => {
    if (phase === 'running' && e.code === 'Space') {
      e.preventDefault();
      finishTest();
    }
  });

  dialog.addEventListener('close', () => {
    stopTimer();
    phase = 'intro';
    onDismiss?.();
  });

  return {
    dialog,
    open(lang, t, isFirstLaunch = false) {
      stopTimer();
      currentLang = lang;
      currentT = t;
      firstLaunchMode = isFirstLaunch;
      phase = 'intro';
      render();
      if (!dialog.open) dialog.showModal();
    },
    close() {
      stopTimer();
      if (dialog.open) dialog.close();
    },
  };
}
