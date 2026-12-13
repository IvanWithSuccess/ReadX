import type { Bookmark, Chapter } from '../core/types';
import type { Translations } from '../i18n';
import { attachLightDismissFallback } from './dialogs';
import { ICONS } from './icons';

export interface TocModalController {
  dialog: HTMLDialogElement;
  open: (
    chapters: Chapter[],
    bookmarks: Bookmark[],
    currentWordIndex: number,
    totalWords: number,
    t: Translations,
    initialTab?: 'chapters' | 'bookmarks',
  ) => void;
  refresh: (
    chapters: Chapter[],
    bookmarks: Bookmark[],
    currentWordIndex: number,
    totalWords: number,
    t: Translations,
  ) => void;
  close: () => void;
}

export function createTocModal(callbacks: {
  onJumpToWord: (wordIndex: number) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
  onUpdateBookmarkNote: (bookmarkId: string, note: string) => void;
}): TocModalController {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet-dialog sheet-right';
  dialog.id = 'toc-dialog';
  dialog.setAttribute('aria-labelledby', 'toc-dialog-title');
  attachLightDismissFallback(dialog);

  let activeTab: 'chapters' | 'bookmarks' = 'chapters';

  const header = document.createElement('div');
  header.className = 'sheet-header';
  const titleEl = document.createElement('h1');
  titleEl.id = 'toc-dialog-title';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn';
  closeBtn.innerHTML = ICONS.close;
  closeBtn.addEventListener('click', () => dialog.close());
  header.append(titleEl, closeBtn);

  const tabBar = document.createElement('div');
  tabBar.className = 'sheet-tabs';
  tabBar.setAttribute('role', 'tablist');

  const tabChaptersBtn = document.createElement('button');
  tabChaptersBtn.type = 'button';
  tabChaptersBtn.className = 'sheet-tab-btn';
  tabChaptersBtn.setAttribute('role', 'tab');

  const tabBookmarksBtn = document.createElement('button');
  tabBookmarksBtn.type = 'button';
  tabBookmarksBtn.className = 'sheet-tab-btn';
  tabBookmarksBtn.setAttribute('role', 'tab');
  tabBar.append(tabChaptersBtn, tabBookmarksBtn);

  const body = document.createElement('div');
  body.className = 'sheet-body';

  const chaptersPanel = document.createElement('div');
  const chapterList = document.createElement('ul');
  chapterList.className = 'toc-list';
  const emptyChaptersEl = document.createElement('p');
  emptyChaptersEl.className = 'empty-state';
  emptyChaptersEl.hidden = true;
  chaptersPanel.append(chapterList, emptyChaptersEl);

  const bookmarksPanel = document.createElement('div');
  const bookmarkList = document.createElement('ul');
  bookmarkList.className = 'bookmark-list';
  const emptyBookmarksEl = document.createElement('p');
  emptyBookmarksEl.className = 'empty-state';
  emptyBookmarksEl.hidden = true;
  bookmarksPanel.append(bookmarkList, emptyBookmarksEl);

  body.append(chaptersPanel, bookmarksPanel);
  dialog.append(header, tabBar, body);

  function setTab(tab: 'chapters' | 'bookmarks'): void {
    activeTab = tab;
    tabChaptersBtn.setAttribute('aria-selected', String(tab === 'chapters'));
    tabBookmarksBtn.setAttribute('aria-selected', String(tab === 'bookmarks'));
    chaptersPanel.hidden = tab !== 'chapters';
    bookmarksPanel.hidden = tab !== 'bookmarks';
  }

  tabChaptersBtn.addEventListener('click', () => setTab('chapters'));
  tabBookmarksBtn.addEventListener('click', () => setTab('bookmarks'));

  function findActiveChapterIndex(chapters: Chapter[], currentWordIndex: number): number {
    let active = -1;
    for (let i = 0; i < chapters.length; i++) {
      if (chapters[i].wordIndex <= currentWordIndex) {
        active = i;
      } else {
        break;
      }
    }
    return active;
  }

  function render(
    chapters: Chapter[],
    bookmarks: Bookmark[],
    currentWordIndex: number,
    totalWords: number,
    t: Translations,
  ): HTMLButtonElement | null {
    titleEl.textContent = t.tocTitle;
    closeBtn.setAttribute('aria-label', t.close);
    tabChaptersBtn.innerHTML = `${t.tabChapters} <span class="tab-count">${chapters.length}</span>`;
    tabBookmarksBtn.innerHTML = `${t.tabBookmarks} <span class="tab-count">${bookmarks.length}</span>`;
    emptyChaptersEl.textContent = t.noChapters;
    emptyBookmarksEl.textContent = t.noBookmarks;

    setTab(activeTab);

    // Chapters
    chapterList.innerHTML = '';
    emptyChaptersEl.hidden = chapters.length > 0;
    const activeIdx = findActiveChapterIndex(chapters, currentWordIndex);
    let activeButton: HTMLButtonElement | null = null;

    chapters.forEach((chapter, idx) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `toc-btn level-${Math.min(Math.max(chapter.level, 1), 3)}`;
      if (idx === activeIdx) {
        btn.classList.add('is-current');
        activeButton = btn;
      }

      const labelSpan = document.createElement('span');
      labelSpan.textContent = chapter.title;

      const pct = totalWords > 1 ? Math.round((chapter.wordIndex / (totalWords - 1)) * 100) : 0;
      const pctSpan = document.createElement('span');
      pctSpan.className = 'toc-pct';
      pctSpan.textContent = `${pct}%`;

      btn.append(labelSpan, pctSpan);
      btn.addEventListener('click', () => {
        callbacks.onJumpToWord(chapter.wordIndex);
        dialog.close();
      });

      li.append(btn);
      chapterList.append(li);
    });

    // Bookmarks
    bookmarkList.innerHTML = '';
    emptyBookmarksEl.hidden = bookmarks.length > 0;

    for (const bm of bookmarks) {
      const li = document.createElement('li');
      li.className = 'bookmark-card';

      const top = document.createElement('div');
      top.className = 'bookmark-card-top';

      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'bookmark-jump-btn';
      jumpBtn.addEventListener('click', () => {
        callbacks.onJumpToWord(bm.wordIndex);
        dialog.close();
      });

      const excerptEl = document.createElement('span');
      excerptEl.className = 'bookmark-excerpt';
      excerptEl.textContent = bm.excerpt;

      const pct = totalWords > 1 ? Math.round((bm.wordIndex / (totalWords - 1)) * 100) : 0;
      const metaEl = document.createElement('span');
      metaEl.className = 'bookmark-meta';
      const chapterPart = bm.chapterTitle ? `${bm.chapterTitle} · ` : '';
      metaEl.textContent = `${chapterPart}${pct}% · #${bm.wordIndex + 1}`;

      jumpBtn.append(excerptEl, metaEl);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'book-delete-btn';
      delBtn.setAttribute('aria-label', t.removeBookmark);
      delBtn.innerHTML = ICONS.trash;
      delBtn.addEventListener('click', () => callbacks.onDeleteBookmark(bm.id));

      top.append(jumpBtn, delBtn);

      const noteInput = document.createElement('input');
      noteInput.type = 'text';
      noteInput.className = 'bookmark-note-input';
      noteInput.placeholder = t.bookmarkNotePlaceholder;
      noteInput.value = bm.note ?? '';
      noteInput.setAttribute('aria-label', t.bookmarkNotePlaceholder);
      noteInput.addEventListener('change', () => {
        callbacks.onUpdateBookmarkNote(bm.id, noteInput.value.trim());
      });

      li.append(top, noteInput);
      bookmarkList.append(li);
    }

    return activeButton;
  }

  return {
    dialog,
    open(chapters, bookmarks, currentWordIndex, totalWords, t, initialTab) {
      activeTab = initialTab ?? (chapters.length === 0 && bookmarks.length > 0 ? 'bookmarks' : 'chapters');
      const activeButton = render(chapters, bookmarks, currentWordIndex, totalWords, t);
      if (!dialog.open) dialog.showModal();
      if (activeTab === 'chapters' && activeButton) {
        activeButton.scrollIntoView({ block: 'center' });
      }
    },
    refresh(chapters, bookmarks, currentWordIndex, totalWords, t) {
      if (dialog.open) {
        render(chapters, bookmarks, currentWordIndex, totalWords, t);
      }
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}
