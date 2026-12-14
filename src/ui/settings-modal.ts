import { APP_VERSION, getLandingPageUrl, resolveGithubRepoUrl } from '../config/app-meta';
import { DEFAULT_BASE_WPM, getActivePresetId, getSpeedPresets, MAX_WPM, MIN_WPM } from '../core/presets';
import type { BeatMode, FontId, ReaderSettings, ThemeId } from '../core/types';
import { isSupportedLanguage, SUPPORTED_LANGUAGES, type Translations } from '../i18n';
import {
  DEFAULT_BEAT_VOLUME,
  DEFAULT_FONT_SIZE,
  DEFAULT_ORP_COLOR,
  ORP_COLOR_PRESETS,
} from '../storage/settings';
import { attachLightDismissFallback } from './dialogs';
import { ICONS } from './icons';
import { isRunningStandalone } from './install-modal';

export interface SettingsModalController {
  dialog: HTMLDialogElement;
  open: (settings: ReaderSettings, t: Translations) => void;
  refresh: (settings: ReaderSettings, t: Translations) => void;
  close: () => void;
}

function setRangeFill(input: HTMLInputElement, value: number, min: number, max: number): void {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--slider-pct', `${pct.toFixed(1)}%`);
}

export function createSettingsModal(callbacks: {
  onChange: (patch: Partial<ReaderSettings>) => void;
  onStartCalibration: () => void;
  onResetAll: () => void;
  onCheckUpdates: () => Promise<'updating' | 'up-to-date' | 'unavailable'>;
  onPreviewBeat: (mode: BeatMode) => void;
  onOpenInstallGuide: () => void;
  onOpenFeedback: () => void;
}): SettingsModalController {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet-dialog sheet-right';
  dialog.id = 'settings-dialog';
  dialog.setAttribute('aria-labelledby', 'settings-dialog-title');
  attachLightDismissFallback(dialog);

  const header = document.createElement('div');
  header.className = 'sheet-header';
  const titleEl = document.createElement('h1');
  titleEl.id = 'settings-dialog-title';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn';
  closeBtn.innerHTML = ICONS.close;
  closeBtn.addEventListener('click', () => dialog.close());
  header.append(titleEl, closeBtn);

  const body = document.createElement('div');
  body.className = 'sheet-body';
  dialog.append(header, body);

  let isDraggingRange = false;
  let deferredRefresh: { settings: ReaderSettings; t: Translations } | null = null;

  body.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement)?.classList.contains('rx-range')) {
      isDraggingRange = true;
    }
  });

  const endRangeDrag = () => {
    if (!isDraggingRange) return;
    isDraggingRange = false;
    if (deferredRefresh && dialog.open) {
      const next = deferredRefresh;
      deferredRefresh = null;
      render(next.settings, next.t);
    }
  };

  window.addEventListener('pointerup', endRangeDrag);
  window.addEventListener('pointercancel', endRangeDrag);
  body.addEventListener('change', (e) => {
    if ((e.target as HTMLElement)?.classList.contains('rx-range')) {
      endRangeDrag();
    }
  });

  function render(settings: ReaderSettings, t: Translations): void {
    const prevScrollTop = body.scrollTop;
    titleEl.textContent = t.settingsTitle;
    closeBtn.setAttribute('aria-label', t.close);
    body.innerHTML = '';

    const presets = getSpeedPresets(settings.calibratedBaseWpm);
    const activePreset = getActivePresetId(settings.wpm, settings.calibratedBaseWpm);
    const comfortWpm = settings.calibratedBaseWpm ?? DEFAULT_BASE_WPM;

    // 1. Speed & Calibration
    const speedBlock = document.createElement('section');
    speedBlock.className = 'settings-block';
    const speedHead = document.createElement('div');
    speedHead.className = 'settings-block-head';
    speedHead.innerHTML = `<h2 class="settings-section-title">${t.sectionSpeed}</h2>`;

    const speedBadge = document.createElement('span');
    speedBadge.className = 'badge';
    speedBadge.textContent = settings.calibratedBaseWpm ? t.calibratedBadge : t.defaultBadge;
    speedHead.append(speedBadge);

    const speedGroup = document.createElement('div');
    speedGroup.className = 'settings-group';

    // Speed slider cell
    const wpmCell = document.createElement('div');
    wpmCell.className = 'settings-cell';
    const wpmTop = document.createElement('div');
    wpmTop.className = 'setting-row';
    const wpmLabel = document.createElement('label');
    wpmLabel.className = 'setting-label';
    wpmLabel.htmlFor = 'setting-wpm';
    wpmLabel.textContent = t.speedLabel;
    const wpmVal = document.createElement('span');
    wpmVal.className = 'setting-mono-val';
    wpmVal.textContent = `${settings.wpm} ${t.wpmUnit}`;
    wpmTop.append(wpmLabel, wpmVal);

    const wpmRange = document.createElement('input');
    wpmRange.id = 'setting-wpm';
    wpmRange.type = 'range';
    wpmRange.className = 'rx-range';
    wpmRange.min = String(MIN_WPM);
    wpmRange.max = String(MAX_WPM);
    wpmRange.step = '10';
    wpmRange.value = String(settings.wpm);
    setRangeFill(wpmRange, settings.wpm, MIN_WPM, MAX_WPM);
    wpmRange.addEventListener('input', () => {
      const wpm = Number(wpmRange.value);
      wpmVal.textContent = `${wpm} ${t.wpmUnit}`;
      setRangeFill(wpmRange, wpm, MIN_WPM, MAX_WPM);
      callbacks.onChange({ wpm });
    });

    const guideHint = document.createElement('span');
    guideHint.className = 'setting-hint';
    guideHint.textContent = t.speedGuideText;
    wpmCell.append(wpmTop, wpmRange, guideHint);

    // Presets cell
    const presetsCell = document.createElement('div');
    presetsCell.className = 'settings-cell';
    const presetsGrid = document.createElement('div');
    presetsGrid.className = 'preset-grid';
    for (const preset of presets) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-card';
      btn.setAttribute('aria-pressed', String(activePreset === preset.id));
      btn.innerHTML = `
        <div class="preset-card-top">
          <span class="preset-card-name">${t.presetLabels[preset.id]}</span>
          <span class="preset-card-wpm">${preset.wpm}</span>
        </div>
        <span class="preset-card-hint">${t.presetHints[preset.id]}</span>
      `;
      btn.addEventListener('click', () => callbacks.onChange({ wpm: preset.wpm }));
      presetsGrid.append(btn);
    }

    const calRow = document.createElement('div');
    calRow.className = 'calibration-cta-row';

    const calBtn = document.createElement('button');
    calBtn.type = 'button';
    calBtn.className = 'ghost-btn';
    calBtn.innerHTML = `${ICONS.gauge}<span>${settings.calibratedBaseWpm ? t.retakeSpeedTest : t.runSpeedTest}</span>`;
    calBtn.addEventListener('click', () => {
      dialog.close();
      callbacks.onStartCalibration();
    });

    const resetSpeedBtn = document.createElement('button');
    resetSpeedBtn.type = 'button';
    resetSpeedBtn.className = 'ghost-btn';
    resetSpeedBtn.style.flex = '0 0 auto';
    resetSpeedBtn.innerHTML = `${ICONS.reset}<span>${comfortWpm}</span>`;
    resetSpeedBtn.setAttribute('aria-label', t.resetSpeed);
    resetSpeedBtn.addEventListener('click', () => callbacks.onChange({ wpm: comfortWpm }));

    calRow.append(calBtn, resetSpeedBtn);
    presetsCell.append(presetsGrid, calRow);
    speedGroup.append(wpmCell, presetsCell);
    speedBlock.append(speedHead, speedGroup);

    // 2. Rhythm
    const rhythmBlock = document.createElement('section');
    rhythmBlock.className = 'settings-block';
    const rhythmHead = document.createElement('div');
    rhythmHead.className = 'settings-block-head';
    rhythmHead.innerHTML = `<h2 class="settings-section-title">${t.sectionRhythm}</h2>`;
    if (settings.chunkSize !== 1 || !settings.smartPauses || !settings.rampUp) {
      rhythmHead.append(
        createSectionResetButton(t.resetSection, () =>
          callbacks.onChange({ chunkSize: 1, smartPauses: true, rampUp: true }),
        ),
      );
    }
    rhythmBlock.append(rhythmHead);
    const rhythmGroup = document.createElement('div');
    rhythmGroup.className = 'settings-group';

    const chunkCell = document.createElement('div');
    chunkCell.className = 'settings-cell';
    const chunkLabel = document.createElement('span');
    chunkLabel.className = 'setting-label';
    chunkLabel.textContent = t.chunkSizeLabel;
    const chunkSeg = document.createElement('div');
    chunkSeg.className = 'segmented';
    const chunkOptions: Array<{ value: 1 | 2 | 3; label: string }> = [
      { value: 1, label: t.chunkWord1 },
      { value: 2, label: t.chunkWord2 },
      { value: 3, label: t.chunkWord3 },
    ];
    for (const opt of chunkOptions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt.label;
      btn.setAttribute('aria-pressed', String(settings.chunkSize === opt.value));
      btn.addEventListener('click', () => callbacks.onChange({ chunkSize: opt.value }));
      chunkSeg.append(btn);
    }
    chunkCell.append(chunkLabel, chunkSeg);

    rhythmGroup.append(
      chunkCell,
      createSwitchCell(
        'setting-smart-pauses',
        t.smartPausesLabel,
        t.smartPausesHint,
        settings.smartPauses,
        (checked) => callbacks.onChange({ smartPauses: checked }),
      ),
      createSwitchCell(
        'setting-ramp-up',
        t.rampUpLabel,
        t.rampUpHint,
        settings.rampUp,
        (checked) => callbacks.onChange({ rampUp: checked }),
      ),
    );
    rhythmBlock.append(rhythmGroup);

    // 3. Optional Focus Beat (Audio rhythm)
    const beatBlock = document.createElement('section');
    beatBlock.className = 'settings-block';
    const beatHead = document.createElement('div');
    beatHead.className = 'settings-block-head';
    beatHead.innerHTML = `<h2 class="settings-section-title">${t.sectionBeat}</h2>`;
    const beatHeadRight = document.createElement('div');
    beatHeadRight.className = 'value-with-reset';
    if (settings.beatMode !== 'off' || Math.abs(settings.beatVolume - DEFAULT_BEAT_VOLUME) > 0.01) {
      beatHeadRight.append(
        createSectionResetButton(t.resetSection, () => {
          callbacks.onChange({ beatMode: 'off', beatVolume: DEFAULT_BEAT_VOLUME });
          callbacks.onPreviewBeat('off');
        }),
      );
    }
    const optBadge = document.createElement('span');
    optBadge.className = 'badge';
    optBadge.textContent = t.optionalBadge;
    beatHeadRight.append(optBadge);
    beatHead.append(beatHeadRight);
    const beatGroup = document.createElement('div');
    beatGroup.className = 'settings-group';

    const beatModesCell = document.createElement('div');
    beatModesCell.className = 'settings-cell';

    // Quick Off button + 2x2 curated beat options
    const offBtn = document.createElement('button');
    offBtn.type = 'button';
    offBtn.className = 'preset-card';
    offBtn.style.width = '100%';
    offBtn.setAttribute('aria-pressed', String(settings.beatMode === 'off'));
    offBtn.innerHTML = `
      <div class="preset-card-top">
        <span class="preset-card-name">${t.beatModes.off}</span>
        <span class="preset-card-hint">${t.beatHints.off}</span>
      </div>
    `;
    offBtn.addEventListener('click', () => {
      callbacks.onChange({ beatMode: 'off' });
      callbacks.onPreviewBeat('off');
    });

    const beatGrid = document.createElement('div');
    beatGrid.className = 'preset-grid';
    const activeBeatModes: BeatMode[] = ['pulse', 'lofi', 'tick', 'ambient'];
    for (const mode of activeBeatModes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-card';
      btn.setAttribute('aria-pressed', String(settings.beatMode === mode));
      btn.innerHTML = `
        <span class="preset-card-name">${t.beatModes[mode]}</span>
        <span class="preset-card-hint">${t.beatHints[mode]}</span>
      `;
      btn.addEventListener('click', () => {
        callbacks.onChange({ beatMode: mode });
        callbacks.onPreviewBeat(mode);
      });
      beatGrid.append(btn);
    }

    beatModesCell.append(offBtn, beatGrid);
    beatGroup.append(beatModesCell);

    if (settings.beatMode !== 'off') {
      const volCell = document.createElement('div');
      volCell.className = 'settings-cell';

      const volTop = document.createElement('div');
      volTop.className = 'setting-row';
      const volLabel = document.createElement('label');
      volLabel.className = 'setting-label';
      volLabel.htmlFor = 'setting-beat-volume';
      volLabel.textContent = t.beatVolumeLabel;

      const defaultVolPct = Math.round(DEFAULT_BEAT_VOLUME * 100);
      const volPct = Math.round(settings.beatVolume * 100);
      const volRight = document.createElement('div');
      volRight.className = 'value-with-reset';
      const volVal = document.createElement('span');
      volVal.className = 'setting-mono-val';
      volVal.textContent = `${volPct}%`;
      const volResetBtn = createInlineResetButton(
        `${defaultVolPct}%`,
        `${t.resetValueTo} ${defaultVolPct}%`,
        volPct === defaultVolPct,
        () => callbacks.onChange({ beatVolume: DEFAULT_BEAT_VOLUME }),
      );
      volRight.append(volResetBtn, volVal);
      volTop.append(volLabel, volRight);

      const volRange = document.createElement('input');
      volRange.id = 'setting-beat-volume';
      volRange.type = 'range';
      volRange.className = 'rx-range';
      volRange.min = '5';
      volRange.max = '100';
      volRange.step = '5';
      volRange.value = String(volPct);
      setRangeFill(volRange, volPct, 5, 100);
      volRange.addEventListener('input', () => {
        const pct = Number(volRange.value);
        volVal.textContent = `${pct}%`;
        volResetBtn.hidden = pct === defaultVolPct;
        setRangeFill(volRange, pct, 5, 100);
        callbacks.onChange({ beatVolume: pct / 100 });
      });

      const previewBtn = document.createElement('button');
      previewBtn.type = 'button';
      previewBtn.className = 'ghost-btn';
      previewBtn.style.alignSelf = 'flex-start';
      previewBtn.innerHTML = `${ICONS.beat}<span>${t.beatPreviewBtn}</span>`;
      previewBtn.addEventListener('click', () => callbacks.onPreviewBeat(settings.beatMode));

      volCell.append(volTop, volRange, previewBtn);
      beatGroup.append(volCell);
    }

    beatBlock.append(beatHead, beatGroup);

    // 4. Appearance
    const lookBlock = document.createElement('section');
    lookBlock.className = 'settings-block';
    const lookHead = document.createElement('div');
    lookHead.className = 'settings-block-head';
    lookHead.innerHTML = `<h2 class="settings-section-title">${t.sectionAppearance}</h2>`;
    const isLookModified =
      settings.theme !== 'dark' ||
      settings.font !== 'sans' ||
      settings.fontSize !== DEFAULT_FONT_SIZE ||
      settings.orpColor.toLowerCase() !== DEFAULT_ORP_COLOR;
    if (isLookModified) {
      lookHead.append(
        createSectionResetButton(t.resetSection, () =>
          callbacks.onChange({
            theme: 'dark',
            font: 'sans',
            fontSize: DEFAULT_FONT_SIZE,
            orpColor: DEFAULT_ORP_COLOR,
          }),
        ),
      );
    }
    lookBlock.append(lookHead);
    const lookGroup = document.createElement('div');
    lookGroup.className = 'settings-group';

    // Theme preview cards
    const themeCell = document.createElement('div');
    themeCell.className = 'settings-cell';
    const themeLabel = document.createElement('span');
    themeLabel.className = 'setting-label';
    themeLabel.textContent = t.themeLabel;
    const themeGrid = document.createElement('div');
    themeGrid.className = 'theme-grid';
    const themes: Array<{ id: ThemeId; label: string }> = [
      { id: 'dark', label: t.themeDark },
      { id: 'amoled', label: t.themeAmoled },
      { id: 'light', label: t.themeLight },
      { id: 'sepia', label: t.themeSepia },
    ];
    for (const item of themes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-card';
      btn.setAttribute('aria-pressed', String(settings.theme === item.id));
      btn.innerHTML = `
        <span class="theme-preview ${item.id}" aria-hidden="true">un<span class="orp">l</span>ine</span>
        <span>${item.label}</span>
      `;
      btn.addEventListener('click', () => callbacks.onChange({ theme: item.id }));
      themeGrid.append(btn);
    }
    themeCell.append(themeLabel, themeGrid);

    // Typeface + size
    const fontCell = document.createElement('div');
    fontCell.className = 'settings-cell';
    const fontLabel = document.createElement('span');
    fontLabel.className = 'setting-label';
    fontLabel.textContent = t.fontLabel;
    const fontSeg = document.createElement('div');
    fontSeg.className = 'segmented';
    const fonts: Array<{ id: FontId; label: string }> = [
      { id: 'sans', label: t.fontSans },
      { id: 'serif', label: t.fontSerif },
      { id: 'mono', label: t.fontMono },
    ];
    for (const f of fonts) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = f.label;
      btn.setAttribute('aria-pressed', String(settings.font === f.id));
      btn.addEventListener('click', () => callbacks.onChange({ font: f.id }));
      fontSeg.append(btn);
    }

    const sizeTop = document.createElement('div');
    sizeTop.className = 'setting-row';
    sizeTop.style.marginTop = '4px';
    const sizeLabel = document.createElement('label');
    sizeLabel.className = 'setting-label';
    sizeLabel.htmlFor = 'setting-font-size';
    sizeLabel.textContent = t.fontSizeLabel;

    const sizeRight = document.createElement('div');
    sizeRight.className = 'value-with-reset';
    const sizeVal = document.createElement('span');
    sizeVal.className = 'setting-mono-val';
    sizeVal.textContent = `${settings.fontSize}px`;
    const sizeResetBtn = createInlineResetButton(
      `${DEFAULT_FONT_SIZE}px`,
      `${t.resetValueTo} ${DEFAULT_FONT_SIZE}px`,
      settings.fontSize === DEFAULT_FONT_SIZE,
      () => callbacks.onChange({ fontSize: DEFAULT_FONT_SIZE }),
    );
    sizeRight.append(sizeResetBtn, sizeVal);
    sizeTop.append(sizeLabel, sizeRight);

    const sizeRange = document.createElement('input');
    sizeRange.id = 'setting-font-size';
    sizeRange.type = 'range';
    sizeRange.className = 'rx-range';
    sizeRange.min = '28';
    sizeRange.max = '96';
    sizeRange.step = '2';
    sizeRange.value = String(settings.fontSize);
    setRangeFill(sizeRange, settings.fontSize, 28, 96);
    sizeRange.addEventListener('input', () => {
      const fontSize = Number(sizeRange.value);
      sizeVal.textContent = `${fontSize}px`;
      sizeResetBtn.hidden = fontSize === DEFAULT_FONT_SIZE;
      setRangeFill(sizeRange, fontSize, 28, 96);
      callbacks.onChange({ fontSize });
    });
    fontCell.append(fontLabel, fontSeg, sizeTop, sizeRange);

    // Accent color
    const colorCell = document.createElement('div');
    colorCell.className = 'settings-cell';
    const colorRow = document.createElement('div');
    colorRow.className = 'setting-row';
    const colorLabel = document.createElement('span');
    colorLabel.className = 'setting-label';
    colorLabel.textContent = t.orpColorLabel;
    const swatches = document.createElement('div');
    swatches.className = 'color-swatches';
    for (const preset of ORP_COLOR_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch';
      btn.style.setProperty('--swatch-color', preset.value);
      btn.setAttribute('aria-label', preset.id);
      btn.setAttribute('aria-pressed', String(settings.orpColor.toLowerCase() === preset.value));
      btn.addEventListener('click', () => callbacks.onChange({ orpColor: preset.value }));
      swatches.append(btn);
    }
    colorRow.append(colorLabel, swatches);
    colorCell.append(colorRow);

    lookGroup.append(themeCell, fontCell, colorCell);
    lookBlock.append(lookGroup);

    // 5. Focus stage & language
    const stageBlock = document.createElement('section');
    stageBlock.className = 'settings-block';
    const stageHead = document.createElement('div');
    stageHead.className = 'settings-block-head';
    stageHead.innerHTML = `<h2 class="settings-section-title">${t.sectionReading}</h2>`;
    if (!settings.showReticle || settings.showContext || settings.holdToRead) {
      stageHead.append(
        createSectionResetButton(t.resetSection, () =>
          callbacks.onChange({ showReticle: true, showContext: false, holdToRead: false }),
        ),
      );
    }
    stageBlock.append(stageHead);
    const stageGroup = document.createElement('div');
    stageGroup.className = 'settings-group';

    const langCell = document.createElement('div');
    langCell.className = 'settings-cell';
    const langRow = document.createElement('div');
    langRow.className = 'setting-row';
    const langLabel = document.createElement('label');
    langLabel.className = 'setting-label';
    langLabel.htmlFor = 'setting-language';
    langLabel.textContent = t.languageLabel;

    const langSelect = document.createElement('select');
    langSelect.id = 'setting-language';
    langSelect.className = 'rx-select';
    for (const opt of SUPPORTED_LANGUAGES) {
      const optionEl = document.createElement('option');
      optionEl.value = opt.code;
      optionEl.textContent = opt.nativeName;
      optionEl.selected = settings.language === opt.code;
      langSelect.append(optionEl);
    }
    langSelect.addEventListener('change', () => {
      if (isSupportedLanguage(langSelect.value)) {
        callbacks.onChange({ language: langSelect.value });
      }
    });
    langRow.append(langLabel, langSelect);
    langCell.append(langRow);

    stageGroup.append(
      createSwitchCell(
        'setting-reticle',
        t.reticleLabel,
        t.reticleHint,
        settings.showReticle,
        (checked) => callbacks.onChange({ showReticle: checked }),
      ),
      createSwitchCell(
        'setting-context',
        t.contextLabel,
        t.contextHint,
        settings.showContext,
        (checked) => callbacks.onChange({ showContext: checked }),
      ),
      createSwitchCell(
        'setting-hold-to-read',
        t.holdToReadLabel,
        t.holdToReadHint,
        settings.holdToRead,
        (checked) => callbacks.onChange({ holdToRead: checked }),
      ),
      langCell,
    );
    stageBlock.append(stageGroup);

    // 5. Shortcuts
    const shortcutsBlock = document.createElement('section');
    shortcutsBlock.className = 'settings-block';
    shortcutsBlock.innerHTML = `
      <div class="settings-block-head"><h2 class="settings-section-title">${t.sectionShortcuts}</h2></div>
      <div class="settings-group">
        <div class="settings-cell">
          <div class="shortcuts-grid">
            <span>${t.shortcutPlay}</span><span><kbd>Space</kbd></span>
            <span>${t.shortcutSpeed}</span><span><kbd>↑</kbd> <kbd>↓</kbd></span>
            <span>${t.shortcutSeek}</span><span><kbd>←</kbd> <kbd>→</kbd></span>
            <span>${t.shortcutSentence}</span><span><kbd>[</kbd> <kbd>]</kbd></span>
            <span>${t.shortcutBookmark}</span><span><kbd>B</kbd></span>
            <span>${t.shortcutBeat}</span><span><kbd>M</kbd></span>
            <span>${t.shortcutFullscreen}</span><span><kbd>F</kbd></span>
          </div>
        </div>
      </div>
    `;

    // 6. About & Auto-Updates (explicit new-tab links, never accidentally triggered while reading)
    const aboutBlock = document.createElement('section');
    aboutBlock.className = 'settings-block';
    aboutBlock.innerHTML = `<div class="settings-block-head"><h2 class="settings-section-title">${t.sectionAbout}</h2></div>`;

    const aboutGroup = document.createElement('div');
    aboutGroup.className = 'settings-group';

    if (!isRunningStandalone()) {
      const installRowBtn = document.createElement('button');
      installRowBtn.type = 'button';
      installRowBtn.className = 'settings-link-cell';
      installRowBtn.innerHTML = `
        <span class="setting-label-group">
          <span class="setting-label">${t.installModalTitle}</span>
          <span class="setting-hint">${t.installSettingsHint}</span>
        </span>
        ${ICONS.download}
      `;
      installRowBtn.addEventListener('click', () => {
        dialog.close();
        callbacks.onOpenInstallGuide();
      });
      aboutGroup.append(installRowBtn);
    }

    const feedbackRowBtn = document.createElement('button');
    feedbackRowBtn.type = 'button';
    feedbackRowBtn.className = 'settings-link-cell';
    feedbackRowBtn.innerHTML = `
      <span class="setting-label-group">
        <span class="setting-label">${t.feedbackSettingsLabel}</span>
        <span class="setting-hint">${t.feedbackSettingsHint}</span>
      </span>
      ${ICONS.feedback}
    `;
    feedbackRowBtn.addEventListener('click', () => {
      dialog.close();
      callbacks.onOpenFeedback();
    });

    const siteLink = document.createElement('a');
    siteLink.className = 'settings-link-cell';
    siteLink.href = getLandingPageUrl();
    siteLink.target = '_blank';
    siteLink.rel = 'noopener noreferrer';
    siteLink.innerHTML = `
      <span class="setting-label-group">
        <span class="setting-label">${t.aboutSiteLabel}</span>
        <span class="setting-hint">${t.aboutSiteHint}</span>
      </span>
      ${ICONS.externalLink}
    `;

    const githubLink = document.createElement('a');
    githubLink.className = 'settings-link-cell';
    githubLink.href = resolveGithubRepoUrl();
    githubLink.target = '_blank';
    githubLink.rel = 'noopener noreferrer';
    githubLink.innerHTML = `
      <span class="setting-label-group">
        <span class="setting-label">${t.aboutGithubLabel}</span>
        <span class="setting-hint">${t.aboutGithubHint}</span>
      </span>
      ${ICONS.github}
    `;

    const updateCell = document.createElement('div');
    updateCell.className = 'settings-cell';

    const verRow = document.createElement('div');
    verRow.className = 'setting-row';
    const verLabelGroup = document.createElement('div');
    verLabelGroup.className = 'setting-label-group';
    const verLabel = document.createElement('span');
    verLabel.className = 'setting-label';
    verLabel.textContent = t.aboutVersionLabel;
    const verHint = document.createElement('span');
    verHint.className = 'setting-hint';
    verHint.textContent = t.autoUpdateHint;
    verLabelGroup.append(verLabel, verHint);

    const verPill = document.createElement('span');
    verPill.className = 'version-pill';
    verPill.textContent = `v${APP_VERSION}`;
    verRow.append(verLabelGroup, verPill);

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'ghost-btn';
    checkBtn.style.alignSelf = 'flex-start';
    checkBtn.textContent = t.checkUpdatesBtn;
    checkBtn.addEventListener('click', async () => {
      checkBtn.disabled = true;
      checkBtn.textContent = t.checkingUpdates;
      const result = await callbacks.onCheckUpdates();
      if (result === 'updating') {
        checkBtn.textContent = t.updateInstalling;
      } else if (result === 'up-to-date') {
        checkBtn.textContent = t.updateUpToDate;
        setTimeout(() => {
          checkBtn.disabled = false;
          checkBtn.textContent = t.checkUpdatesBtn;
        }, 2500);
      } else {
        checkBtn.textContent = t.updateUnavailable;
        setTimeout(() => {
          checkBtn.disabled = false;
          checkBtn.textContent = t.checkUpdatesBtn;
        }, 2500);
      }
    });

    updateCell.append(verRow, checkBtn);
    aboutGroup.append(feedbackRowBtn, siteLink, githubLink, updateCell);
    aboutBlock.append(aboutGroup);

    // Footer with global Reset to Defaults
    const footer = document.createElement('div');
    footer.className = 'settings-footer';

    const resetAllBtn = document.createElement('button');
    resetAllBtn.type = 'button';
    resetAllBtn.className = 'text-action-btn';
    resetAllBtn.textContent = t.resetAllDefaults;
    resetAllBtn.addEventListener('click', () => callbacks.onResetAll());

    const metaSpan = document.createElement('span');
    metaSpan.textContent = t.openSourceFooter;

    footer.append(resetAllBtn, metaSpan);

    body.append(speedBlock, rhythmBlock, beatBlock, lookBlock, stageBlock, shortcutsBlock, aboutBlock, footer);
    body.scrollTop = prevScrollTop;
  }

  return {
    dialog,
    open(settings, t) {
      isDraggingRange = false;
      deferredRefresh = null;
      render(settings, t);
      body.scrollTop = 0;
      if (!dialog.open) dialog.showModal();
    },
    refresh(settings, t) {
      if (!dialog.open) return;
      if (isDraggingRange) {
        deferredRefresh = { settings, t };
        return;
      }
      render(settings, t);
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}

function createSwitchCell(
  id: string,
  label: string,
  hint: string,
  checked: boolean,
  onToggle: (checked: boolean) => void,
): HTMLElement {
  const cell = document.createElement('div');
  cell.className = 'settings-cell';

  const row = document.createElement('div');
  row.className = 'setting-row';

  const group = document.createElement('div');
  group.className = 'setting-label-group';

  const labelEl = document.createElement('label');
  labelEl.className = 'setting-label';
  labelEl.htmlFor = id;
  labelEl.textContent = label;

  const hintEl = document.createElement('span');
  hintEl.className = 'setting-hint';
  hintEl.textContent = hint;

  group.append(labelEl, hintEl);

  const input = document.createElement('input');
  input.id = id;
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.className = 'rx-switch';
  input.checked = checked;
  input.addEventListener('change', () => onToggle(input.checked));

  row.append(group, input);
  cell.append(row);
  return cell;
}

function createSectionResetButton(label: string, onClick: () => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'text-action-btn';
  btn.textContent = label;
  btn.addEventListener('click', onClick);
  return btn;
}

function createInlineResetButton(
  defaultText: string,
  ariaLabel: string,
  isAtDefault: boolean,
  onClick: () => void,
): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'inline-reset-btn';
  btn.hidden = isAtDefault;
  btn.setAttribute('aria-label', ariaLabel);
  btn.innerHTML = `${ICONS.reset}<span>${defaultText}</span>`;
  btn.addEventListener('click', onClick);
  return btn;
}
