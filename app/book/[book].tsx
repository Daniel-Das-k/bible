import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openChapter } from '@/components/feed-card';
import { Icon } from '@/components/icon';
import { BOOKS, OT_COUNT } from '@/lib/bible';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

/** A book's chapters as a grid of numbers; the one you were last reading is marked in gold. */
export default function BookScreen() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const n = Number(useLocalSearchParams<{ book: string }>().book);
  const meta = BOOKS[n - 1];
  const lastRead = useApp((s) => s.lastRead);
  const cols = width > 600 ? 8 : 5;
  const size = (Math.min(width, 600) - layout.gutter * 2 - (cols - 1) * 10) / cols;

  if (!meta) return null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <Pressable hitSlop={12} onPress={() => router.back()} accessibilityLabel="Back" style={styles.back}>
          <Icon name="chevron-left" size={24} color={colors.read} strokeWidth={2} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        <Text style={styles.name}>{meta.name}</Text>
        <Text style={styles.meta}>
          {n <= OT_COUNT ? 'Old Testament' : 'New Testament'} · {meta.chapters} {meta.chapters === 1 ? 'chapter' : 'chapters'}
        </Text>
        <View style={styles.grid}>
          {Array.from({ length: meta.chapters }, (_, i) => i + 1).map((ch) => {
            const here = lastRead?.book === n && lastRead.chapter === ch;
            return (
              <Pressable
                key={ch}
                onPress={() => openChapter(n, ch)}
                style={({ pressed }) => [styles.cell, { width: size, height: size }, here && styles.cellHere, pressed && { opacity: 0.6 }]}>
                <Text style={[styles.num, here && { color: colors.gold }]}>{ch}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  bar: { height: 48, paddingHorizontal: 16, justifyContent: 'center' },
  back: { width: 32, height: 32, justifyContent: 'center' },
  content: { paddingHorizontal: layout.gutter, maxWidth: 600, width: '100%', alignSelf: 'center' },
  name: { fontFamily: fonts.read, fontSize: 32, color: colors.text },
  meta: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 },
  cell: {
    borderRadius: layout.radius.md,
    backgroundColor: colors.raised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellHere: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  num: { fontFamily: fonts.uiMedium, fontSize: 17, color: colors.text, fontVariant: ['tabular-nums'] },
}));
