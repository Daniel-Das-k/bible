import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openChapter } from '@/components/feed-card';
import { openStory } from '@/components/cards/story-card';
import { Icon } from '@/components/icon';
import { HighlightsList, JournalList } from '@/components/journal-list';
import { exists, kindOf, SavedCard, type SavedKind } from '@/components/saved-tile';
import { PrimaryButton, Segmented, Surface } from '@/components/ui';
import { haptic } from '@/lib/feedback';
import { useReels } from '@/lib/reels';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'verse', label: 'Verses' },
  { id: 'prayer', label: 'Prayers' },
  { id: 'name', label: 'Names' },
  { id: 'story', label: 'Stories' },
  { id: 'notes', label: 'Reflections' },
] as const;

type Filter = (typeof FILTERS)[number]['id'];

const matchesKind = (k: string, f: Filter, notes: Record<string, unknown>) => {
  if (f === 'all') return true;
  if (f === 'notes') return !!notes[k];
  const kind: SavedKind = kindOf(k);
  return f === 'verse' ? kind === 'verse' || kind === 'ref' : kind === f;
};

type Section = 'saved' | 'highlights' | 'journal';

/** Everything the reader keeps: saved cards, highlights, and the prayer journal. Opened from You. */
export default function LibraryScreen() {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ section?: Section }>();
  const saved = useApp((s) => s.saved);
  const notes = useApp((s) => s.notes);
  const reels = useReels();
  const [filter, setFilter] = useState<Filter>('all');
  const [section, setSection] = useState<Section>(params.section ?? 'saved');
  const top = insets.top + 8;
  const bottom = 30 + insets.bottom;
  const title = (
    <>
      <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
        <Icon name="chevron-left" size={22} color={colors.text} strokeWidth={2} />
      </Pressable>
      <Text style={styles.title}>{section === 'journal' ? 'Prayer journal' : section === 'highlights' ? 'Highlights' : 'Saved'}</Text>
      <View style={{ marginTop: 14 }}>
        <Segmented
          value={section}
          options={[
            { id: 'saved', label: 'Saved' },
            { id: 'highlights', label: 'Highlights' },
            { id: 'journal', label: 'Prayers' },
          ]}
          onChange={(v) => {
            haptic.tap();
            setSection(v);
          }}
        />
      </View>
    </>
  );

  // Saved cards and cards with a reflection, newest first by whichever happened last.
  const when = new Map<string, number>();
  for (const [k, t] of Object.entries(saved)) when.set(k, t);
  for (const [k, n] of Object.entries(notes)) when.set(k, Math.max(when.get(k) ?? 0, n.at));
  const all = [...when.entries()].filter(([k]) => exists(k, reels)).sort((a, b) => b[1] - a[1]);
  const shown = all.filter(([k]) => matchesKind(k, filter, notes));
  const savedCount = Object.keys(saved).length;
  const noteCount = Object.keys(notes).length;

  const open = (k: string) => {
    const kind = kindOf(k);
    const id = k.slice(k.indexOf(':') + 1);
    if (kind === 'story') return openStory(Math.max(0, reels.findIndex((r) => r.id === id)));
    if (kind === 'ref') {
      const [b, c, v] = id.split(':').map(Number);
      return openChapter(b, c, v);
    }
    router.push({ pathname: '/card/[key]', params: { key: k } });
  };

  if (section !== 'saved') {
    const List = section === 'journal' ? JournalList : HighlightsList;
    return (
      <View style={styles.screen}>
        <List header={title} top={top} bottom={bottom} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={shown}
        keyExtractor={([k]) => k}
        contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: bottom }]}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListHeaderComponent={
          <View style={styles.header}>
            {title}
            <Text style={styles.summary}>
              {savedCount} {savedCount === 1 ? 'card' : 'cards'} · {noteCount} {noteCount === 1 ? 'reflection' : 'reflections'}
            </Text>

            {all.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills} style={styles.pillsWrap}>
                {FILTERS.map((f) => {
                  const on = f.id === filter;
                  const count = all.filter(([k]) => matchesKind(k, f.id, notes)).length;
                  if (f.id !== 'all' && count === 0) return null;
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() => {
                        haptic.tap();
                        setFilter(f.id);
                      }}
                      style={[styles.pill, on && styles.pillOn]}>
                      <Text style={[styles.pillText, on && styles.pillTextOn]}>{f.label}</Text>
                      <Text style={[styles.pillCount, on && styles.pillTextOn]}>{count}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        }
        ListEmptyComponent={<Empty />}
        renderItem={({ item: [k, at] }) => (
          <Pressable style={({ pressed }) => pressed && { opacity: 0.7 }} onPress={() => open(k)}>
            <SavedCard contentKey={k} at={at} reels={reels} />
          </Pressable>
        )}
      />
    </View>
  );
}

function Empty() {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Surface style={styles.empty}>
      <View style={styles.emptyIcons}>
        <Icon name="bookmark" size={22} color={colors.gold} />
        <Icon name="note" size={22} color={colors.gold} />
      </View>
      <Text style={styles.emptyTitle}>Keep the verses that stay with you</Text>
      <Text style={styles.emptyBody}>Tap the bookmark on any card to save it here, or the pen to write a reflection on it.</Text>
      <PrimaryButton label="Go to the feed" tone="quiet" onPress={() => router.navigate('/')} style={{ marginTop: 20, alignSelf: 'stretch' }} />
    </Surface>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { paddingHorizontal: layout.gutter, maxWidth: 600, width: '100%', alignSelf: 'center' },
  header: { marginBottom: layout.gap },
  back: { width: 36, height: 36, justifyContent: 'center', marginLeft: -8, marginBottom: 10 },
  title: { fontFamily: fonts.read, fontSize: 32, color: colors.text },
  summary: { fontFamily: fonts.ui, fontSize: 14, color: colors.quiet, marginTop: 14 },
  pillsWrap: { marginTop: 18, marginHorizontal: -layout.gutter },
  pills: { gap: 8, paddingHorizontal: layout.gutter },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: colors.raised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  pillOn: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  pillText: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.read },
  pillCount: { fontFamily: fonts.ui, fontSize: 13, color: colors.faint },
  pillTextOn: { color: colors.gold },
  empty: { alignItems: 'flex-start', padding: 22 },
  emptyIcons: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  emptyTitle: { fontFamily: fonts.read, fontSize: 20, lineHeight: 27, color: colors.text },
  emptyBody: { fontFamily: fonts.ui, fontSize: 14.5, lineHeight: 21, color: colors.quiet, marginTop: 6 },
}));
