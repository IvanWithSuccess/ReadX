export type BookFormat = 'epub' | 'fb2' | 'pdf' | 'docx' | 'txt' | 'md' | 'html' | 'rtf' | 'paste';

export type ThemeId = 'dark' | 'amoled' | 'light' | 'sepia';

export type FontId = 'sans' | 'serif' | 'mono';

export type Language = 'en' | 'ru' | 'uk' | 'es' | 'de' | 'fr' | 'pt' | 'pl';

export type SpeedPresetId = 'slow' | 'comfort' | 'fast' | 'turbo';

export type BeatMode = 'off' | 'pulse' | 'lofi' | 'tick' | 'ambient';

export interface SpeedPreset {
  id: SpeedPresetId;
  wpm: number;
  multiplier: number;
}

export interface Token {
  text: string;
  pauseFactor: number;
  isSentenceStart: boolean;
  isParagraphEnd: boolean;
  chapterIndex: number;
}

export interface Chapter {
  title: string;
  wordIndex: number;
  level: number;
}

export interface Bookmark {
  id: string;
  wordIndex: number;
  createdAt: number;
  chapterTitle?: string;
  excerpt: string;
  note?: string;
}

export interface ParsedSection {
  title?: string;
  level?: number;
  paragraphs: string[];
}

export interface ParsedBook {
  title: string;
  author: string;
  format: BookFormat;
  language?: string;
  coverDataUrl?: string;
  tokens: Token[];
  chapters: Chapter[];
}

export interface BookMeta {
  id: string;
  title: string;
  author: string;
  format: BookFormat;
  wordCount: number;
  currentIndex: number;
  addedAt: number;
  lastReadAt: number;
  coverDataUrl?: string;
  language?: string;
  isSample?: boolean;
  bookmarks?: Bookmark[];
}

export interface BookContent {
  id: string;
  tokens: Token[];
  chapters: Chapter[];
}

export interface BookRecord extends BookMeta {
  tokens: Token[];
  chapters: Chapter[];
  bookmarks: Bookmark[];
}

export interface ReaderSettings {
  wpm: number;
  calibratedBaseWpm: number | null;
  chunkSize: 1 | 2 | 3;
  smartPauses: boolean;
  rampUp: boolean;
  theme: ThemeId;
  font: FontId;
  fontSize: number;
  orpColor: string;
  showReticle: boolean;
  showContext: boolean;
  holdToRead: boolean;
  beatMode: BeatMode;
  beatVolume: number;
  language: Language;
}

export interface OrpParts {
  before: string;
  pivot: string;
  after: string;
  fullText: string;
}
