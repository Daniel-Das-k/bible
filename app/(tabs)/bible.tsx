import { router } from 'expo-router';
import { useState } from 'react';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openChapter } from '@/components/feed-card';
import { Icon } from '@/components/icon';
import { Surface } from '@/components/ui';
import { ART } from '@/data/art';
import { BOOKS, OT_COUNT } from '@/lib/bible';
import { useApp } from '@/lib/store';
import { accountsOn } from '@/lib/supabase';
import { useTabBarSpace } from '@/theme/layout';
import { makeStyles, useColors } from '@/theme/theme';
import { eyebrow, fonts, layout, palettes } from '@/theme/tokens';

type Row = { n: number; name: string; chapters: number; testament: string };
const ROWS: Row[] = BOOKS.map((b, i) => ({ n: i + 1, ...b, testament: i < OT_COUNT ? 'Old Testament' : 'New Testament' }));
/** Where a first-time reader is sent: the Gospel of John. */
const START = { book: 43, chapter: 1, verse: 1 };

/** Matches a book by number or name ("1 john", "jn" doesn't, "john" does). */
function matches(r: Row, q: string) {
  if (!q) return true;
  if (/^\d+$/.test(q)) return String(r.n).startsWith(q);
  const plain = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  return plain(r.name).includes(plain(q));
}

/** The Bible itself: pick up where you left off, or find a book. Nothing else lives here. */
export default function BibleScreen() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const tabBar = useTabBarSpace();
  const lastRead = useApp((s) => s.lastRead);
  const lastListen = useApp((s) => s.lastListen);
  const [query, setQuery] = useState('');
  const q = query.trim();
  const shown = ROWS.filter((r) => matches(r, q));
  const resume = lastRead ?? START;

  return (
    <View style={styles.screen}>
      <FlatList
        data={shown}
        keyExtractor={(r) => String(r.n)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: 30 + tabBar }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Bible</Text>

            <Pressable onPress={() => openChapter(resume.book, resume.chapter, resume.verse)} accessibilityRole="button">
              {({ pressed }) => (
                // A page from a medieval Psalter behind the place you left off, as Scroll Quran sets its prayer card.
                <View style={[styles.artCard, pressed && { opacity: 0.9 }]}>
                  <Image source={ART.supper.source} contentFit="cover" style={StyleSheet.absoluteFill} accessible={false} />
                  <LinearGradient
                    colors={['rgba(12,21,18,0.15)', 'rgba(12,21,18,0.55)', 'rgba(12,21,18,0.88)']}
                    locations={[0, 0.45, 1]}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.artBody}>
                    <Text style={styles.artLabel}>{lastRead ? 'Continue reading' : 'Start reading'}</Text>
                    <View style={styles.artRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.artName}>
                          {BOOKS[resume.book - 1].name} {resume.chapter}
                        </Text>
                        <Text style={styles.artNote}>{lastRead ? `Verse ${resume.verse}` : 'The Gospel of John is a good first chapter.'}</Text>
                      </View>
                      <View style={styles.artGo}>
                        <Icon name="chevron-right" size={18} color={palettes.dark.onGold} strokeWidth={2.4} />
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </Pressable>

            {lastListen && (
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/read/[book]/[chapter]', params: { book: String(lastListen.book), chapter: String(lastListen.chapter), listen: '1' } })
                }>
                {({ pressed }) => (
                  <Surface style={[styles.continue, pressed && { opacity: 0.85 }]}>
                    <View style={styles.togetherIcon}>
                      <Icon name="headphones" size={20} color={colors.gold} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.continueLabel}>Continue listening</Text>
                      <Text style={styles.continueName}>
                        {BOOKS[lastListen.book - 1].name} {lastListen.chapter} · verse {lastListen.verse}
                      </Text>
                    </View>
                    <Icon name="chevron-right" size={18} color={colors.faint} strokeWidth={2} />
                  </Surface>
                )}
              </Pressable>
            )}

            {accountsOn && (
              <Pressable onPress={() => router.push('/together')}>
                {({ pressed }) => (
                  <Surface style={[styles.continue, pressed && { opacity: 0.85 }]}>
                    <View style={styles.togetherIcon}>
                      <Icon name="users" size={20} color={colors.gold} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.continueName}>Read together</Text>
                      <Text style={styles.continueNote}>Open a chapter with a friend or your group, live.</Text>
                    </View>
                    <Icon name="chevron-right" size={18} color={colors.faint} strokeWidth={2} />
                  </Surface>
                )}
              </Pressable>
            )}

            <View style={styles.search}>
              <Icon name="search" size={18} color={colors.quiet} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Find a book"
                placeholderTextColor={colors.faint}
                style={styles.searchInput}
                selectionColor={colors.gold}
                autoCorrect={false}
                returnKeyType="search"
              />
              {query ? (
                <Pressable hitSlop={10} onPress={() => setQuery('')} accessibilityLabel="Clear search">
                  <Icon name="x" size={16} color={colors.quiet} />
                </Pressable>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No book matches “{q}”.</Text>}
        renderItem={({ item }) => (
          <>
            {!q && (item.n === 1 || item.n === OT_COUNT + 1) && <Text style={styles.testament}>{item.testament}</Text>}
            <Pressable
              onPress={() => router.push({ pathname: '/book/[book]', params: { book: String(item.n) } })}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
              <View style={styles.num}>
                <Text style={styles.numText}>{item.n}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  {item.chapters} {item.chapters === 1 ? 'chapter' : 'chapters'}
                </Text>
              </View>
              <Icon name="chevron-right" size={16} color={colors.faint} strokeWidth={2} />
            </Pressable>
          </>
        )}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  artCard: { height: 168, borderRadius: layout.radius.lg, overflow: 'hidden', backgroundColor: palettes.dark.raised, marginBottom: 12 },
  artBody: { flex: 1, justifyContent: 'flex-end', padding: 18 },
  artLabel: { ...eyebrow, color: palettes.dark.gold },
  artRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 6 },
  artName: { fontFamily: fonts.read, fontSize: 28, color: palettes.dark.text },
  artNote: { fontFamily: fonts.ui, fontSize: 13.5, color: palettes.dark.read, marginTop: 2 },
  artGo: { width: 36, height: 36, borderRadius: 18, backgroundColor: palettes.dark.gold, alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, backgroundColor: colors.page },
  content: { paddingHorizontal: layout.gutter, maxWidth: 600, width: '100%', alignSelf: 'center' },
  header: { marginBottom: 8, gap: layout.gap },
  title: { fontFamily: fonts.read, fontSize: 32, color: colors.text },
  togetherIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  continue: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  continueLabel: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.gold },
  continueName: { fontFamily: fonts.uiMedium, fontSize: 16, color: colors.text, marginTop: 2 },
  continueNote: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, marginTop: 2 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: layout.radius.md,
    backgroundColor: colors.raised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  searchInput: { flex: 1, fontFamily: fonts.ui, fontSize: 15, color: colors.text, padding: 0 },
  empty: { fontFamily: fonts.read, fontSize: 16, color: colors.quiet, marginTop: 20 },
  testament: { ...eyebrow, color: colors.quiet, marginTop: 18, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  num: { width: 36, height: 36, borderRadius: layout.radius.sm, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.gold, fontVariant: ['tabular-nums'] },
  name: { fontFamily: fonts.uiMedium, fontSize: 16, color: colors.text },
  meta: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.quiet, marginTop: 2 },
}));
