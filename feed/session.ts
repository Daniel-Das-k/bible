import type { Topic } from '@/data/content';
import { moodInfo } from '@/data/moods';
import type { Reel } from '@/lib/reels';
import { dayKey, moodToday, useApp } from '@/lib/store';

import { createFeed, type FeedItem, type ReaderContext } from './engine';

/** How strongly today's mood pulls the "For you" feed towards its topics. */
const MOOD_BOOST = 20;

/** Affinity scores with today's mood folded in. */
function currentAffinity() {
  const s = useApp.getState();
  const mood = moodToday(s);
  if (!mood) return s.affinity;
  const affinity = { ...s.affinity };
  for (const t of moodInfo(mood)?.topics ?? []) affinity[t] = (affinity[t] ?? 0) + MOOD_BOOST;
  return affinity;
}

function readerContext(): ReaderContext {
  const s = useApp.getState();
  return {
    kept: [...new Set([...Object.keys(s.saved), ...Object.keys(s.liked)])],
    seenNames: Object.keys(s.seenNames),
    watched: Object.keys(s.watched),
  };
}

export const dayItem = (): FeedItem => ({ kind: 'day', key: `day-${dayKey()}`, topics: [] });
export const goalItem = (): FeedItem => ({ kind: 'goal', key: `goal-${dayKey()}`, topics: [] });

/** One scroll session over the feed generator. */
export function createSession(topic: Topic | null, reels: Reel[]) {
  const feed = createFeed(topic, reels);
  const take = (n: number): FeedItem[] => {
    const s = useApp.getState();
    return feed.batch(n, topic ? s.affinity : currentAffinity(), s.translation, readerContext());
  };
  return {
    topic,
    /** The opening cards. "For you" opens every day with the day card: date, verse of the day, heart check-in. */
    start(n: number): FeedItem[] {
      return topic ? take(n) : [dayItem(), ...take(n)];
    },
    take,
    /** Swaps unread cards for fresh ones (after a check-in). */
    replace(_unread: FeedItem[], n: number): FeedItem[] {
      return take(n);
    },
  };
}
