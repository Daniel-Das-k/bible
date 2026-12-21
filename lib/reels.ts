import { useEffect, useState } from 'react';

import type { Topic } from '@/data/content';
import { EPISODES, episodeVideoUrl, isFreeEpisode } from '@/data/reels';
import type { VerseRef } from '@/lib/bible';
import { supabase } from '@/lib/supabase';

export type Reel = {
  id: string;
  season: number;
  episode: number;
  title: string;
  story: string; // one-line description shown over the video
  ref: VerseRef; // Old Testament moment
  echo: VerseRef | null; // where the New Testament picks it up
  topics: readonly Topic[];
  /** Free to watch; the rest need Plus. */
  free: boolean;
  videoUrl: string;
  /** Bundled poster (require) or a URL. */
  poster: number | string | null;
  color: string; // card colour behind the poster
};

/** The built-in Scarlet Thread series, in season and episode order. */
export const REELS: Reel[] = EPISODES.map((e) => ({
  id: e.id,
  season: e.season,
  episode: e.episode,
  title: e.title,
  story: e.story,
  ref: e.ref,
  echo: e.echo,
  topics: e.topics,
  free: isFreeEpisode(e),
  videoUrl: episodeVideoUrl(e),
  poster: e.poster,
  color: e.color,
}));

export const episodeLabel = (r: Pick<Reel, 'season' | 'episode'>) => `S${r.season} · E${r.episode}`;

type ReelRow = {
  id: string;
  title: string;
  story: string;
  book: number;
  chapter: number;
  verse_start: number;
  verse_end: number | null;
  echo_book: number | null;
  echo_chapter: number | null;
  echo_verse_start: number | null;
  echo_verse_end: number | null;
  season: number | null;
  episode: number | null;
  topics: string[] | null;
  video_url: string;
  thumbnail_url: string | null;
  color: string | null;
};

const fromRow = (r: ReelRow, local?: Reel): Reel => ({
  id: r.id,
  season: r.season ?? local?.season ?? 0,
  episode: r.episode ?? local?.episode ?? 0,
  title: r.title,
  story: r.story,
  ref: { book: r.book, chapter: r.chapter, verseStart: r.verse_start, verseEnd: r.verse_end ?? undefined },
  echo:
    r.echo_book && r.echo_chapter && r.echo_verse_start
      ? { book: r.echo_book, chapter: r.echo_chapter, verseStart: r.echo_verse_start, verseEnd: r.echo_verse_end ?? undefined }
      : (local?.echo ?? null),
  topics: (r.topics as Topic[] | null) ?? local?.topics ?? [],
  free: local?.free ?? isFreeEpisode({ episode: r.episode ?? 1 }),
  videoUrl: r.video_url,
  poster: r.thumbnail_url ?? local?.poster ?? null,
  color: r.color ?? local?.color ?? '#3B2F24',
});

let memo: Reel[] | null = null;
let inflight: Promise<Reel[]> | null = null;

/**
 * The reels to show: the built-in series, with any published rows from Supabase laid over it
 * (same id replaces the episode, new ids are appended). Without a backend it is just the series.
 * One request per launch: screens that mount together share it, and the answer is kept.
 */
export function fetchReels(): Promise<Reel[]> {
  if (memo) return Promise.resolve(memo);
  if (!supabase) return Promise.resolve(REELS);
  inflight ??= loadReels().finally(() => {
    inflight = null;
  });
  return inflight;
}

async function loadReels(): Promise<Reel[]> {
  if (memo) return memo;
  if (!supabase) return REELS;
  try {
    const { data, error } = await supabase
      .from('reels')
      .select('id,title,story,book,chapter,verse_start,verse_end,echo_book,echo_chapter,echo_verse_start,echo_verse_end,season,episode,topics,video_url,thumbnail_url,color')
      .eq('published', true)
      .order('sort_order', { ascending: true })
      // A dead or slow backend must never hold the feed up.
      .abortSignal(AbortSignal.timeout(4000));
    if (error || !data?.length) {
      if (error) console.warn('[reels] using the built-in series:', error.message);
      // Remember the answer: every screen that shows reels would otherwise re-hit a dead host.
      memo = REELS;
      return REELS;
    }
    const remote = new Map((data as ReelRow[]).map((r) => [r.id, r]));
    const merged = REELS.map((local) => (remote.has(local.id) ? fromRow(remote.get(local.id)!, local) : local));
    for (const r of data as ReelRow[]) if (!REELS.some((l) => l.id === r.id)) merged.push(fromRow(r));
    memo = merged;
    return memo;
  } catch (e) {
    console.warn('[reels] using the built-in series:', e);
    memo = REELS;
    return REELS;
  }
}

/** The built-in series straight away; the Supabase overlay, if any, replaces it when it arrives. */
export function useReels(): Reel[] {
  const [reels, setReels] = useState<Reel[]>(memo ?? REELS);
  useEffect(() => {
    let alive = true;
    fetchReels().then((r) => alive && r !== REELS && setReels(r));
    return () => {
      alive = false;
    };
  }, []);
  return reels;
}
