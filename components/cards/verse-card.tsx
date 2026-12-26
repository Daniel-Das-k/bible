import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { passageRef, passageVerses, topicLabel, type Passage } from '@/data/content';
import { TRANSLATIONS, type Translation } from '@/lib/bible';
import type { TextSize } from '@/lib/store';
import { makeStyles } from '@/theme/theme';
import { eyebrow, fonts } from '@/theme/tokens';

import { useFolio } from '../card-style';
import { Note, Scripture } from '../reading';

type Common = { passage: Passage; translation: Translation; size: TextSize };

/** Passages of three or more verses are read one verse per page: tap the right side to go on, the left to go back. */
export function versePages(passage: Passage): number[] {
  if (passage.to - passage.from < 2) return [];
  return Array.from({ length: passage.to - passage.from + 1 }, (_, i) => passage.from + i);
}

export function VerseCard({ passage, translation, size, blank }: Common & { blank?: boolean }) {
  return (
    <Framed passage={passage} translation={translation}>
      <Scripture verses={passageVerses(passage, translation)} keyVerse={passage.key} size={size} blank={blank} />
    </Framed>
  );
}

/** `hint` shows the one-line tap hint under the verse; the page bars say the rest. */
export function PagedVerseCard({ passage, translation, size, pages, page, hint }: Common & { pages: number[]; page: number; hint?: boolean }) {
  const n = pages[Math.min(page, pages.length - 1)];
  const verse = passageVerses(passage, translation).find((v) => v.n === n)!;
  const last = page === pages.length - 1;
  return (
    <Framed passage={passage} translation={translation}>
      {/* The first page opens the passage, so it carries no stray number; later pages say which verse they are. */}
      <Scripture verses={[verse]} keyVerse={n === passage.key ? n : -1} size={size} numbers={n !== passage.from} boost={2} />
      {hint && !last && <Note>Tap the right side for the next verse</Note>}
    </Framed>
  );
}

/**
 * What the day card already does for its verse: a quiet line above saying what the passage is about,
 * and the reference beneath it, so the words never float on their own.
 */
function Framed({ passage, translation, children }: Pick<Common, 'passage' | 'translation'> & { children: ReactNode }) {
  const styles = useStyles();
  const centre = useFolio() ? styles.centre : null;
  const topic = passage.topics[0];
  return (
    <View>
      {topic && <Text style={[styles.eyebrow, centre]}>On {topicLabel(topic)}</Text>}
      {children}
      <Text style={[styles.ref, centre]}>
        {passageRef(passage)}
        {passage.speaker ? ` · ${passage.speaker}` : ''} · {TRANSLATIONS[translation]}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  eyebrow: { ...eyebrow, color: colors.gold, marginBottom: 14 },
  ref: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, marginTop: 14 },
  centre: { textAlign: 'center' },
}));
