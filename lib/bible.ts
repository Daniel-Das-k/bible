import books from '@/assets/bible/books.json';
import { loaders, type ChapterData } from '@/lib/bibleLoaders';

export type Translation = 'kjv' | 'web';

export const TRANSLATIONS: Record<Translation, string> = {
  kjv: 'King James Version',
  web: 'World English Bible',
};

export type BookMeta = { name: string; chapters: number };

/** 66 books in canonical order. Book numbers used throughout the app are 1-based. */
export const BOOKS: BookMeta[] = books;
export const OT_COUNT = 39;

const cache = new Map<string, ChapterData>();

function loadBook(t: Translation, book: number): ChapterData {
  const key = `${t}:${book}`;
  let data = cache.get(key);
  if (!data) {
    data = loaders[t][book - 1]();
    cache.set(key, data);
  }
  return data;
}

/** Verses of a chapter (1-based book & chapter). Returns [] if out of range. */
export function getChapter(t: Translation, book: number, chapter: number): string[] {
  if (book < 1 || book > 66) return [];
  return loadBook(t, book)[chapter - 1] ?? [];
}

export type VerseRef = { book: number; chapter: number; verseStart: number; verseEnd?: number };

export function formatRef(r: VerseRef): string {
  const name = BOOKS[r.book - 1]?.name ?? '?';
  const verses =
    r.verseEnd && r.verseEnd !== r.verseStart ? `${r.verseStart}-${r.verseEnd}` : `${r.verseStart}`;
  return `${name} ${r.chapter}:${verses}`;
}

export function getPassage(t: Translation, r: VerseRef): string {
  const verses = getChapter(t, r.book, r.chapter);
  return verses.slice(r.verseStart - 1, r.verseEnd ?? r.verseStart).join(' ');
}

/** Stable key for saved verses, e.g. "43:3:16". */
export const verseKey = (book: number, chapter: number, verse: number) =>
  `${book}:${chapter}:${verse}`;

export function parseVerseKey(key: string): VerseRef {
  const [book, chapter, verse] = key.split(':').map(Number);
  return { book, chapter, verseStart: verse };
}
