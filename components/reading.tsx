import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import type { Verse } from '@/data/content';
import { haptic } from '@/lib/feedback';
import type { TextSize } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts } from '@/theme/tokens';

import { useFolio } from './card-style';

export const SIZE_SCALE: Record<TextSize, number> = { s: 0.88, m: 1, l: 1.14 };

/** Scripture is the brightest, largest thing on a card; the longer the passage, the smaller it is set. */
export function scriptureSize(chars: number) {
  if (chars <= 90) return 27;
  if (chars <= 160) return 24;
  if (chars <= 260) return 21.5;
  if (chars <= 400) return 19.5;
  return 18;
}

type ScriptureProps = {
  verses: Verse[];
  /** The verse set brighter than the rest; hidden until tapped when `blank`. */
  keyVerse?: number;
  size: TextSize;
  blank?: boolean;
  /** Small gold verse numbers before each verse. */
  numbers?: boolean;
  boost?: number;
};

/** Scripture on a card. The key verse is set brighter than the rest; nothing else is marked. */
export function Scripture({ verses, keyVerse, size, blank, numbers = verses.length > 1, boost = 0 }: ScriptureProps) {
  const styles = useStyles();
  const centre = useFolio() ? styles.centre : null;
  const [revealed, setRevealed] = useState(false);
  const chars = verses.reduce((s, v) => s + v.text.length, 0);
  const fs = (scriptureSize(chars) + boost) * SIZE_SCALE[size];
  const hidden = blank && !revealed;

  return (
    <View>
      <Text style={[styles.read, centre, { fontSize: fs, lineHeight: fs * 1.5 }]}>
        {verses.map((v, i) => {
          const isKey = v.n === keyVerse;
          return (
            <Text key={v.n}>
              {numbers && <Text style={[styles.num, { fontSize: fs * 0.55 }]}>{v.n}{' '}</Text>}
              {isKey && hidden ? (
                <Text
                  onPress={() => {
                    haptic.medium();
                    setRevealed(true);
                  }}
                  style={styles.blank}>
                  {v.text}
                </Text>
              ) : (
                <Text style={isKey || keyVerse == null ? styles.key : null}>{v.text}</Text>
              )}
              {i < verses.length - 1 ? ' ' : ''}
            </Text>
          );
        })}
      </Text>
      {hidden && <Text style={[styles.blankHint, centre]}>Tap the gap to see the missing verse</Text>}
    </View>
  );
}

/** Thin segmented bars for passages read in pages; sits just above the content area. */
export function PageBars({ count, index, top }: { count: number; index: number; top: number }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={[styles.bars, { top }]} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.bar, { backgroundColor: i <= index ? colors.gold : colors.line }]} />
      ))}
    </View>
  );
}

/** Small grey line under the content: a hint, a context line. */
export function Note({ children, style }: { children: ReactNode; style?: object }) {
  const styles = useStyles();
  const centre = useFolio() ? styles.centre : null;
  return <Text style={[styles.note, centre, style]}>{children}</Text>;
}

const useStyles = makeStyles((colors) => ({
  read: { fontFamily: fonts.read, color: colors.read },
  key: { color: colors.text },
  num: { fontFamily: fonts.uiMedium, color: colors.gold },
  blank: { color: 'transparent', backgroundColor: colors.line },
  blankHint: { fontFamily: fonts.ui, fontSize: 13, color: colors.faint, marginTop: 10 },
  bars: { position: 'absolute', left: 28, right: 28, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 2, borderRadius: 1 },
  note: { fontFamily: fonts.ui, fontSize: 13, color: colors.faint, marginTop: 18 },
  // In a world, scripture is centred in the scene's light, with a soft shadow of the scene's dark behind each line.
  centre: { textAlign: 'center', textShadowColor: `rgba(${colors.pageRgb},0.9)`, textShadowRadius: 10, textShadowOffset: { width: 0, height: 0 } },
}));
