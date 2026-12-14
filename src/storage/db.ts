import type { BookContent, BookMeta, Bookmark, BookRecord, ParsedBook } from '../core/types';

const DB_NAME = 'unline-library-v1';
const DB_VERSION = 1;
const META_STORE = 'books_meta';
const CONTENT_STORE = 'books_content';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(META_STORE)) {
        const metaStore = db.createObjectStore(META_STORE, { keyPath: 'id' });
        metaStore.createIndex('lastReadAt', 'lastReadAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(CONTENT_STORE)) {
        db.createObjectStore(CONTENT_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function saveBook(
  parsed: ParsedBook,
  options?: { id?: string; isSample?: boolean },
): Promise<BookRecord> {
  const db = await openDatabase();
  const now = Date.now();
  const id = options?.id ?? createId('book');

  const meta: BookMeta = {
    id,
    title: parsed.title,
    author: parsed.author,
    format: parsed.format,
    wordCount: parsed.tokens.length,
    currentIndex: 0,
    addedAt: now,
    lastReadAt: now,
    coverDataUrl: parsed.coverDataUrl,
    language: parsed.language,
    isSample: options?.isSample,
    bookmarks: [],
  };

  const content: BookContent = {
    id,
    tokens: parsed.tokens,
    chapters: parsed.chapters,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([META_STORE, CONTENT_STORE], 'readwrite');
    tx.objectStore(META_STORE).put(meta);
    tx.objectStore(CONTENT_STORE).put(content);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save book'));
  });

  return { ...meta, ...content, bookmarks: [] };
}

export async function listBooks(): Promise<BookMeta[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META_STORE, 'readonly');
    const req = tx.objectStore(META_STORE).getAll();
    req.onsuccess = () => {
      const items = (req.result as BookMeta[])
        .map((m) => ({ ...m, bookmarks: Array.isArray(m.bookmarks) ? m.bookmarks : [] }))
        .sort((a, b) => b.lastReadAt - a.lastReadAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to list books'));
  });
}

export async function getBook(id: string): Promise<BookRecord | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([META_STORE, CONTENT_STORE], 'readonly');
    const metaReq = tx.objectStore(META_STORE).get(id);
    const contentReq = tx.objectStore(CONTENT_STORE).get(id);

    let meta: BookMeta | undefined;
    let content: BookContent | undefined;

    metaReq.onsuccess = () => {
      meta = metaReq.result as BookMeta | undefined;
    };
    contentReq.onsuccess = () => {
      content = contentReq.result as BookContent | undefined;
    };

    tx.oncomplete = () => {
      if (!meta || !content) {
        resolve(null);
      } else {
        resolve({
          ...meta,
          bookmarks: Array.isArray(meta.bookmarks) ? meta.bookmarks : [],
          tokens: content.tokens,
          chapters: content.chapters,
        });
      }
    };
    tx.onerror = () => reject(tx.error ?? new Error('Failed to load book'));
  });
}

export async function updateBookProgress(id: string, currentIndex: number): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(META_STORE, 'readwrite');
    const store = tx.objectStore(META_STORE);
    const req = store.get(id);
    req.onsuccess = () => {
      const meta = req.result as BookMeta | undefined;
      if (!meta) return;
      meta.currentIndex = Math.max(0, Math.min(currentIndex, Math.max(meta.wordCount - 1, 0)));
      meta.lastReadAt = Date.now();
      store.put(meta);
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to update progress'));
  });
}

export async function saveBookBookmarks(id: string, bookmarks: Bookmark[]): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(META_STORE, 'readwrite');
    const store = tx.objectStore(META_STORE);
    const req = store.get(id);
    req.onsuccess = () => {
      const meta = req.result as BookMeta | undefined;
      if (!meta) return;
      meta.bookmarks = [...bookmarks].sort((a, b) => a.wordIndex - b.wordIndex);
      store.put(meta);
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save bookmarks'));
  });
}

export async function deleteBook(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([META_STORE, CONTENT_STORE], 'readwrite');
    tx.objectStore(META_STORE).delete(id);
    tx.objectStore(CONTENT_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete book'));
  });
}
