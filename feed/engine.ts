import { BOOKS, getChapter } from '@/lib/bible';
import { keyText, NAMES, PASSAGES, PRAYERS, type Passage, type Topic } from '@/data/content';
import type { Translation } from '@/lib/bible';
import type { Reel } from '@/lib/reels';

export type Quiz =
  | { type: 'book'; passage: Passage; options: string[]; answer: string }
  | { type: 'name'; prompt: string; options: string[]; answer: string; original: string };

export type FeedItem =
  | {
      kind: 'verse' | 'prayer' | 'name';
      key: string;
      id: string;
      topics: readonly Topic[];
      /** A verse the reader has kept, shown with its key line hidden until tapped. */
      blank?: boolean;
    }
  | { kind: 'quiz'; key: string; quiz: Quiz; topics: readonly Topic[] }
  | { kind: 'story'; key: string; reel: Reel; index: number; topics: readonly Topic[] }
  /** The day's opening card: the date, the verse of the day, and the heart check-in. */
  | { kind: 'day'; key: string; topics: readonly Topic[] }
  /** Shown once a day when the daily goal is met. */
  | { kind: 'goal'; key: string; topics: readonly Topic[] };

type Kind = 'verse' | 'prayer' | 'name' | 'quiz' | 'story';

/**
 * What the engine needs to know about the reader. Everything is read fresh for each batch so the
 * feed reflects what was saved, liked and watched a moment ago.
 */
export type ReaderContext = {
  /** Keys of saved and liked cards ("verse:…", "prayer:…", "ref:b:c:v"). */
  kept: readonly string[];
  /** Names of God the reader has already met. */
  seenNames: readonly string[];
  /** Scarlet Thread episodes watched. */
  watched: readonly string[];
};

// One "beat" of the feed. Verses carry it; the other cards keep it from feeling the same twice.
// The story beat is "continue the series"; the quiz beat is recall, built from what the reader kept.
const RHYTHM: Kind[] = ['verse', 'verse', 'prayer', 'verse', 'story', 'verse', 'name', 'verse', 'quiz', 'verse'];
const EXPLORE = 0.2;
const RECENT_WINDOW = 30;
/** Recall needs a few kept verses before it stops feeling like a test on strangers. */
const RECALL_MIN = 3;

type Pooled = { id: string; topics: readonly Topic[] };
const POOLS: Record<'verse' | 'prayer' | 'name', readonly Pooled[]> = { verse: PASSAGES, prayer: PRAYERS, name: NAMES };

const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

const shuffle = <T,>(xs: T[]) => {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
};

function weighted<T extends Pooled>(pool: readonly T[], affinity: Partial<Record<Topic, number>>): T {
  if (Math.random() < EXPLORE) return pick(pool);
  const weights = pool.map((p) => 1 + p.topics.reduce((s, t) => s + (affinity[t] ?? 0), 0));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/** The passages behind the reader's kept cards: feed passages, prayers, and single verses kept in the reader. */
export function keptPassages(kept: readonly string[]): Passage[] {
  const out: Passage[] = [];
  for (const k of kept) {
    const i = k.indexOf(':');
    const kind = k.slice(0, i);
    const id = k.slice(i + 1);
    if (kind === 'verse') {
      const p = PASSAGES.find((x) => x.id === id);
      if (p) out.push(p);
    } else if (kind === 'prayer') {
      const p = PRAYERS.find((x) => x.id === id);
      if (p) out.push(p);
    } else if (kind === 'ref') {
      const [book, chapter, verse] = id.split(':').map(Number);
      if (book && chapter && verse && getChapter('kjv', book, chapter)[verse - 1]) out.push({ id, book, chapter, from: verse, to: verse, key: verse, topics: [] });
    }
  }
  return out;
}

/** A recall quiz on something the reader kept, or null when there isn't enough to ask about yet. */
function makeRecall(ctx: ReaderContext, t: Translation): FeedItem | null {
  const passages = keptPassages(ctx.kept).filter((p) => keyText(p, t).length <= 170);
  const names = NAMES.filter((n) => ctx.seenNames.includes(n.id));
  const kinds: ('book' | 'blank' | 'name')[] = [];
  if (passages.length >= RECALL_MIN) kinds.push('book', 'blank');
  if (names.length >= 4) kinds.push('name');
  if (!kinds.length) return null;
  const kind = pick(kinds);
  if (kind === 'name') {
    const name = pick(names);
    const others = shuffle(NAMES.filter((n) => n.id !== name.id));
    const quiz: Quiz = { type: 'name', prompt: name.meaning, original: name.original, answer: name.name, options: shuffle([name.name, others[0].name, others[1].name]) };
    return { kind: 'quiz', key: '', quiz, topics: [] };
  }
  if (kind === 'blank') {
    // Only passages the feed can draw: single-verse feed cards, shown with the key line hidden.
    const known = passages.filter((p) => PASSAGES.some((x) => x.id === p.id) && p.to - p.from < 2 && keyText(p, t).length <= 160);
    if (known.length) {
      const p = pick(known);
      return { kind: 'verse', key: '', id: p.id, topics: p.topics, blank: true };
    }
  }
  const passage = pick(passages);
  const answer = BOOKS[passage.book - 1].name;
  const others = shuffle([...new Set(PASSAGES.map((p) => BOOKS[p.book - 1].name))].filter((n) => n !== answer));
  const quiz: Quiz = { type: 'book', passage, answer, options: shuffle([answer, others[0], others[1]]) };
  return { kind: 'quiz', key: '', quiz, topics: passage.topics };
}

/** The next episode to watch: the first unwatched one in order, else a themed or random one. */
export function nextEpisode(reels: Reel[], topic: Topic | null, ctx: ReaderContext, affinity: Partial<Record<Topic, number>>): Reel | null {
  if (!reels.length) return null;
  const unwatched = reels.filter((r) => !ctx.watched.includes(r.id));
  if (unwatched.length) {
    const themed = topic ? unwatched.filter((r) => r.topics.includes(topic)) : [];
    return themed[0] ?? unwatched[0];
  }
  const themed = topic ? reels.filter((r) => r.topics.includes(topic)) : reels;
  return weighted(themed.length ? themed : reels, affinity);
}

/**
 * Stateful generator for one feed session. `topic` narrows every pool to one theme;
 * `null` is the personalised "For you" feed driven by the affinity scores.
 */
export function createFeed(topic: Topic | null, reels: Reel[]) {
  let beat = 0;
  let serial = 0;
  const recent: string[] = [];

  const remember = (key: string) => {
    recent.push(key);
    if (recent.length > RECENT_WINDOW) recent.shift();
  };

  const next = (affinity: Partial<Record<Topic, number>>, t: Translation, ctx: ReaderContext): FeedItem => {
    let kind = RHYTHM[beat++ % RHYTHM.length];
    if (kind === 'story' && !reels.length) kind = 'verse';
    serial++;
    if (kind === 'quiz') {
      const recall = makeRecall(ctx, t);
      if (recall) return { ...recall, key: `${recall.kind}-${serial}` } as FeedItem;
      kind = 'verse';
    }
    if (kind === 'story') {
      const reel = nextEpisode(reels, topic, ctx, affinity)!;
      return { kind: 'story', key: `story-${reel.id}-${serial}`, reel, index: reels.indexOf(reel), topics: reel.topics };
    }
    const all = POOLS[kind];
    const themed = topic ? all.filter((p) => p.topics.includes(topic)) : all;
    const base = themed.length ? themed : all;
    const fresh = base.filter((p) => !recent.includes(`${kind}:${p.id}`));
    const choice = weighted(fresh.length ? fresh : base, affinity);
    remember(`${kind}:${choice.id}`);
    return { kind, key: `${kind}-${choice.id}-${serial}`, id: choice.id, topics: choice.topics };
  };

  return {
    batch(count: number, affinity: Partial<Record<Topic, number>>, t: Translation, ctx: ReaderContext) {
      return Array.from({ length: count }, () => next(affinity, t, ctx));
    },
  };
}
