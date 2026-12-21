import type { VerseRef } from '@/lib/bible';

// Curated verses of the day: [book, chapter, verseStart, verseEnd?]
const VERSES: [number, number, number, number?][] = [
  [43, 3, 16], [19, 23, 1], [20, 3, 5, 6], [50, 4, 13], [24, 29, 11], [45, 8, 28],
  [23, 41, 10], [6, 1, 9], [40, 11, 28], [19, 46, 1], [50, 4, 6, 7], [58, 11, 1],
  [45, 12, 2], [62, 4, 19], [43, 14, 27], [19, 119, 105], [40, 6, 33], [48, 5, 22, 23],
  [23, 40, 31], [45, 15, 13], [46, 13, 4, 5], [19, 37, 4], [60, 5, 7], [43, 16, 33],
  [5, 31, 6], [19, 27, 1], [49, 2, 8, 9], [47, 5, 17], [40, 5, 16], [59, 1, 5],
  [19, 34, 18], [25, 3, 22, 23], [43, 11, 25], [45, 5, 8], [33, 6, 8], [19, 139, 14],
  [51, 3, 23], [40, 28, 20], [19, 91, 1, 2], [20, 16, 3], [36, 3, 17], [43, 15, 5],
  [45, 10, 9], [23, 26, 3], [19, 16, 11], [55, 1, 7], [62, 1, 9], [19, 103, 2],
  [40, 22, 37], [58, 13, 8], [19, 121, 1, 2], [49, 3, 20], [43, 8, 12], [46, 16, 14],
  [19, 51, 10], [40, 7, 7], [61, 3, 9], [19, 118, 24], [43, 1, 1], [66, 21, 4],
];

function dayOfYear(d: Date) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86_400_000);
}

/** Same verse for everyone on a given calendar day. */
export function verseOfTheDay(date = new Date()): VerseRef {
  const [book, chapter, verseStart, verseEnd] = VERSES[(dayOfYear(date) + date.getFullYear()) % VERSES.length];
  return { book, chapter, verseStart, verseEnd };
}
