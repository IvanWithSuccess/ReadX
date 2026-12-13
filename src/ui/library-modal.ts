import type { BookMeta } from '../core/types';
import type { Translations } from '../i18n';
import { ACCEPTED_EXTENSIONS } from '../parsers';
import { attachLightDismissFallback } from './dialogs';
import { ICONS } from './icons';

export interface LibraryModalController {
  dialog: HTMLDialogElement;
  open: (books: BookMeta[], activeBookId: string | null, t: Translations) => void;
  refresh: (books: BookMeta[], activeBookId: string | null, t: Translations) => void;
  close: () => void;
}

export function createLibraryModal(callbacks: {
  onSelectBook: (id: string) => void;
  onDeleteBook: (id: string) => void;
  onImportFiles: (files: FileList | File[]) => void;
  onPasteSubmit: (text: string, title: string) => void;
}): LibraryModalController {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet-dialog sheet-right';
  dialog.id = 'library-dialog';
  dialog.setAttribute('aria-labelledby', 'library-dialog-title');
  attachLightDismissFallback(dialog);

  let currentTab: 'books' | 'paste' = 'books';
  let pendingDeleteId: string | null = null;
  let lastBooks: BookMeta[] = [];
  let lastActiveId: string | null = null;
  let lastT: Translations | null = null;

  const header = document.createElement('div');
  header.className = 'sheet-header';
  const titleEl = document.createElement('h1');
  titleEl.id = 'library-dialog-title';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn';
  closeBtn.innerHTML = ICONS.close;
  closeBtn.addEventListener('click', () => dialog.close());
  header.append(titleEl, closeBtn);

  // Underline sheet tabs
  const tabBar = document.createElement('div');
  tabBar.className = 'sheet-tabs';
  tabBar.setAttribute('role', 'tablist');

  const tabBooksBtn = document.createElement('button');
  tabBooksBtn.type = 'button';
  tabBooksBtn.className = 'sheet-tab-btn';
  tabBooksBtn.setAttribute('role', 'tab');

  const tabPasteBtn = document.createElement('button');
  tabPasteBtn.type = 'button';
  tabPasteBtn.className = 'sheet-tab-btn';
  tabPasteBtn.setAttribute('role', 'tab');
  tabBar.append(tabBooksBtn, tabPasteBtn);

  const body = document.createElement('div');
  body.className = 'sheet-body';

  // Panel 1: Books & file upload
  const booksPanel = document.createElement('div');
  booksPanel.style.display = 'flex';
  booksPanel.style.flexDirection = 'column';
  booksPanel.style.gap = '14px';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = ACCEPTED_EXTENSIONS;
  fileInput.multiple = true;
  fileInput.className = 'sr-only';
  fileInput.id = 'library-file-input';
  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files.length > 0) {
      callbacks.onImportFiles(fileInput.files);
      fileInput.value = '';
    }
  });

  const dropzone = document.createElement('div');
  dropzone.className = 'upload-dropzone';
  const dropTitle = document.createElement('div');
  dropTitle.className = 'upload-dropzone-title';
  const dropSub = document.createElement('div');
  dropSub.className = 'upload-dropzone-sub';
  const chooseBtn = document.createElement('button');
  chooseBtn.type = 'button';
  chooseBtn.className = 'primary-btn';
  chooseBtn.addEventListener('click', () => fileInput.click());
  dropzone.append(dropTitle, dropSub, chooseBtn, fileInput);

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('is-dragover');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    if (e.dataTransfer?.files?.length) {
      callbacks.onImportFiles(e.dataTransfer.files);
    }
  });

  const bookList = document.createElement('ul');
  bookList.className = 'book-list';
  const emptyEl = document.createElement('p');
  emptyEl.className = 'empty-state';
  emptyEl.hidden = true;

  booksPanel.append(dropzone, bookList, emptyEl);

  // Panel 2: Paste text
  const pasteForm = document.createElement('form');
  pasteForm.className = 'paste-form';
  pasteForm.hidden = true;

  const titleField = document.createElement('div');
  titleField.className = 'field';
  const pasteTitleLabel = document.createElement('label');
  pasteTitleLabel.htmlFor = 'paste-title-input';
  const pasteTitleInput = document.createElement('input');
  pasteTitleInput.id = 'paste-title-input';
  pasteTitleInput.type = 'text';
  pasteTitleInput.className = 'text-input';
  titleField.append(pasteTitleLabel, pasteTitleInput);

  const textField = document.createElement('div');
  textField.className = 'field';
  const pasteTextLabel = document.createElement('label');
  pasteTextLabel.htmlFor = 'paste-text-area';
  const pasteTextArea = document.createElement('textarea');
  pasteTextArea.id = 'paste-text-area';
  pasteTextArea.className = 'text-area';
  pasteTextArea.required = true;
  textField.append(pasteTextLabel, pasteTextArea);

  const pasteSubmitBtn = document.createElement('button');
  pasteSubmitBtn.type = 'submit';
  pasteSubmitBtn.className = 'primary-btn';
  pasteSubmitBtn.style.alignSelf = 'flex-start';

  pasteForm.append(titleField, textField, pasteSubmitBtn);
  pasteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = pasteTextArea.value.trim();
    if (!raw) return;
    callbacks.onPasteSubmit(raw, pasteTitleInput.value.trim());
    pasteTitleInput.value = '';
    pasteTextArea.value = '';
    dialog.close();
  });

  body.append(booksPanel, pasteForm);
  dialog.append(header, tabBar, body);

  function setTab(tab: 'books' | 'paste'): void {
    currentTab = tab;
    tabBooksBtn.setAttribute('aria-selected', String(tab === 'books'));
    tabPasteBtn.setAttribute('aria-selected', String(tab === 'paste'));
    booksPanel.style.display = tab === 'books' ? 'flex' : 'none';
    pasteForm.hidden = tab !== 'paste';
    if (tab === 'paste') {
      pasteTextArea.focus();
    }
  }

  tabBooksBtn.addEventListener('click', () => setTab('books'));
  tabPasteBtn.addEventListener('click', () => setTab('paste'));

  function render(books: BookMeta[], activeBookId: string | null, t: Translations): void {
    lastBooks = books;
    lastActiveId = activeBookId;
    lastT = t;

    titleEl.textContent = t.libraryTitle;
    closeBtn.setAttribute('aria-label', t.close);
    tabBooksBtn.innerHTML = `${t.tabBooks} <span class="tab-count">${books.length}</span>`;
    tabPasteBtn.textContent = t.tabPaste;

    dropTitle.textContent = t.dropzoneTitle;
    dropSub.textContent = t.dropzoneSubtitle;
    chooseBtn.innerHTML = `${ICONS.upload}<span>${t.chooseFile}</span>`;

    pasteTitleLabel.textContent = t.pasteTitleLabel;
    pasteTitleInput.placeholder = t.pasteTitlePlaceholder;
    pasteTextLabel.textContent = t.pasteTextLabel;
    pasteTextArea.placeholder = t.pasteTextPlaceholder;
    pasteSubmitBtn.textContent = t.startReading;
    emptyEl.textContent = t.emptyLibrary;

    setTab(currentTab);

    bookList.innerHTML = '';
    emptyEl.hidden = books.length > 0;

    for (const book of books) {
      const li = document.createElement('li');
      li.className = `book-item${book.id === activeBookId ? ' is-active' : ''}`;

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'book-item-open';
      openBtn.addEventListener('click', () => {
        callbacks.onSelectBook(book.id);
        dialog.close();
      });

      if (book.coverDataUrl) {
        const img = document.createElement('img');
        img.className = 'book-cover';
        img.src = book.coverDataUrl;
        img.alt = '';
        img.width = 34;
        img.height = 48;
        img.loading = 'lazy';
        openBtn.append(img);
      } else {
        const fallback = document.createElement('span');
        fallback.className = 'book-cover-fallback';
        fallback.setAttribute('aria-hidden', 'true');
        fallback.textContent = book.format;
        openBtn.append(fallback);
      }

      const info = document.createElement('span');
      info.className = 'book-item-info';

      const titleRow = document.createElement('span');
      titleRow.className = 'book-item-title-row';

      const bookTitle = document.createElement('span');
      bookTitle.className = 'book-item-title';
      bookTitle.textContent = book.title;
      titleRow.append(bookTitle);

      const formatBadge = document.createElement('span');
      formatBadge.className = 'badge';
      formatBadge.textContent = book.isSample ? t.sampleBadge : book.format;
      titleRow.append(formatBadge);

      const pct = book.wordCount > 1 ? Math.round((book.currentIndex / (book.wordCount - 1)) * 100) : 0;
      const bmCount = book.bookmarks?.length ?? 0;
      const meta = document.createElement('span');
      meta.className = 'book-item-meta';
      const authorPart = book.author ? `${book.author} · ` : '';
      const bmPart = bmCount > 0 ? ` · ${bmCount}★` : '';
      meta.textContent = `${authorPart}${book.wordCount.toLocaleString()} ${t.wordsCount} · ${pct}%${bmPart}`;

      const track = document.createElement('span');
      track.className = 'book-progress-track';
      const bar = document.createElement('span');
      bar.className = 'book-progress-bar';
      bar.style.width = `${pct}%`;
      track.append(bar);

      info.append(titleRow, meta, track);
      openBtn.append(info);
      li.append(openBtn);

      const isProtectedSample = Boolean(book.isSample) || book.id.startsWith('sample-');
      if (!isProtectedSample) {
        if (pendingDeleteId === book.id) {
          const confirmBtn = document.createElement('button');
          confirmBtn.type = 'button';
          confirmBtn.className = 'primary-btn';
          confirmBtn.style.padding = '5px 10px';
          confirmBtn.style.background = 'var(--danger)';
          confirmBtn.style.color = '#ffffff';
          confirmBtn.textContent = t.delete;
          confirmBtn.addEventListener('click', () => {
            pendingDeleteId = null;
            callbacks.onDeleteBook(book.id);
          });

          const cancelBtn = document.createElement('button');
          cancelBtn.type = 'button';
          cancelBtn.className = 'step-btn';
          cancelBtn.textContent = t.cancel;
          cancelBtn.addEventListener('click', () => {
            pendingDeleteId = null;
            if (lastT) render(lastBooks, lastActiveId, lastT);
          });
          li.append(cancelBtn, confirmBtn);
        } else {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'book-delete-btn';
          delBtn.setAttribute('aria-label', `${t.deleteBook}: ${book.title}`);
          delBtn.innerHTML = ICONS.trash;
          delBtn.addEventListener('click', () => {
            pendingDeleteId = book.id;
            if (lastT) render(lastBooks, lastActiveId, lastT);
          });
          li.append(delBtn);
        }
      }

      bookList.append(li);
    }
  }

  dialog.addEventListener('close', () => {
    pendingDeleteId = null;
  });

  return {
    dialog,
    open(books, activeBookId, t) {
      pendingDeleteId = null;
      render(books, activeBookId, t);
      if (!dialog.open) dialog.showModal();
    },
    refresh(books, activeBookId, t) {
      render(books, activeBookId, t);
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}
