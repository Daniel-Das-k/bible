import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { passageVerses, type DivineName, type Prayer } from '@/data/content';
import type { Translation } from '@/lib/bible';
import { haptic } from '@/lib/feedback';
import { useApp, type TextSize } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts } from '@/theme/tokens';

import { Scripture } from '../reading';

/** A prayer from Scripture: one line on when to pray it, the words, and Amen. */
export function PrayerCard({ prayer, translation, size }: { prayer: Prayer; translation: Translation; size: TextSize }) {
  const styles = useStyles();
  return (
    <>
      <Text style={styles.when}>
        <Text style={styles.whenTitle}>{prayer.title}. </Text>
        {prayer.when}
      </Text>
      {/* A prayer is said as one piece, so no single verse is set brighter than the rest. */}
      <Scripture verses={passageVerses(prayer, translation)} size={size} numbers={false} />
      <View style={styles.actions}>
        <AmenButton />
      </View>
    </>
  );
}

/** Saying "Amen" to a prayer; the app keeps a private count. */
function AmenButton() {
  const colors = useColors();
  const styles = useStyles();
  const [said, setSaid] = useState(false);
  const count = useApp((s) => s.totals.amen);
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <View style={styles.amenRow}>
      <Pressable
        accessibilityRole="button"
        disabled={said}
        onPress={() => {
          setSaid(true);
          useApp.getState().sayAmen();
          scale.set(withSequence(withTiming(0.9, { duration: 80 }), withSpring(1, { damping: 8, stiffness: 300 })));
          haptic.success();
        }}>
        <Animated.View style={[styles.amen, said && styles.amenOn, style]}>
          <Text style={[styles.amenText, said && { color: colors.onGold }]}>{said ? 'Amen ✓' : 'Amen'}</Text>
        </Animated.View>
      </Pressable>
      {count > 0 && <Text style={styles.amenCount}>{count === 1 ? 'Prayed once' : `Prayed ${count} times`}</Text>}
    </View>
  );
}

/** A Name of God: the original large, then its meaning and one line to sit with. */
export function NameCard({ name }: { name: DivineName }) {
  const styles = useStyles();
  return (
    <>
      <Text style={styles.translit}>{name.name}</Text>
      <View style={styles.sayRow}>
        <Text style={styles.original}>{name.original}</Text>
        <Text style={styles.say}>{name.say}</Text>
      </View>
      <Text style={styles.meaning}>{name.meaning}</Text>
      <Text style={styles.reflection}>{name.reflection}</Text>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  when: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 20, color: colors.quiet, marginBottom: 22 },
  whenTitle: { fontFamily: fonts.uiMedium, color: colors.read },
  actions: { flexDirection: 'row', alignItems: 'center', marginTop: 26 },
  amenRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  amen: { height: 38, paddingHorizontal: 20, borderRadius: 19, borderWidth: 1, borderColor: colors.gold, justifyContent: 'center' },
  amenOn: { backgroundColor: colors.gold },
  amenText: { fontFamily: fonts.uiMedium, fontSize: 15, color: colors.gold },
  amenCount: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet },
  translit: { fontFamily: fonts.read, fontSize: 36, lineHeight: 44, color: colors.text },
  sayRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  original: { fontSize: 22, lineHeight: 32, color: colors.gold },
  say: { fontFamily: fonts.readItalic, fontSize: 15, color: colors.quiet },
  meaning: { fontFamily: fonts.read, fontSize: 21, lineHeight: 30, color: colors.read, marginTop: 14 },
  reflection: { fontFamily: fonts.readItalic, fontSize: 18, lineHeight: 27, color: colors.read, marginTop: 26 },
}));
