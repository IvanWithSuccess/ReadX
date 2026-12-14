import type { BeatMode, Language, SpeedPresetId } from '../core/types';

export interface LanguageOption {
  code: Language;
  nativeName: string;
  shortCode: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: 'en', nativeName: 'English', shortCode: 'EN' },
  { code: 'ru', nativeName: 'Русский', shortCode: 'RU' },
  { code: 'uk', nativeName: 'Українська', shortCode: 'UK' },
  { code: 'es', nativeName: 'Español', shortCode: 'ES' },
  { code: 'de', nativeName: 'Deutsch', shortCode: 'DE' },
  { code: 'fr', nativeName: 'Français', shortCode: 'FR' },
  { code: 'pt', nativeName: 'Português', shortCode: 'PT' },
  { code: 'pl', nativeName: 'Polski', shortCode: 'PL' },
] as const;

export function isSupportedLanguage(value: unknown): value is Language {
  return (
    value === 'en' ||
    value === 'ru' ||
    value === 'uk' ||
    value === 'es' ||
    value === 'de' ||
    value === 'fr' ||
    value === 'pt' ||
    value === 'pl'
  );
}

export interface Translations {
  appName: string;
  tagline: string;
  wpmUnit: string;
  play: string;
  pause: string;
  prevSentence: string;
  nextSentence: string;
  rewindWords: string;
  forwardWords: string;
  slower: string;
  faster: string;
  openLibrary: string;
  openToc: string;
  openSettings: string;
  toggleFullscreen: string;
  close: string;
  libraryTitle: string;
  tabBooks: string;
  tabPaste: string;
  dropzoneTitle: string;
  dropzoneSubtitle: string;
  chooseFile: string;
  pasteTitleLabel: string;
  pasteTitlePlaceholder: string;
  pasteTextLabel: string;
  pasteTextPlaceholder: string;
  startReading: string;
  emptyLibrary: string;
  wordsCount: string;
  deleteBook: string;
  cancel: string;
  delete: string;
  sampleBadge: string;
  tocTitle: string;
  tabChapters: string;
  tabBookmarks: string;
  noChapters: string;
  noBookmarks: string;
  addBookmark: string;
  removeBookmark: string;
  bookmarkLabel: string;
  bookmarkedLabel: string;
  bookmarkSaved: string;
  bookmarkRemoved: string;
  bookmarkNotePlaceholder: string;
  saveNote: string;
  settingsTitle: string;
  sectionSpeed: string;
  sectionRhythm: string;
  sectionAppearance: string;
  sectionReading: string;
  sectionShortcuts: string;
  speedLabel: string;
  speedGuideText: string;
  speedPresetsLabel: string;
  calibratedBadge: string;
  defaultBadge: string;
  runSpeedTest: string;
  retakeSpeedTest: string;
  resetSpeed: string;
  resetSection: string;
  resetValueTo: string;
  resetAllDefaults: string;
  settingsResetToast: string;
  presetLabels: Record<SpeedPresetId, string>;
  presetHints: Record<SpeedPresetId, string>;
  chunkSizeLabel: string;
  chunkWord1: string;
  chunkWord2: string;
  chunkWord3: string;
  smartPausesLabel: string;
  smartPausesHint: string;
  rampUpLabel: string;
  rampUpHint: string;
  themeLabel: string;
  themeDark: string;
  themeAmoled: string;
  themeLight: string;
  themeSepia: string;
  fontLabel: string;
  fontSans: string;
  fontSerif: string;
  fontMono: string;
  fontSizeLabel: string;
  orpColorLabel: string;
  reticleLabel: string;
  reticleHint: string;
  contextLabel: string;
  contextHint: string;
  holdToReadLabel: string;
  holdToReadHint: string;
  languageLabel: string;
  installPwa: string;
  progressRemaining: string;
  finishedText: string;
  restartBook: string;
  playingWhisperDesktop: string;
  playingWhisperTouch: string;
  holdingWhisper: string;
  pausedWhisperDesktop: string;
  pausedWhisperTouch: string;
  pausedWhisperHold: string;
  dropOverlayText: string;
  importingFile: string;
  errorUnsupported: string;
  errorScannedPdf: string;
  errorEmpty: string;
  errorDrm: string;
  errorParse: string;
  shortcutPlay: string;
  shortcutSeek: string;
  shortcutSpeed: string;
  shortcutSentence: string;
  shortcutBookmark: string;
  shortcutBeat: string;
  shortcutFullscreen: string;
  sectionBeat: string;
  optionalBadge: string;
  beatToggleLabel: string;
  beatVolumeLabel: string;
  beatPreviewBtn: string;
  beatEnabledToast: string;
  beatDisabledToast: string;
  beatModes: Record<BeatMode, string>;
  beatHints: Record<BeatMode, string>;
  openSourceFooter: string;
  sectionAbout: string;
  aboutSiteLabel: string;
  aboutSiteHint: string;
  aboutGithubLabel: string;
  aboutGithubHint: string;
  aboutVersionLabel: string;
  autoUpdateHint: string;
  checkUpdatesBtn: string;
  checkingUpdates: string;
  updateUpToDate: string;
  updateInstalling: string;
  updateDeferred: string;
  updateUnavailable: string;
  installModalTitle: string;
  installModalLead: string;
  installNowBtn: string;
  installNativeHint: string;
  installPlatformDesktop: string;
  installStepsIos: string[];
  installStepsAndroid: string[];
  installStepsDesktop: string[];
  installIosSafariNote: string;
  installBenefitsNote: string;
  installSettingsHint: string;
  calTitle: string;
  calIntroLead: string;
  calIntroDesc: string;
  calStartBtn: string;
  calSkipBtn: string;
  calStopBtn: string;
  calSlowerBtn: string;
  calRunningHint: string;
  calResultHeading: string;
  calResultBreakdown: string;
  calResultSub: string;
  calApplyBtn: string;
  calRetryBtn: string;
  calAppliedToast: string;
  calReadyWord: string;
  feedbackNudgeText: string;
  feedbackNudgeBtn: string;
  feedbackSettingsLabel: string;
  feedbackSettingsHint: string;
  feedbackTitle: string;
  feedbackPrivacyNote: string;
  feedbackRatingLabel: string;
  feedbackRatingPrompt: string;
  feedbackRatingLabels: [string, string, string, string, string];
  feedbackTopicsLabel: string;
  feedbackTags: {
    speed: string;
    formats: string;
    beat: string;
    mobile: string;
    idea: string;
  };
  feedbackCommentLabel: string;
  feedbackCommentPlaceholder: string;
  feedbackIncludeSetup: string;
  feedbackSendDirect: string;
  feedbackSending: string;
  feedbackSendGithub: string;
  feedbackCopyBtn: string;
  feedbackValidationError: string;
  feedbackSendError: string;
  feedbackSentToast: string;
  feedbackCopiedToast: string;
  feedbackThanksTitle: string;
  feedbackThanksDesc: string;
  feedbackStarGithub: string;
}

export interface LandingCopy {
  pageTitle: string;
  navHow: string;
  navFeatures: string;
  navInstall: string;
  navOss: string;
  openReader: string;
  github: string;
  eyebrow: string;
  heroTitle: string;
  heroLead: string;
  demoLabel: string;
  demoPlay: string;
  demoPause: string;
  demoWpmUnit: string;
  demoPassage: string;
  howKicker: string;
  howTitle: string;
  howSub: string;
  pillars: Array<{ metric: string; title: string; desc: string }>;
  featuresKicker: string;
  featuresTitle: string;
  featuresSub: string;
  features: Array<{ title: string; desc: string }>;
  installKicker: string;
  installTitle: string;
  installSub: string;
  iosTitle: string;
  iosSteps: string[];
  androidTitle: string;
  androidSteps: string[];
  ossTitle: string;
  ossDesc: string;
  ossRepoBtn: string;
  ossIssuesBtn: string;
  ossReleasesBtn: string;
  footerMeta: string;
}

