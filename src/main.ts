import './styles/tokens.css';
import './styles/app.css';

import { FocusBeatEngine } from './audio/focus-beat';
import {
  buildBookmarkExcerpt,
  getActivePresetId,
  getSpeedPresets,
  MAX_WPM,
  MIN_WPM,
} from './core/presets';
import { RsvpEngine } from './core/rsvp-engine';
import { estimateRemainingSeconds } from './core/tokenizer';
import type { BeatMode, BookMeta, Bookmark, BookRecord, ReaderSettings } from './core/types';
import { getSampleBook } from './data/samples';
import { formatDuration, getTranslations } from './i18n';
import { parseFile, parsePastedText } from './parsers';
import { initAutoUpdater } from './pwa/updater';
import {
  createId,
  deleteBook,
  getBook,
  listBooks,
  saveBook,
  saveBookBookmarks,
  updateBookProgress,
} from './storage/db';
import {
  applySettingsToDocument,
  FEEDBACK_PROMPT_WORD_THRESHOLD,
  getDefaultSettings,
  getLastBookId,
  hasSeenCalibrationPrompt,
  loadFeedbackState,
  loadSettings,
  markCalibrationPromptSeen,
  markFeedbackDismissed,
  markFeedbackSubmitted,
  recordReadWordsForFeedback,
  saveSettings,
  setLastBookId,
} from './storage/settings';
import { createCalibrationView } from './ui/calibration-modal';
import { createFeedbackModal } from './ui/feedback-modal';
import { ICONS } from './ui/icons';
import { createInstallModal, isRunningStandalone } from './ui/install-modal';
import { createLibraryModal } from './ui/library-modal';
import { createSettingsModal } from './ui/settings-modal';
import { createStage } from './ui/stage';
import { createTocModal } from './ui/toc-modal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

async function bootstrap(): Promise<void> {
  let settings: ReaderSettings = loadSettings();
  applySettingsToDocument(settings);

  const engine = new RsvpEngine(settings);
  const beatEngine = new FocusBeatEngine(settings.beatMode, settings.beatVolume, settings.wpm);
  let lastNonOffBeatMode: Exclude<BeatMode, 'off'> =
    settings.beatMode !== 'off' ? settings.beatMode : 'pulse';
  let activeBook: BookRecord | null = null;
  let lastTickedIndex = -1;
  let pendingReadWords = 0;
  let feedbackState = loadFeedbackState();
  let libraryBooks: BookMeta[] = [];
  let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
  let wakeLockSentinel: WakeLockSentinel | null = null;
  let toastTimer: ReturnType<typeof setTimeout> | null = null;
  let progressSaveTimer: ReturnType<typeof setTimeout> | null = null;

  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  // =========================================================================
  // Build App Shell
  // =========================================================================

  const shell = document.createElement('div');
  shell.className = 'reader-shell';

  // Top bar
  const topBar = document.createElement('header');
  topBar.className = 'top-bar';

  const bookTrigger = document.createElement('button');
  bookTrigger.type = 'button';
  bookTrigger.className = 'book-trigger';

  const brandMark = document.createElement('span');
  brandMark.className = 'brand-mark';
  brandMark.setAttribute('aria-hidden', 'true');
  brandMark.innerHTML = ICONS.brandMark;

  const bookHeading = document.createElement('span');
  bookHeading.className = 'book-heading';
  const bookTitleEl = document.createElement('span');
  bookTitleEl.className = 'book-title-text';
  const bookChapterEl = document.createElement('span');
  bookChapterEl.className = 'book-chapter-text';
  bookHeading.append(bookTitleEl, bookChapterEl);
  bookTrigger.append(brandMark, bookHeading);

  const topActions = document.createElement('nav');
  topActions.className = 'top-actions';
  topActions.setAttribute('aria-label', 'Reader actions');

  const installBtn = document.createElement('button');
  installBtn.type = 'button';
  installBtn.className = 'icon-btn install-pill';
  installBtn.hidden = isRunningStandalone();

  const libraryBtn = document.createElement('button');
  libraryBtn.type = 'button';
  libraryBtn.className = 'icon-btn desktop-only-btn';
  libraryBtn.innerHTML = ICONS.library;

  const tocBtn = document.createElement('button');
  tocBtn.type = 'button';
  tocBtn.className = 'icon-btn';
  tocBtn.innerHTML = `${ICONS.toc}<span class="icon-badge-dot" hidden aria-hidden="true"></span>`;
  const tocBadgeDot = tocBtn.querySelector<HTMLSpanElement>('.icon-badge-dot')!;

  const beatBtn = document.createElement('button');
  beatBtn.type = 'button';
  beatBtn.className = 'icon-btn';
  beatBtn.innerHTML = ICONS.beat;

  const settingsBtn = document.createElement('button');
  settingsBtn.type = 'button';
  settingsBtn.className = 'icon-btn';
  settingsBtn.innerHTML = ICONS.settings;

  const fullscreenBtn = document.createElement('button');
  fullscreenBtn.type = 'button';
  fullscreenBtn.className = 'icon-btn';
  fullscreenBtn.innerHTML = ICONS.fullscreen;
  if (!document.fullscreenEnabled) {
    fullscreenBtn.hidden = true;
  }

  topActions.append(installBtn, libraryBtn, tocBtn, beatBtn, settingsBtn, fullscreenBtn);
  topBar.append(bookTrigger, topActions);

  // Center Stage
  const stage = createStage({
    onStageTap: () => {
      beatEngine.unlock();
      engine.toggle();
    },
    onHoldStart: () => {
      beatEngine.unlock();
      if (!engine.getIsPlaying()) {
        engine.play();
      }
    },
    onHoldEnd: () => {
      if (engine.getIsPlaying()) {
        engine.pause();
      }
    },
    onGestureUnlock: () => {
      beatEngine.unlock();
    },
    onSwipePrev: () => engine.previousSentence(),
    onSwipeNext: () => engine.nextSentence(),
    onRestart: () => {
      beatEngine.unlock();
      engine.seek(0);
      engine.play();
    },
  });

  // Bottom Control Dock
  const bottomDock = document.createElement('footer');
  bottomDock.className = 'bottom-dock';

  // Subtle opt-in feedback nudge (only appears on pause after 250+ words read, zero background requests)
  const feedbackNudge = document.createElement('div');
  feedbackNudge.className = 'feedback-nudge';
  feedbackNudge.hidden = true;

  const feedbackNudgeText = document.createElement('span');
  feedbackNudgeText.className = 'feedback-nudge-text';

  const feedbackNudgeBtn = document.createElement('button');
  feedbackNudgeBtn.type = 'button';
  feedbackNudgeBtn.className = 'feedback-nudge-btn';
  feedbackNudgeBtn.addEventListener('click', () => openFeedback());

  const feedbackNudgeDismiss = document.createElement('button');
  feedbackNudgeDismiss.type = 'button';
  feedbackNudgeDismiss.className = 'feedback-nudge-close';
  feedbackNudgeDismiss.innerHTML = ICONS.close;
  feedbackNudgeDismiss.addEventListener('click', () => {
    markFeedbackDismissed();
    feedbackState = loadFeedbackState();
    feedbackNudge.hidden = true;
  });

  feedbackNudge.append(feedbackNudgeText, feedbackNudgeBtn, feedbackNudgeDismiss);

  const dockWhisperEl = document.createElement('div');
  dockWhisperEl.className = 'dock-whisper';

  const scrubberGroup = document.createElement('div');
  scrubberGroup.className = 'scrubber-group';

  const scrubberMeta = document.createElement('div');
  scrubberMeta.className = 'scrubber-meta';
  const progressWordsEl = document.createElement('span');
  const progressTimeEl = document.createElement('span');
  scrubberMeta.append(progressWordsEl, progressTimeEl);

  const scrubberTrackWrap = document.createElement('div');
  scrubberTrackWrap.className = 'scrubber-track-wrap';

  const scrubberInput = document.createElement('input');
  scrubberInput.type = 'range';
  scrubberInput.className = 'rx-range';
  scrubberInput.min = '0';
  scrubberInput.max = '0';
  scrubberInput.value = '0';
  scrubberInput.addEventListener('input', () => {
    engine.seek(Number(scrubberInput.value));
  });

  const scrubberBookmarks = document.createElement('div');
  scrubberBookmarks.className = 'scrubber-bookmarks';
  scrubberBookmarks.setAttribute('aria-hidden', 'true');

  scrubberTrackWrap.append(scrubberInput, scrubberBookmarks);
  scrubberGroup.append(scrubberMeta, scrubberTrackWrap);

  const controlsRow = document.createElement('div');
  controlsRow.className = 'controls-row';

  const transportGroup = document.createElement('div');
  transportGroup.className = 'transport-group';

  const prevSentenceBtn = document.createElement('button');
  prevSentenceBtn.type = 'button';
  prevSentenceBtn.className = 'step-btn';
  prevSentenceBtn.innerHTML = ICONS.prevSentence;
  prevSentenceBtn.addEventListener('click', () => engine.previousSentence());

  const rewindBtn = document.createElement('button');
  rewindBtn.type = 'button';
  rewindBtn.className = 'step-btn';
  rewindBtn.textContent = '−10';
  rewindBtn.addEventListener('click', () => engine.stepWords(-10));

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'play-btn';
  playBtn.innerHTML = ICONS.play;
  playBtn.addEventListener('click', () => {
    beatEngine.unlock();
    engine.toggle();
  });

  const forwardBtn = document.createElement('button');
  forwardBtn.type = 'button';
  forwardBtn.className = 'step-btn';
  forwardBtn.textContent = '+10';
  forwardBtn.addEventListener('click', () => engine.stepWords(10));

  const nextSentenceBtn = document.createElement('button');
  nextSentenceBtn.type = 'button';
  nextSentenceBtn.className = 'step-btn';
  nextSentenceBtn.innerHTML = ICONS.nextSentence;
  nextSentenceBtn.addEventListener('click', () => engine.nextSentence());

  transportGroup.append(prevSentenceBtn, rewindBtn, playBtn, forwardBtn, nextSentenceBtn);

  // Unified symmetrical instrument row: [Bookmark pill] ... [WPM stepper]
  const instrumentRow = document.createElement('div');
  instrumentRow.className = 'instrument-row';

  const bookmarkBtn = document.createElement('button');
  bookmarkBtn.type = 'button';
  bookmarkBtn.className = 'bookmark-pill';
  bookmarkBtn.addEventListener('click', () => void toggleBookmarkAtCurrentPosition());

  const wpmPill = document.createElement('div');
  wpmPill.className = 'wpm-pill';

  const slowerBtn = document.createElement('button');
  slowerBtn.type = 'button';
  slowerBtn.className = 'wpm-step-btn';
  slowerBtn.textContent = '−';
  slowerBtn.addEventListener('click', () => adjustWpm(-25));

  const wpmReadoutBtn = document.createElement('button');
  wpmReadoutBtn.type = 'button';
  wpmReadoutBtn.className = 'wpm-readout-btn';
  wpmReadoutBtn.addEventListener('click', () => openSettings());

  const fasterBtn = document.createElement('button');
  fasterBtn.type = 'button';
  fasterBtn.className = 'wpm-step-btn';
  fasterBtn.textContent = '+';
  fasterBtn.addEventListener('click', () => adjustWpm(25));

  wpmPill.append(slowerBtn, wpmReadoutBtn, fasterBtn);
  instrumentRow.append(bookmarkBtn, wpmPill);
  controlsRow.append(transportGroup, instrumentRow);

  // Clean 4-column segmented speed preset bar (no awkward 5th chip)
  const quickPresetsRow = document.createElement('div');
  quickPresetsRow.className = 'preset-strip';

  bottomDock.append(feedbackNudge, dockWhisperEl, scrubberGroup, controlsRow, quickPresetsRow);

  // Hairline edge progress bar
  const edgeProgress = document.createElement('div');
  edgeProgress.className = 'edge-progress';
  edgeProgress.setAttribute('aria-hidden', 'true');
  const edgeProgressFill = document.createElement('div');
  edgeProgressFill.className = 'edge-progress-fill';
  edgeProgress.append(edgeProgressFill);

  // Drag overlay & Toast
  const dropOverlay = document.createElement('div');
  dropOverlay.className = 'drop-overlay';
  dropOverlay.hidden = true;
  const dropOverlayCard = document.createElement('div');
  dropOverlayCard.className = 'drop-overlay-card';
  dropOverlay.append(dropOverlayCard);

  const toastEl = document.createElement('div');
  toastEl.className = 'toast';
  toastEl.setAttribute('role', 'status');
  toastEl.hidden = true;

  // Modals / Sheets
  const libraryModal = createLibraryModal({
    onSelectBook: (id) => void openBookById(id),
    onDeleteBook: (id) => void handleDeleteBook(id),
    onImportFiles: (files) => void handleImportFiles(files),
    onPasteSubmit: (text, title) => void handlePasteText(text, title),
  });

  const tocModal = createTocModal({
    onJumpToWord: (wordIndex) => engine.seek(wordIndex),
    onDeleteBookmark: (bookmarkId) => void handleDeleteBookmark(bookmarkId),
    onUpdateBookmarkNote: (bookmarkId, note) => void handleUpdateBookmarkNote(bookmarkId, note),
  });

  const calibrationView = createCalibrationView(
    (calibratedBaseWpm) => {
      markCalibrationPromptSeen();
      applySettingsPatch({ calibratedBaseWpm, wpm: calibratedBaseWpm });
      showToast(`${t().calAppliedToast} (${calibratedBaseWpm} ${t().wpmUnit})`);
    },
    () => {
      markCalibrationPromptSeen();
    },
  );

  const updater = initAutoUpdater({
    isBusy: () => engine.getIsPlaying(),
    beforeReload: async () => {
      saveSettings(settings);
      if (activeBook) {
        await updateBookProgress(activeBook.id, engine.getIndex());
      }
    },
    onStatusChange: (status) => {
      if (status === 'updating') {
        showToast(engine.getIsPlaying() ? t().updateDeferred : t().updateInstalling);
      }
    },
  });

  const installModal = createInstallModal(async () => {
    if (!deferredInstallPrompt) return false;
    await deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      deferredInstallPrompt = null;
      installBtn.hidden = true;
      return true;
    }
    return false;
  });

  const feedbackModal = createFeedbackModal({
    onSubmitted: () => {
      markFeedbackSubmitted();
      feedbackState = loadFeedbackState();
      feedbackNudge.hidden = true;
      showToast(t().feedbackSentToast);
    },
    onCopied: () => {
      showToast(t().feedbackCopiedToast);
    },
  });

  const settingsModal = createSettingsModal({
    onChange: (patch) => applySettingsPatch(patch),
    onStartCalibration: () => openCalibration(),
    onResetAll: () => handleResetAllSettings(),
    onCheckUpdates: () => updater.checkNow(),
    onPreviewBeat: (mode) => beatEngine.preview(mode),
    onOpenInstallGuide: () => openInstallGuide(),
    onOpenFeedback: () => openFeedback(),
  });

  settingsModal.dialog.addEventListener('close', () => {
    if (!engine.getIsPlaying()) {
      beatEngine.stop();
    }
  });

  shell.append(topBar, stage.element, bottomDock);
  appRoot.append(
    shell,
    edgeProgress,
    dropOverlay,
    toastEl,
    libraryModal.dialog,
    tocModal.dialog,
    settingsModal.dialog,
    calibrationView.element,
    installModal.dialog,
    feedbackModal.dialog,
  );

  // =========================================================================
  // Helpers & State Synchronization
  // =========================================================================

  function t() {
    return getTranslations(settings.language);
  }

  function hideToast(): void {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastEl.hidden = true;
  }

  function showToast(message: string, isError = false, durationMs = 3000): void {
    toastEl.textContent = message;
    toastEl.classList.toggle('is-error', isError);
    toastEl.hidden = false;
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (durationMs > 0) {
      toastTimer = setTimeout(() => {
        toastEl.hidden = true;
        toastTimer = null;
      }, durationMs);
    }
  }

  function renderQuickPresets(): void {
    const tr = t();
    const presets = getSpeedPresets(settings.calibratedBaseWpm);
    const activePreset = getActivePresetId(settings.wpm, settings.calibratedBaseWpm);

    quickPresetsRow.innerHTML = '';

    for (const preset of presets) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'preset-strip-btn';
      chip.setAttribute('aria-pressed', String(activePreset === preset.id));
      chip.innerHTML = `<span class="preset-strip-name">${tr.presetLabels[preset.id]}</span><span class="preset-strip-wpm">${preset.wpm}</span>`;
      chip.addEventListener('click', () => applySettingsPatch({ wpm: preset.wpm }));
      quickPresetsRow.append(chip);
    }
  }

  function renderBookmarkTicks(): void {
    scrubberBookmarks.innerHTML = '';
    if (!activeBook || activeBook.tokens.length <= 1) return;
    const maxIdx = activeBook.tokens.length - 1;
    for (const bm of activeBook.bookmarks) {
      const tick = document.createElement('span');
      tick.className = 'scrubber-bookmark-tick';
      const pct = Math.min(100, Math.max(0, (bm.wordIndex / maxIdx) * 100));
      tick.style.left = `${pct.toFixed(2)}%`;
      scrubberBookmarks.append(tick);
    }
    tocBadgeDot.hidden = activeBook.bookmarks.length === 0;
  }

  function findBookmarkNear(wordIndex: number): Bookmark | undefined {
    if (!activeBook) return undefined;
    return activeBook.bookmarks.find((b) => Math.abs(b.wordIndex - wordIndex) <= 1);
  }

  function syncBookmarkButtonState(wordIndex: number): void {
    const tr = t();
    const existing = findBookmarkNear(wordIndex);
    bookmarkBtn.classList.toggle('is-bookmarked', Boolean(existing));
    bookmarkBtn.innerHTML = `${existing ? ICONS.bookmarkFilled : ICONS.bookmark}<span>${existing ? tr.bookmarkedLabel : tr.bookmarkLabel}</span>`;
    bookmarkBtn.setAttribute('aria-label', existing ? tr.removeBookmark : tr.addBookmark);
    bookmarkBtn.setAttribute('aria-pressed', String(Boolean(existing)));
  }

  function syncStaticLabels(): void {
    const tr = t();
    bookTrigger.setAttribute('aria-label', tr.openLibrary);
    libraryBtn.setAttribute('aria-label', tr.openLibrary);
    tocBtn.setAttribute('aria-label', tr.openToc);
    beatBtn.classList.toggle('is-active', settings.beatMode !== 'off');
    beatBtn.setAttribute('aria-pressed', String(settings.beatMode !== 'off'));
    beatBtn.setAttribute('aria-label', `${tr.beatToggleLabel}: ${tr.beatModes[settings.beatMode]}`);
    settingsBtn.setAttribute('aria-label', tr.openSettings);
    fullscreenBtn.setAttribute('aria-label', tr.toggleFullscreen);
    installBtn.innerHTML = `${ICONS.download}<span>${tr.installPwa}</span>`;
    installBtn.setAttribute('aria-label', tr.installPwa);
    prevSentenceBtn.setAttribute('aria-label', tr.prevSentence);
    rewindBtn.setAttribute('aria-label', tr.rewindWords);
    forwardBtn.setAttribute('aria-label', tr.forwardWords);
    nextSentenceBtn.setAttribute('aria-label', tr.nextSentence);
    slowerBtn.setAttribute('aria-label', tr.slower);
    fasterBtn.setAttribute('aria-label', tr.faster);
    scrubberInput.setAttribute('aria-label', tr.progressRemaining);
    dropOverlayCard.textContent = tr.dropOverlayText;
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    dockWhisperEl.textContent = isTouch
      ? settings.holdToRead
        ? tr.pausedWhisperHold
        : tr.pausedWhisperTouch
      : settings.holdToRead
        ? tr.pausedWhisperHold
        : tr.pausedWhisperDesktop;
    feedbackNudgeText.textContent = tr.feedbackNudgeText;
    feedbackNudgeBtn.textContent = tr.feedbackNudgeBtn;
    feedbackNudgeDismiss.setAttribute('aria-label', tr.close);
    wpmReadoutBtn.innerHTML = `${settings.wpm}<span class="unit">${tr.wpmUnit}</span>`;
    syncBookmarkButtonState(engine.getIndex());
    renderQuickPresets();
  }

  function currentChapterTitle(wordIndex: number): string {
    if (!activeBook || activeBook.chapters.length === 0) return '';
    let title = '';
    for (const ch of activeBook.chapters) {
      if (ch.wordIndex <= wordIndex) {
        title = ch.title;
      } else {
        break;
      }
    }
    return title;
  }

  function scheduleProgressSave(immediate = false): void {
    if (!activeBook) return;
    const bookId = activeBook.id;
    const idx = engine.getIndex();
    activeBook.currentIndex = idx;

    if (progressSaveTimer) {
      clearTimeout(progressSaveTimer);
      progressSaveTimer = null;
    }

    if (immediate) {
      void updateBookProgress(bookId, idx).then(() => refreshLibraryList());
    } else {
      progressSaveTimer = setTimeout(() => {
        progressSaveTimer = null;
        void updateBookProgress(bookId, engine.getIndex());
      }, 1500);
    }
  }

  async function syncWakeLock(playing: boolean): Promise<void> {
    if (!('wakeLock' in navigator)) return;
    try {
      if (playing && !wakeLockSentinel) {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
        });
      } else if (!playing && wakeLockSentinel) {
        await wakeLockSentinel.release();
        wakeLockSentinel = null;
      }
    } catch {
      // Ignore wake lock rejection
    }
  }

  function applySettingsPatch(patch: Partial<ReaderSettings>): void {
    const prevLang = settings.language;
    settings = { ...settings, ...patch };
    if (settings.beatMode !== 'off') {
      lastNonOffBeatMode = settings.beatMode;
    }
    saveSettings(settings);
    applySettingsToDocument(settings);
    engine.updateSettings(settings);
    beatEngine.configure({
      mode: settings.beatMode,
      volume: settings.beatVolume,
      wpm: settings.wpm,
    });
    syncStaticLabels();
    settingsModal.refresh(settings, t());

    if (patch.language && patch.language !== prevLang && activeBook?.isSample) {
      void ensureSampleForLanguage(patch.language);
    }
  }

  function handleResetAllSettings(): void {
    const fresh = getDefaultSettings(settings.language);
    settings = fresh;
    saveSettings(settings);
    applySettingsToDocument(settings);
    engine.updateSettings(settings);
    beatEngine.configure({
      mode: settings.beatMode,
      volume: settings.beatVolume,
      wpm: settings.wpm,
    });
    beatEngine.stop();
    syncStaticLabels();
    settingsModal.refresh(settings, t());
    showToast(t().settingsResetToast);
  }

  function toggleQuickBeat(): void {
    beatEngine.unlock();
    const nextMode: BeatMode = settings.beatMode === 'off' ? lastNonOffBeatMode : 'off';
    applySettingsPatch({ beatMode: nextMode });
    if (nextMode === 'off') {
      beatEngine.stop();
      showToast(t().beatDisabledToast);
    } else {
      if (engine.getIsPlaying()) {
        beatEngine.start();
      } else {
        beatEngine.preview(nextMode);
      }
      showToast(`${t().beatEnabledToast} ${t().beatModes[nextMode]}`);
    }
  }

  function adjustWpm(delta: number): void {
    const next = Math.min(MAX_WPM, Math.max(MIN_WPM, settings.wpm + delta));
    applySettingsPatch({ wpm: next });
  }

  async function toggleBookmarkAtCurrentPosition(): Promise<void> {
    if (!activeBook || activeBook.tokens.length === 0) return;
    const idx = engine.getIndex();
    const existing = findBookmarkNear(idx);

    if (existing) {
      activeBook.bookmarks = activeBook.bookmarks.filter((b) => b.id !== existing.id);
      showToast(t().bookmarkRemoved);
    } else {
      const bm: Bookmark = {
        id: createId('bm'),
        wordIndex: idx,
        createdAt: Date.now(),
        chapterTitle: currentChapterTitle(idx) || undefined,
        excerpt: buildBookmarkExcerpt(activeBook.tokens, idx),
      };
      activeBook.bookmarks = [...activeBook.bookmarks, bm].sort((a, b) => a.wordIndex - b.wordIndex);
      showToast(t().bookmarkSaved);
    }

    syncBookmarkButtonState(idx);
    renderBookmarkTicks();
    tocModal.refresh(activeBook.chapters, activeBook.bookmarks, idx, activeBook.tokens.length, t());

    try {
      await saveBookBookmarks(activeBook.id, activeBook.bookmarks);
      await refreshLibraryList();
    } catch {
      // Ignore if ephemeral sample
    }
  }

  async function handleDeleteBookmark(bookmarkId: string): Promise<void> {
    if (!activeBook) return;
    activeBook.bookmarks = activeBook.bookmarks.filter((b) => b.id !== bookmarkId);
    const idx = engine.getIndex();
    syncBookmarkButtonState(idx);
    renderBookmarkTicks();
    tocModal.refresh(activeBook.chapters, activeBook.bookmarks, idx, activeBook.tokens.length, t());
    showToast(t().bookmarkRemoved);
    try {
      await saveBookBookmarks(activeBook.id, activeBook.bookmarks);
      await refreshLibraryList();
    } catch {
      // Ignore
    }
  }

  async function handleUpdateBookmarkNote(bookmarkId: string, note: string): Promise<void> {
    if (!activeBook) return;
    activeBook.bookmarks = activeBook.bookmarks.map((b) =>
      b.id === bookmarkId ? { ...b, note: note || undefined } : b,
    );
    try {
      await saveBookBookmarks(activeBook.id, activeBook.bookmarks);
    } catch {
      // Ignore
    }
  }

  async function refreshLibraryList(): Promise<void> {
    try {
      libraryBooks = await listBooks();
      if (libraryModal.dialog.open) {
        libraryModal.refresh(libraryBooks, activeBook?.id ?? null, t());
      }
    } catch {
      // Ignore
    }
  }

  async function openBookById(id: string): Promise<void> {
    const book = await getBook(id);
    if (!book) return;
    activeBook = book;
    setLastBookId(book.id);
    bookTitleEl.textContent = book.title;
    engine.load(book.tokens, book.currentIndex);
    renderBookmarkTicks();
    syncBookmarkButtonState(book.currentIndex);
    await refreshLibraryList();
  }

  async function ensureSampleForLanguage(lang: ReaderSettings['language']): Promise<void> {
    const sampleId = `sample-${lang}`;
    let existing = await getBook(sampleId);
    if (!existing) {
      const parsed = getSampleBook(lang);
      existing = await saveBook(parsed, { id: sampleId, isSample: true });
    }
    await openBookById(existing.id);
  }

  async function handleImportFiles(files: FileList | File[]): Promise<void> {
    const list = Array.from(files);
    if (list.length === 0) return;

    let lastOpenedId: string | null = null;
    let hadError = false;
    for (const file of list) {
      showToast(`${t().importingFile} ${file.name}`, false, 0);
      try {
        const parsed = await parseFile(file);
        const saved = await saveBook(parsed);
        lastOpenedId = saved.id;
      } catch (err) {
        hadError = true;
        const msg = err instanceof Error ? err.message : '';
        if (msg.startsWith('UNSUPPORTED_FORMAT')) {
          showToast(t().errorUnsupported, true);
        } else if (msg === 'SCANNED_PDF') {
          showToast(t().errorScannedPdf, true, 4500);
        } else if (msg === 'EMPTY_BOOK') {
          showToast(t().errorEmpty, true);
        } else if (msg === 'DRM_PROTECTED') {
          showToast(t().errorDrm, true);
        } else {
          showToast(t().errorParse, true);
        }
      }
    }

    if (!hadError) {
      hideToast();
    }

    await refreshLibraryList();
    if (lastOpenedId) {
      await openBookById(lastOpenedId);
      libraryModal.close();
    }
  }

  async function handlePasteText(rawText: string, customTitle: string): Promise<void> {
    try {
      const parsed = parsePastedText(rawText, customTitle);
      const saved = await saveBook(parsed);
      await refreshLibraryList();
      await openBookById(saved.id);
    } catch {
      showToast(t().errorEmpty, true);
    }
  }

  async function handleDeleteBook(id: string): Promise<void> {
    const target = libraryBooks.find((b) => b.id === id);
    if (target?.isSample || id.startsWith('sample-')) return;
    await deleteBook(id);
    await refreshLibraryList();
    if (activeBook?.id === id) {
      if (libraryBooks.length > 0) {
        await openBookById(libraryBooks[0].id);
      } else {
        await ensureSampleForLanguage(settings.language);
      }
    }
  }

  function openLibrary(): void {
    engine.pause();
    libraryModal.open(libraryBooks, activeBook?.id ?? null, t());
  }

  function openToc(initialTab?: 'chapters' | 'bookmarks'): void {
    if (!activeBook) return;
    engine.pause();
    tocModal.open(
      activeBook.chapters,
      activeBook.bookmarks,
      engine.getIndex(),
      activeBook.tokens.length,
      t(),
      initialTab,
    );
  }

  function openSettings(): void {
    engine.pause();
    settingsModal.open(settings, t());
  }

  function openCalibration(isFirstLaunch = false): void {
    engine.pause();
    calibrationView.open(settings.language, t(), isFirstLaunch);
  }

  function openInstallGuide(): void {
    engine.pause();
    installModal.open(t(), Boolean(deferredInstallPrompt));
  }

  function openFeedback(): void {
    engine.pause();
    feedbackModal.open(
      {
        settings,
        bookFormat: activeBook?.format,
      },
      t(),
    );
  }

  function syncFeedbackNudge(isPlaying: boolean): void {
    if (
      isPlaying ||
      feedbackState.dismissed ||
      feedbackState.submitted ||
      feedbackState.wordsRead < FEEDBACK_PROMPT_WORD_THRESHOLD
    ) {
      feedbackNudge.hidden = true;
      return;
    }
    feedbackNudge.hidden = false;
  }

  // =========================================================================
  // Subscribe to RSVP Engine updates
  // =========================================================================

  engine.subscribe((snap) => {
    const tr = t();
    shell.classList.toggle('is-playing', snap.isPlaying);
    playBtn.innerHTML = snap.isPlaying ? ICONS.pause : ICONS.play;
    playBtn.setAttribute('aria-label', snap.isPlaying ? tr.pause : tr.play);

    const tokens = activeBook?.tokens ?? [];
    stage.renderWord(tokens, snap.index, snap.chunk, settings, snap.isFinished, snap.isPlaying, tr);

    const maxIdx = Math.max(snap.total - 1, 0);
    scrubberInput.max = String(maxIdx);
    scrubberInput.value = String(snap.index);

    const pct = maxIdx > 0 ? (snap.index / maxIdx) * 100 : 0;
    scrubberInput.style.setProperty('--slider-pct', `${pct.toFixed(2)}%`);
    edgeProgressFill.style.setProperty('--progress-pct', `${pct.toFixed(2)}%`);

    const remainingWords = Math.max(snap.total - snap.index - 1, 0);
    const remainingSec = estimateRemainingSeconds(remainingWords, settings.wpm, settings.smartPauses);

    progressWordsEl.textContent = `${snap.total > 0 ? snap.index + 1 : 0} / ${snap.total} · ${Math.round(pct)}%`;
    progressTimeEl.textContent =
      remainingWords > 0
        ? `~${formatDuration(remainingSec, settings.language)} ${tr.progressRemaining}`
        : tr.finishedText;

    const chapTitle = currentChapterTitle(snap.index);
    bookChapterEl.textContent = chapTitle || (activeBook?.author ?? '');
    bookChapterEl.hidden = !bookChapterEl.textContent;

    syncBookmarkButtonState(snap.index);
    void syncWakeLock(snap.isPlaying);
    scheduleProgressSave(!snap.isPlaying);

    if (snap.isPlaying) {
      beatEngine.start();
      if (snap.index !== lastTickedIndex) {
        if (lastTickedIndex >= 0 && snap.index > lastTickedIndex) {
          pendingReadWords += Math.min(snap.index - lastTickedIndex, settings.chunkSize);
        }
        lastTickedIndex = snap.index;
        const firstToken = snap.chunk[0];
        if (firstToken) {
          beatEngine.onWordAdvance(firstToken.isSentenceStart);
        }
      }
    } else {
      lastTickedIndex = -1;
      beatEngine.stop();
      if (pendingReadWords > 0) {
        feedbackState = recordReadWordsForFeedback(pendingReadWords);
        pendingReadWords = 0;
      }
      syncFeedbackNudge(false);
      updater.notifyIdle();
    }
  });

  // =========================================================================
  // Wire UI Buttons, Keyboard Shortcuts, Global Drop & PWA Install
  // =========================================================================

  bookTrigger.addEventListener('click', openLibrary);
  libraryBtn.addEventListener('click', openLibrary);
  tocBtn.addEventListener('click', () => openToc());
  beatBtn.addEventListener('click', toggleQuickBeat);
  settingsBtn.addEventListener('click', openSettings);

  fullscreenBtn.addEventListener('click', () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen().catch(() => { });
    }
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e as BeforeInstallPromptEvent;
    installBtn.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    installBtn.hidden = true;
    installModal.close();
  });

    installBtn.addEventListener('click', () => {
      openInstallGuide();
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      const anyModalOpen =
        libraryModal.dialog.open ||
        tocModal.dialog.open ||
        settingsModal.dialog.open ||
        calibrationView.isOpen() ||
        installModal.dialog.open ||
        feedbackModal.dialog.open;
      if (anyModalOpen) return;

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          beatEngine.unlock();
          engine.toggle();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          engine.stepWords(e.shiftKey ? -50 : -10);
          break;
        case 'ArrowRight':
          e.preventDefault();
          engine.stepWords(e.shiftKey ? 50 : 10);
          break;
        case 'ArrowUp':
          e.preventDefault();
          adjustWpm(25);
          break;
        case 'ArrowDown':
          e.preventDefault();
          adjustWpm(-25);
          break;
        case 'BracketLeft':
        case 'KeyR':
          e.preventDefault();
          engine.previousSentence();
          break;
        case 'BracketRight':
          e.preventDefault();
          engine.nextSentence();
          break;
        case 'KeyB':
          e.preventDefault();
          engine.pause();
          void toggleBookmarkAtCurrentPosition();
          break;
        case 'KeyM':
          e.preventDefault();
          toggleQuickBeat();
          break;
        case 'KeyF':
          if (document.fullscreenEnabled) {
            e.preventDefault();
            if (document.fullscreenElement) {
              void document.exitFullscreen();
            } else {
              void document.documentElement.requestFullscreen().catch(() => { });
            }
          }
          break;
        case 'KeyL':
          e.preventDefault();
          openLibrary();
          break;
        case 'KeyT':
          if (activeBook) {
            e.preventDefault();
            openToc();
          }
          break;
        case 'KeyS':
          e.preventDefault();
          openSettings();
          break;
      }
    });

    // Global drag-and-drop file import
    let dragDepth = 0;
    window.addEventListener('dragenter', (e) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragDepth += 1;
      dropOverlay.hidden = false;
    });

    window.addEventListener('dragover', (e) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
    });

    window.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) {
        dropOverlay.hidden = true;
      }
    });

    window.addEventListener('drop', (e) => {
      e.preventDefault();
      dragDepth = 0;
      dropOverlay.hidden = true;
      if (e.dataTransfer?.files?.length) {
        void handleImportFiles(e.dataTransfer.files);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        engine.pause();
        beatEngine.stop();
        scheduleProgressSave(true);
      }
    });

    window.addEventListener('pagehide', () => {
      scheduleProgressSave(true);
    });

    window.addEventListener('resize', () => {
      const snap = engine.getSnapshot();
      stage.renderWord(
        activeBook?.tokens ?? [],
        snap.index,
        snap.chunk,
        settings,
        snap.isFinished,
        snap.isPlaying,
        t(),
      );
    });

    // =========================================================================
    // Initial Load
    // =========================================================================

    syncStaticLabels();

    try {
      libraryBooks = await listBooks();
      const lastId = getLastBookId();

      if (lastId && libraryBooks.some((b) => b.id === lastId)) {
        await openBookById(lastId);
      } else if (libraryBooks.length > 0) {
        await openBookById(libraryBooks[0].id);
      } else {
        await ensureSampleForLanguage(settings.language);
      }
    } catch {
      const sample = getSampleBook(settings.language);
      activeBook = {
        ...sample,
        id: 'ephemeral-sample',
        wordCount: sample.tokens.length,
        currentIndex: 0,
        addedAt: Date.now(),
        lastReadAt: Date.now(),
        isSample: true,
        bookmarks: [],
      };
      bookTitleEl.textContent = activeBook.title;
      engine.load(activeBook.tokens, 0);
      renderBookmarkTicks();
    }
    // First-time onboarding: launch the Speed Calibration dialog once so the user
  // can immediately tailor their reading presets (with a clean Skip option)
  if (!hasSeenCalibrationPrompt() && settings.calibratedBaseWpm === null) {
    requestAnimationFrame(() => {
      openCalibration(true);
    });
  }
}

void bootstrap();
