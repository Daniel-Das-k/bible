import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, HIGHLIGHT_RGB, highlightWash, layout } from '@/theme/tokens';

type Props = {
  book: number;
  chapter: number;
  n: number;
  text: string;
  scale: number;
  /** Lit up: the verse you jumped to, the one being read aloud, or the leader's verse in a room. */
  lit?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Small marker on the right, e.g. a reader's initial in "Read together". */
  marker?: string;
};

/**
 * One verse in a chapter. The number sits inline in gold ahead of the words, rows carry no rules, and
 * the spacing is a paragraph's, so the chapter reads as prose rather than a list. Saved and noted marks
 * sit in the right margin.
 */
export const VerseRow = memo(function VerseRow({ book, chapter, n, text, scale, lit, onPress, onLongPress, marker }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const ref = `${book}:${chapter}:${n}`;
  const saved = useApp((s) => !!s.saved[`ref:${ref}`]);
  const noted = useApp((s) => !!s.notes[`ref:${ref}`]);
  const color = useApp((s) => s.highlights[ref]?.color);
  const fs = 18 * scale;

  // Some modern translations leave out verses that aren't in the earliest manuscripts.
  if (!text.trim()) {
    return (
      <View style={styles.row}>
        <Text style={styles.omitted}>
          <Text style={styles.number}>{n} </Text>
          Not found in the earliest manuscripts. Switch to KJV to read it.
        </Text>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={[styles.row, color && { backgroundColor: highlightWash(HIGHLIGHT_RGB[color], colors.scheme) }, lit && styles.lit]}
      accessibilityHint="Tap to save. Press and hold to highlight, share or pray.">
      <Text style={[styles.text, { fontSize: fs, lineHeight: fs * 1.55 }, (saved || lit || color) && { color: colors.text }]}>
        <Text style={[styles.number, { fontSize: fs * 0.62 }]}>{n} </Text>
        {text}
      </Text>
      {(saved || noted || marker) && (
        <View style={styles.marks}>
          {saved && <Icon name="bookmark" size={13} color={colors.gold} filled strokeWidth={1.6} />}
          {noted && <Icon name="note" size={13} color={colors.gold} strokeWidth={1.8} />}
          {marker && <Text style={styles.marker}>{marker}</Text>}
        </View>
      )}
    </Pressable>
  );
});

const useStyles = makeStyles((colors) => ({
  row: { paddingLeft: layout.gutter, paddingRight: layout.gutter + 16, paddingVertical: 7, borderRadius: layout.radius.sm },
  lit: { backgroundColor: colors.goldSoft, borderLeftWidth: 3, borderLeftColor: colors.gold, paddingLeft: layout.gutter - 3 },
  number: { fontFamily: fonts.uiMedium, color: colors.gold },
  marks: { position: 'absolute', right: 8, top: 10, alignItems: 'center', gap: 4 },
  marker: { fontFamily: fonts.uiSemi, fontSize: 11, color: colors.gold, letterSpacing: 0.5 },
  text: { fontFamily: fonts.read, color: colors.read },
  omitted: { fontFamily: fonts.readItalic, fontSize: 15, lineHeight: 22, color: colors.faint },
}));
