import type { BeatMode, Language, SpeedPresetId } from '../core/types';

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
  languageLabel: string;
  installPwa: string;
  progressRemaining: string;
  finishedText: string;
  restartBook: string;
  playingWhisperDesktop: string;
  playingWhisperTouch: string;
  pausedWhisperDesktop: string;
  pausedWhisperTouch: string;
  dropOverlayText: string;
  errorUnsupported: string;
  errorEmpty: string;
  errorParse: string;
  shortcutPlay: string;
  shortcutSeek: string;
  shortcutSpeed: string;
  shortcutSentence: string;
  shortcutBookmark: string;
  shortcutBeat: string;
  shortcutFullscreen: string;
  // Focus Beat (Optional audio rhythm)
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
  // About & Auto-Updates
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
  // Speed Calibration Test
  calTitle: string;
  calIntroLead: string;
  calIntroDesc: string;
  calStartBtn: string;
  calStopBtn: string;
  calSlowerBtn: string;
  calRunningHint: string;
  calResultHeading: string;
  calResultBreakdown: string;
  calResultSub: string;
  calApplyBtn: string;
  calRetryBtn: string;
  calAppliedToast: string;
}

const RU: Translations = {
  appName: 'ReadX',
  tagline: 'RSVP-ридер для скорочтения',
  wpmUnit: 'сл/мин',
  play: 'Читать',
  pause: 'Пауза',
  prevSentence: 'Предыдущее предложение',
  nextSentence: 'Следующее предложение',
  rewindWords: 'Назад на 10 слов',
  forwardWords: 'Вперёд на 10 слов',
  slower: 'Медленнее (−25)',
  faster: 'Быстрее (+25)',
  openLibrary: 'Библиотека и файлы',
  openToc: 'Оглавление и закладки',
  openSettings: 'Настройки',
  toggleFullscreen: 'Полный экран',
  close: 'Закрыть',
  libraryTitle: 'Библиотека',
  tabBooks: 'Книги',
  tabPaste: 'Вставить текст',
  dropzoneTitle: 'Перетащите файл или выберите с устройства',
  dropzoneSubtitle: 'EPUB, FB2, FB2.ZIP, TXT, Markdown — хранится локально и работает оффлайн',
  chooseFile: 'Выбрать файл',
  pasteTitleLabel: 'Название',
  pasteTitlePlaceholder: 'Необязательно — возьмём из первой строки',
  pasteTextLabel: 'Текст',
  pasteTextPlaceholder: 'Вставьте статью, заметку или главу книги…',
  startReading: 'Открыть в ридере',
  emptyLibrary: 'Библиотека пока пуста. Загрузите файл или вставьте текст.',
  wordsCount: 'слов',
  deleteBook: 'Удалить книгу',
  cancel: 'Отмена',
  delete: 'Удалить',
  sampleBadge: 'Демо',
  tocTitle: 'Навигация',
  tabChapters: 'Оглавление',
  tabBookmarks: 'Закладки',
  noChapters: 'В этом тексте разделы не обнаружены. Используйте полосу прогресса внизу.',
  noBookmarks: 'Закладок пока нет. Поставьте чтение на паузу и нажмите иконку закладки или клавишу B.',
  addBookmark: 'Сохранить закладку',
  removeBookmark: 'Убрать закладку',
  bookmarkSaved: 'Закладка сохранена',
  bookmarkRemoved: 'Закладка удалена',
  bookmarkNotePlaceholder: 'Короткая заметка…',
  saveNote: 'Сохранить',
  settingsTitle: 'Настройки',
  sectionSpeed: 'Скорость и калибровка',
  sectionRhythm: 'Ритм показа',
  sectionAppearance: 'Оформление',
  sectionReading: 'Экран чтения',
  sectionShortcuts: 'Горячие клавиши',
  speedLabel: 'Текущая скорость',
  speedGuideText: 'Ориентир: ~220 обычное чтение · 300–400 комфортный темп · 500+ продвинутый',
  speedPresetsLabel: 'Режимы скорости',
  calibratedBadge: 'По тесту',
  defaultBadge: 'Базовые',
  runSpeedTest: 'Подобрать скорость тестом',
  retakeSpeedTest: 'Перепройти тест скорости',
  resetSpeed: 'Сбросить темп',
  resetSection: 'По умолчанию',
  resetValueTo: 'Сбросить до',
  resetAllDefaults: 'Сбросить все настройки',
  settingsResetToast: 'Настройки сброшены по умолчанию',
  presetLabels: {
    slow: 'Вдумчиво',
    comfort: 'Комфорт',
    fast: 'Быстро',
    turbo: 'Турбо',
  },
  presetHints: {
    slow: 'Сложные тексты и учёба',
    comfort: 'Основной ритм',
    fast: 'Статьи и нон-фикшн',
    turbo: 'Беглый просмотр',
  },
  chunkSizeLabel: 'Слов за показ',
  chunkWord1: '1 слово',
  chunkWord2: '2 слова',
  chunkWord3: '3 слова',
  smartPausesLabel: 'Умные паузы',
  smartPausesHint: 'Микропаузы на знаках препинания, абзацах и длинных словах',
  rampUpLabel: 'Плавный разгон',
  rampUpHint: 'Первые 6 слов после паузы идут мягче',
  themeLabel: 'Тема',
  themeDark: 'Тёмная',
  themeAmoled: 'AMOLED',
  themeLight: 'Светлая',
  themeSepia: 'Сепия',
  fontLabel: 'Шрифт',
  fontSans: 'Гротеск',
  fontSerif: 'Антиква',
  fontMono: 'Моно',
  fontSizeLabel: 'Размер слова',
  orpColorLabel: 'Цвет прицела',
  reticleLabel: 'Линии прицела',
  reticleHint: 'Направляющие и метка центра фокуса',
  contextLabel: 'Контекст рядом',
  contextHint: 'Приглушённые соседние слова под прицелом',
  languageLabel: 'Язык',
  installPwa: 'Установить',
  progressRemaining: 'осталось',
  finishedText: 'Дочитано до конца',
  restartBook: 'Сначала',
  playingWhisperDesktop: 'Пробел или клик — пауза',
  playingWhisperTouch: 'Тап по экрану — пауза',
  pausedWhisperDesktop: 'Пробел — читать  ·  ↑↓ скорость  ·  ←→ шаг  ·  B закладка  ·  R повтор',
  pausedWhisperTouch: 'Тап — читать  ·  Свайп ←/→ — предложение',
  dropOverlayText: 'Отпустите файл, чтобы открыть в ReadX',
  errorUnsupported: 'Формат не поддерживается. Используйте EPUB, FB2, TXT или Markdown.',
  errorEmpty: 'В файле не найден читаемый текст.',
  errorParse: 'Не удалось прочитать файл. Проверьте, что он не повреждён и без DRM.',
  shortcutPlay: 'Старт / Пауза',
  shortcutSeek: 'Шаг ±10 слов',
  shortcutSpeed: 'Скорость ±25 сл/мин',
  shortcutSentence: 'Пред. / след. предложение',
  shortcutBookmark: 'Закладка на текущей позиции',
  shortcutBeat: 'Вкл / выкл фокус-ритм',
  shortcutFullscreen: 'Полный экран',
  sectionBeat: 'Фокус-ритм (аудио)',
  optionalBadge: 'Доп.',
  beatToggleLabel: 'Фокус-ритм',
  beatVolumeLabel: 'Громкость ритма',
  beatPreviewBtn: 'Прослушать',
  beatEnabledToast: 'Фокус-ритм:',
  beatDisabledToast: 'Фокус-ритм выключен',
  beatModes: {
    off: 'Выкл',
    pulse: 'Мягкий пульс',
    lofi: 'Lo-Fi бит',
    tick: 'Метроном',
    ambient: 'Фокус-фон',
  },
  beatHints: {
    off: 'Тишина во время чтения',
    pulse: 'Тёплый пульс 4/4 точно в такт словам',
    lofi: 'Приглушённый бит точно под скорость текста',
    tick: 'Тихий деревянный такт на каждое слово',
    ambient: 'Тёплый шум с дыханием в темпе чтения',
  },
  openSourceFooter: 'ReadX · Открытый код · Работает оффлайн',
  sectionAbout: 'О проекте и обновления',
  aboutSiteLabel: 'Сайт ReadX',
  aboutSiteHint: 'О приложении, преимущества и установка PWA · новая вкладка',
  aboutGithubLabel: 'Исходный код на GitHub',
  aboutGithubHint: 'Лицензия MIT, релизы и обратная связь · новая вкладка',
  aboutVersionLabel: 'Версия и автообновление',
  autoUpdateHint: 'Новые релизы ставятся автоматически с сохранением книг и прогресса',
  checkUpdatesBtn: 'Проверить обновления',
  checkingUpdates: 'Проверяем…',
  updateUpToDate: 'Установлена последняя версия',
  updateInstalling: 'Устанавливаем новую версию ReadX…',
  updateDeferred: 'Обновление готово и установится на паузе',
  updateUnavailable: 'Доступно после установки или онлайн',
  calTitle: 'Подбор скорости',
  calIntroLead: 'Найдём ваш комфортный темп',
  calIntroDesc:
    'Текст начнётся спокойно (180 сл/мин) и будет плавно ускоряться на +15 сл/мин каждые ~4 секунды. Нажмите «Стоп», когда смысл начнёт теряться — мы автоматически учтём запас на реакцию и откат до комфортного ритма.',
  calStartBtn: 'Начать тест',
  calStopBtn: 'Стоп — теряю смысл',
  calSlowerBtn: 'Чуть тише',
  calRunningHint: 'Пробел — остановить, когда станет некомфортно',
  calResultHeading: 'Ваш комфортный ритм',
  calResultBreakdown: 'Остановка на {stop} · реальный предел ~{limit} · комфорт с запасом на реакцию',
  calResultSub: 'Подготовили 4 персональных режима — при желании подправьте базовый темп кнопками ±10 перед сохранением.',
  calApplyBtn: 'Применить режимы',
  calRetryBtn: 'Пройти заново',
  calAppliedToast: 'Персональные режимы скорости применены',
};

const EN: Translations = {
  appName: 'ReadX',
  tagline: 'RSVP Speed Reader',
  wpmUnit: 'WPM',
  play: 'Play',
  pause: 'Pause',
  prevSentence: 'Previous sentence',
  nextSentence: 'Next sentence',
  rewindWords: 'Back 10 words',
  forwardWords: 'Forward 10 words',
  slower: 'Slower (−25)',
  faster: 'Faster (+25)',
  openLibrary: 'Library & files',
  openToc: 'Contents & bookmarks',
  openSettings: 'Settings',
  toggleFullscreen: 'Fullscreen',
  close: 'Close',
  libraryTitle: 'Library',
  tabBooks: 'Books',
  tabPaste: 'Paste text',
  dropzoneTitle: 'Drop a file or pick from your device',
  dropzoneSubtitle: 'EPUB, FB2, FB2.ZIP, TXT, Markdown — stored locally and works offline',
  chooseFile: 'Choose file',
  pasteTitleLabel: 'Title',
  pasteTitlePlaceholder: 'Optional — inferred from the first line',
  pasteTextLabel: 'Text',
  pasteTextPlaceholder: 'Paste an article, note, or book excerpt…',
  startReading: 'Open in reader',
  emptyLibrary: 'Your library is empty. Import a book or paste text to start.',
  wordsCount: 'words',
  deleteBook: 'Delete book',
  cancel: 'Cancel',
  delete: 'Delete',
  sampleBadge: 'Demo',
  tocTitle: 'Navigation',
  tabChapters: 'Contents',
  tabBookmarks: 'Bookmarks',
  noChapters: 'No chapters detected in this document. Use the scrubber below.',
  noBookmarks: 'No bookmarks yet. Pause reading and tap the bookmark button or press B.',
  addBookmark: 'Add bookmark',
  removeBookmark: 'Remove bookmark',
  bookmarkSaved: 'Bookmark saved',
  bookmarkRemoved: 'Bookmark removed',
  bookmarkNotePlaceholder: 'Short note…',
  saveNote: 'Save',
  settingsTitle: 'Settings',
  sectionSpeed: 'Speed & calibration',
  sectionRhythm: 'Rhythm',
  sectionAppearance: 'Appearance',
  sectionReading: 'Focus stage',
  sectionShortcuts: 'Shortcuts',
  speedLabel: 'Current pace',
  speedGuideText: 'Guide: ~220 average · 300–400 comfortable speed reading · 500+ advanced',
  speedPresetsLabel: 'Pace presets',
  calibratedBadge: 'Calibrated',
  defaultBadge: 'Default',
  runSpeedTest: 'Find my speed (test)',
  retakeSpeedTest: 'Retake speed test',
  resetSpeed: 'Reset pace',
  resetSection: 'Reset',
  resetValueTo: 'Reset to',
  resetAllDefaults: 'Reset all to defaults',
  settingsResetToast: 'Settings restored to defaults',
  presetLabels: {
    slow: 'Deep',
    comfort: 'Comfort',
    fast: 'Fast',
    turbo: 'Sprint',
  },
  presetHints: {
    slow: 'Dense study & detail',
    comfort: 'Everyday baseline',
    fast: 'Articles & non-fiction',
    turbo: 'Rapid skimming',
  },
  chunkSizeLabel: 'Words per flash',
  chunkWord1: '1 word',
  chunkWord2: '2 words',
  chunkWord3: '3 words',
  smartPausesLabel: 'Smart pauses',
  smartPausesHint: 'Micro-pauses on punctuation, paragraphs, and long words',
  rampUpLabel: 'Gentle ramp-up',
  rampUpHint: 'Ease in gently over the first 6 words after pause',
  themeLabel: 'Theme',
  themeDark: 'Dark',
  themeAmoled: 'AMOLED',
  themeLight: 'Light',
  themeSepia: 'Sepia',
  fontLabel: 'Typeface',
  fontSans: 'Sans',
  fontSerif: 'Serif',
  fontMono: 'Mono',
  fontSizeLabel: 'Word size',
  orpColorLabel: 'Reticle accent',
  reticleLabel: 'Reticle guides',
  reticleHint: 'Horizontal rules and focal center ticks',
  contextLabel: 'Neighbor context',
  contextHint: 'Subtly preview adjacent words below the reticle',
  languageLabel: 'Language',
  installPwa: 'Install',
  progressRemaining: 'left',
  finishedText: 'Finished reading',
  restartBook: 'Restart',
  playingWhisperDesktop: 'Space or click to pause',
  playingWhisperTouch: 'Tap screen to pause',
  pausedWhisperDesktop: 'Space play  ·  ↑↓ pace  ·  ←→ seek  ·  B bookmark  ·  R repeat',
  pausedWhisperTouch: 'Tap to read  ·  Swipe ←/→ for sentence',
  dropOverlayText: 'Drop file to open in ReadX',
  errorUnsupported: 'Unsupported file format. Please use EPUB, FB2, TXT, or Markdown.',
  errorEmpty: 'No readable text was found in this file.',
  errorParse: 'Could not read this file. Make sure it is valid and DRM-free.',
  shortcutPlay: 'Play / Pause',
  shortcutSeek: 'Skip ±10 words',
  shortcutSpeed: 'Pace ±25 WPM',
  shortcutSentence: 'Prev / next sentence',
  shortcutBookmark: 'Bookmark current pause',
  shortcutBeat: 'Toggle focus beat',
  shortcutFullscreen: 'Fullscreen',
  sectionBeat: 'Focus beat (audio)',
  optionalBadge: 'Optional',
  beatToggleLabel: 'Focus beat',
  beatVolumeLabel: 'Beat volume',
  beatPreviewBtn: 'Preview',
  beatEnabledToast: 'Focus beat:',
  beatDisabledToast: 'Focus beat off',
  beatModes: {
    off: 'Off',
    pulse: 'Soft pulse',
    lofi: 'Lo-Fi beat',
    tick: 'Cadence tap',
    ambient: 'Focus drone',
  },
  beatHints: {
    off: 'Silent reading',
    pulse: 'Warm 4/4 pulse locked 1:1 to words',
    lofi: 'Muted lo-fi beat synced to text pace',
    tick: 'Crisp wood tap on every word',
    ambient: 'Warm noise breathing at your WPM',
  },
  openSourceFooter: 'ReadX · Open Source · Offline-first PWA',
  sectionAbout: 'About & updates',
  aboutSiteLabel: 'ReadX website',
  aboutSiteHint: 'Overview, benefits & PWA install guide · opens new tab',
  aboutGithubLabel: 'GitHub repository',
  aboutGithubHint: 'MIT open source, releases & issues · opens new tab',
  aboutVersionLabel: 'Version & auto-update',
  autoUpdateHint: 'Fresh releases install automatically while keeping books & progress',
  checkUpdatesBtn: 'Check for updates',
  checkingUpdates: 'Checking…',
  updateUpToDate: 'You are on the latest release',
  updateInstalling: 'Updating ReadX to the latest release…',
  updateDeferred: 'Update ready — will apply when you pause',
  updateUnavailable: 'Available online or in installed PWA',
  calTitle: 'Speed calibration',
  calIntroLead: 'Find your natural reading pace',
  calIntroDesc:
    'Words start calmly at 180 WPM and gently step up by +15 WPM every ~4 seconds. Hit Stop once comprehension slips — we automatically roll back for reaction overshoot to find your sustainable comfort pace.',
  calStartBtn: 'Start test',
  calStopBtn: 'Stop — losing focus',
  calSlowerBtn: 'Ease back',
  calRunningHint: 'Press Space once the pace feels too fast',
  calResultHeading: 'Your comfort baseline',
  calResultBreakdown: 'Stopped at {stop} · estimated limit ~{limit} · rolled back for reaction lag',
  calResultSub: 'We tailored 4 pace presets — fine-tune ±10 WPM below if you like before applying.',
  calApplyBtn: 'Apply presets',
  calRetryBtn: 'Try again',
  calAppliedToast: 'Personalized speed presets applied',
};

const DICTIONARIES: Record<Language, Translations> = { ru: RU, en: EN };

export function getTranslations(lang: Language): Translations {
  return DICTIONARIES[lang];
}

export function formatDuration(seconds: number, lang: Language): string {
  if (seconds <= 0) return lang === 'ru' ? '< 1 мин' : '< 1 min';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.ceil((seconds % 3600) / 60);
  if (lang === 'ru') {
    if (hrs > 0) return `${hrs} ч ${mins} мин`;
    return `${mins} мин`;
  }
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins} min`;
}
