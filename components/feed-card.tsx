import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Share, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { contentKey, NAMES, PASSAGES, passageRef, passageText, PRAYERS, type ContentKind } from '@/data/content';
import type { Mood } from '@/data/moods';
import type { FeedItem } from '@/feed/engine';
import { BOOKS, TRANSLATIONS, type Translation, formatRef, getPassage } from '@/lib/bible';
import { haptic } from '@/lib/feedback';
import { useApp } from '@/lib/store';
import { verseOfTheDay } from '@/lib/votd';
import { useChrome } from '@/theme/layout';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts } from '@/theme/tokens';

import { CardFooter } from './action-row';
import { CardFrame } from './card-frame';
import { DayCard } from './cards/day-card';
import { GoalCard } from './cards/goal-card';
import { NameCard, PrayerCard } from './cards/content-cards';
import { QuizCard } from './cards/quiz-card';
import { StoryCard } from './cards/story-card';
import { PagedVerseCard, VerseCard, versePages } from './cards/verse-card';
import { Icon } from './icon';
import { NoteSheet } from './note-sheet';
import { PageBars } from './reading';

type Props = { item: FeedItem; height: number; active: boolean; showHint?: boolean; onMood?: (mood: Mood) => void };

const findPassage = (item: FeedItem) =>
  item.kind === 'verse' ? PASSAGES.find((x) => x.id === item.id) : item.kind === 'prayer' ? PRAYERS.find((x) => x.id === item.id) : undefined;

/**
 * One quiet line saying where a card comes from. The footer has room for about twenty characters
 * beside the icons, so the reference leads and the speaker follows only in the longer form.
 */
export function footerLabel(item: FeedItem, form: 'short' | 'long' = 'long'): string {
  const long = form === 'long';
  switch (item.kind) {
    case 'verse':
    case 'prayer': {
      const p = findPassage(item);
      if (!p) return '';
      // The verse card already prints its own reference beneath the words, so its footer reads as the link it is.
      if (!long && item.kind === 'verse') return `Read in ${BOOKS[p.book - 1]?.name ?? ''} ${p.chapter}`;
      const speaker = long && p.speaker ? ` · ${p.speaker}` : '';
      return (item.kind === 'prayer' ? (long ? 'Prayer · ' : 'Prayer, ') : '') + passageRef(p) + speaker;
    }
    case 'name': {
      const n = NAMES.find((x) => x.id === item.id);
      return n ? (long ? `Name of God · ${n.ref}` : n.ref) : 'Name of God';
    }
    case 'quiz':
      return 'Quiz';
    case 'story':
      return long ? `Episode · S${item.reel.season} E${item.reel.episode}` : `S${item.reel.season} E${item.reel.episode}`;
    case 'day':
      return long ? `Verse of the day · ${formatRef(verseOfTheDay())}` : `Today · ${formatRef(verseOfTheDay())}`;
    case 'goal':
      return 'Daily goal';
  }
}

/** The key the day card is liked and saved under: its verse of the day, as the reader saves verses. */
const dayKeyOf = () => {
  const v = verseOfTheDay();
  return `ref:${v.book}:${v.chapter}:${v.verseStart}`;
};

/** Opens a verse or prayer card's passage in the full chapter. */
export function sourceOf(item: FeedItem): (() => void) | undefined {
  const p = findPassage(item);
  if (p) return () => openChapter(p.book, p.chapter, p.from);
  if (item.kind === 'story') return () => openChapter(item.reel.ref.book, item.reel.ref.chapter, item.reel.ref.verseStart);
  if (item.kind === 'day') {
    const v = verseOfTheDay();
    return () => openChapter(v.book, v.chapter, v.verseStart);
  }
  return undefined;
}

export const openChapter = (book: number, chapter: number, verse?: number) =>
  router.push({ pathname: '/read/[book]/[chapter]', params: { book: String(book), chapter: String(chapter), ...(verse ? { verse: String(verse) } : {}) } });

/** The text a card shares. */
function shareText(item: FeedItem, t: Translation) {
  const p = findPassage(item);
  if (p) return `“${passageText(p, t)}” (${passageRef(p)}, ${TRANSLATIONS[t]})`;
  if (item.kind === 'name') {
    const n = NAMES.find((x) => x.id === item.id)!;
    return `${n.name} (${n.original}): ${n.meaning}. ${n.ref}`;
  }
  if (item.kind === 'story') return `${item.reel.title} (Scarlet Thread): ${item.reel.story} ${formatRef(item.reel.ref)}${item.reel.echo ? ` → ${formatRef(item.reel.echo)}` : ''}`;
  if (item.kind === 'day') {
    const v = verseOfTheDay();
    return `“${getPassage(t, v)}” (${formatRef(v)}, ${TRANSLATIONS[t]})`;
  }
  return '';
}

export function FeedCard({ item, height, active, showHint, onMood }: Props) {
  const chrome = useChrome();
  const [page, setPage] = useState(0);
  const [noteOpen, setNoteOpen] = useState(false);
  const kind: ContentKind | null =
    item.kind === 'verse' || item.kind === 'prayer' || item.kind === 'name' ? item.kind : item.kind === 'story' ? 'story' : null;
  const key = kind ? contentKey(kind, item.kind === 'story' ? item.reel.id : (item as { id: string }).id) : item.kind === 'day' ? dayKeyOf() : null;
  const liked = useApp((s) => (key ? !!s.liked[key] : false));
  const saved = useApp((s) => (key ? !!s.saved[key] : false));
  const noted = useApp((s) => (key ? !!s.notes[key] : false));
  const translation = useApp((s) => s.translation);

  const passage = item.kind === 'verse' ? PASSAGES.find((p) => p.id === item.id) : undefined;
  const pages = passage && item.kind === 'verse' && !item.blank ? versePages(passage) : [];

  useEffect(() => {
    if (active && item.kind === 'name') useApp.getState().seeName(item.id);
  }, [active, item]);

  const tapSeen = useApp((s) => s.tapSeen);
  const turn = (side: 'next' | 'prev') => {
    const next = side === 'next' ? page + 1 : page - 1;
    if (next < 0 || next >= pages.length) return;
    haptic.tap();
    setPage(next);
    if (!tapSeen) useApp.getState().set({ tapSeen: true });
  };

  const { toggleLike, like, toggleSave } = useApp.getState();

  return (
    <CardFrame
      height={height}
      contentTop={chrome.contentTop}
      contentBottom={chrome.contentBottom}
      seed={key ?? item.key}
      onSingleTap={pages.length ? turn : undefined}
      onDoubleTap={
        key
          ? () => {
              like(key, item.topics);
              haptic.medium();
            }
          : undefined
      }
      overlay={
        <>
          {pages.length > 0 && <PageBars count={pages.length} index={page} top={chrome.contentTop - 6} />}
          <CardFooter
            label={footerLabel(item, 'short')}
            onSource={sourceOf(item)}
            bottom={chrome.footerBottom}
            actions={
              key
                ? {
                    liked,
                    saved,
                    noted,
                    onLike: () => (toggleLike(key, item.topics) ? haptic.medium() : haptic.tap()),
                    onSave: () => (toggleSave(key, item.topics) ? haptic.medium() : haptic.tap()),
                    onNote:
                      item.kind === 'story'
                        ? undefined
                        : () => {
                            haptic.tap();
                            setNoteOpen(true);
                          },
                    onShare: () => Share.share({ message: shareText(item, translation) }),
                  }
                : undefined
            }
          />
          {showHint && <SwipeHint bottom={chrome.contentBottom} />}
          {key && <NoteSheet open={noteOpen} noteKey={key} source={footerLabel(item)} onClose={() => setNoteOpen(false)} />}
        </>
      }>
      {/* One hint at a time: the swipe hint owns the first card, the tap hint waits for the next paged one. */}
      <CardBody item={item} pages={pages} page={page} onMood={onMood} tapHint={!tapSeen && !showHint} />
    </CardFrame>
  );
}

type BodyProps = { item: FeedItem; pages?: number[]; page?: number; onMood?: (mood: Mood) => void; tapHint?: boolean };

/** Renders a feed item's content. Shared by the feed and the saved-card viewer. */
export function CardBody({ item, pages = [], page = 0, onMood, tapHint }: BodyProps) {
  const translation = useApp((s) => s.translation);
  const size = useApp((s) => s.textSize);
  switch (item.kind) {
    case 'verse': {
      const passage = PASSAGES.find((p) => p.id === item.id);
      if (!passage) return null;
      return pages.length ? (
        <PagedVerseCard passage={passage} translation={translation} size={size} pages={pages} page={page} hint={tapHint} />
      ) : (
        <VerseCard passage={passage} translation={translation} size={size} blank={item.blank} />
      );
    }
    case 'prayer': {
      const prayer = PRAYERS.find((p) => p.id === item.id);
      return prayer ? <PrayerCard prayer={prayer} translation={translation} size={size} /> : null;
    }
    case 'name': {
      const name = NAMES.find((p) => p.id === item.id);
      return name ? <NameCard name={name} /> : null;
    }
    case 'quiz':
      return <QuizCard quiz={item.quiz} />;
    case 'story':
      return <StoryCard reel={item.reel} index={item.index} />;
    case 'day':
      return <DayCard onPick={onMood} />;
    case 'goal':
      return <GoalCard />;
  }
}

/** Builds a standalone feed item for a saved "<kind>:<id>" key (stories open in the Stories tab instead). */
export function itemFromKey(key: string): FeedItem | null {
  const i = key.indexOf(':');
  const kind = key.slice(0, i);
  const id = key.slice(i + 1);
  if (kind !== 'verse' && kind !== 'prayer' && kind !== 'name') return null;
  const pool = { verse: PASSAGES, prayer: PRAYERS, name: NAMES }[kind];
  const found = pool.find((p) => p.id === id);
  return found ? { kind, id, key, topics: found.topics } : null;
}

function SwipeHint({ bottom }: { bottom: number }) {
  const colors = useColors();
  const styles = useStyles();
  const y = useSharedValue(0);
  useEffect(() => {
    y.set(withDelay(1200, withRepeat(withSequence(withTiming(-5, { duration: 600 }), withTiming(0, { duration: 600 })), -1, false)));
  }, [y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.hint, { bottom }, style]}>
      <Icon name="chevron-up" size={16} color={colors.faint} strokeWidth={2} />
      <Text style={styles.hintText}>Swipe up for the next verse</Text>
    </Animated.View>
  );
}

const useStyles = makeStyles((colors) => ({
  hint: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 2 },
  hintText: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.faint },
}));
