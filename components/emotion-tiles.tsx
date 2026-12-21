import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { MOODS, moodColor, moodInk, type Mood } from '@/data/moods';
import { haptic } from '@/lib/feedback';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

import { Icon } from './icon';

/** Opens the swipeable verses for a feeling. */
export const openFeeling = (mood: Mood) => router.push({ pathname: '/feel/[mood]', params: { mood } });

type Props = {
  /** Called with the feeling tapped; defaults to opening its verses. */
  onPick?: (mood: Mood) => void;
  /** Today's answer, marked with a check. */
  chosen?: Mood | null;
  /** Shorter tiles without the hint line, for tighter spaces. */
  compact?: boolean;
};

/** Every feeling as a coloured card, two to a row. */
export function EmotionGrid({ onPick = openFeeling, chosen, compact }: Props) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.grid}>
      {MOODS.map((m) => {
        const ink = moodInk(m, colors.scheme);
        const on = m.id === chosen;
        return (
          <Pressable
            key={m.id}
            onPress={() => {
              haptic.tap();
              onPick(m.id);
            }}
            accessibilityRole="button"
            accessibilityLabel={`I feel ${m.label.toLowerCase()}`}
            style={({ pressed }) => [
              styles.tile,
              compact && styles.compact,
              // On the night page the colour stays in the dot and the edge, so ten tiles don't shout
              // over a two-colour palette; on parchment the wash is soft enough to carry the label too.
              {
                backgroundColor: moodColor(m, colors.scheme === 'dark' ? (on ? 0.14 : 0.07) : 0.12),
                borderColor: moodColor(m, on ? 0.9 : colors.scheme === 'dark' ? 0.25 : 0.35),
              },
              pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] },
            ]}>
            <View style={styles.top}>
              <View style={[styles.dot, { backgroundColor: ink }]} />
              <Text style={[styles.label, { color: colors.scheme === 'dark' && !on ? colors.text : ink }]}>{m.label}</Text>
              {on && <Icon name="check" size={15} color={ink} strokeWidth={2.4} />}
            </View>
            {!compact && <Text style={styles.hint}>{m.hint}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48.4%', borderRadius: layout.radius.md, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, gap: 3 },
  compact: { paddingVertical: 11 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { flex: 1, fontFamily: fonts.uiSemi, fontSize: 16 },
  hint: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.quiet, marginLeft: 16 },
}));
