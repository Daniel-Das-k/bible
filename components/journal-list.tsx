import { useState, type ReactElement } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { openChapter } from '@/components/feed-card';
import { Icon } from '@/components/icon';
import { PrayerSheet } from '@/components/prayer-sheet';
import { PrimaryButton, Surface, timeAgo } from '@/components/ui';
import { VerseRow } from '@/components/verse-row';
import { BOOKS, getChapter } from '@/lib/bible';
import { haptic } from '@/lib/feedback';
import { HIGHLIGHT_COLORS, useApp, type HighlightColor, type Prayer } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, HIGHLIGHT_RGB, layout } from '@/theme/tokens';

const refLabel = (ref: string) => {
  const [b, c, v] = ref.split(':').map(Number);
  return `${BOOKS[b - 1]?.name ?? '?'} ${c}:${v}`;
};

type ListProps = { header: ReactElement; bottom: number; top: number };

/** Prayer journal: open prayers first, then the answered ones to look back on. */
export function JournalList({ header, bottom, top }: ListProps) {
  const styles = useStyles();
  const colors = useColors();
  const journal = useApp((s) => s.journal);
  const [show, setShow] = useState<'open' | 'answered'>('open');
  const [sheet, setSheet] = useState<{ editId?: string } | null>(null);
  const all = Object.values(journal);
  const answered = all.filter((p) => p.answered).sort((a, b) => b.answered! - a.answered!);
  const open = all.filter((p) => !p.answered).sort((a, b) => b.created - a.created);
  const shown = show === 'open' ? open : answered;

  return (
    <>
      <FlatList
        data={shown}
        keyExtractor={(p) => p.id}
        contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: bottom }]}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListHeaderComponent={
          <View style={{ marginBottom: layout.gap }}>
            {header}
            <View style={styles.toolbar}>
              <View style={styles.tabs}>
                {(['open', 'answered'] as const).map((k) => (
                  <Pressable key={k} onPress={() => setShow(k)} style={[styles.tab, show === k && styles.tabOn]}>
                    <Text style={[styles.tabText, show === k && { color: colors.gold }]}>
                      {k === 'open' ? `Praying · ${open.length}` : `Answered · ${answered.length}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={() => setSheet({})} style={styles.add} accessibilityLabel="Write a new prayer">
                <Icon name="plus" size={18} color={colors.onGold} strokeWidth={2.2} />
              </Pressable>
            </View>
            {show === 'answered' && answered.length > 0 && (
              <Text style={styles.praise}>
                {answered.length} {answered.length === 1 ? 'prayer' : 'prayers'} answered. “Great is thy faithfulness.” Lamentations 3:23
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <Surface style={styles.empty}>
            <Icon name="hands" size={24} color={colors.gold} />
            <Text style={styles.emptyTitle}>{show === 'open' ? 'Bring your requests to God' : 'Answered prayers will gather here'}</Text>
            <Text style={styles.emptyBody}>
              {show === 'open'
                ? 'Write what’s on your heart. When He answers, mark it, and you’ll have a record of His faithfulness to come back to.'
                : 'When a prayer is answered, tap “Answered” on it. Looking back on these is one of the best encouragements there is.'}
            </Text>
            {show === 'open' && <PrimaryButton label="Write a prayer" onPress={() => setSheet({})} style={{ marginTop: 18, alignSelf: 'stretch' }} />}
          </Surface>
        }
        renderItem={({ item }) => <PrayerItem prayer={item} onEdit={() => setSheet({ editId: item.id })} />}
      />
      <PrayerSheet open={!!sheet} editId={sheet?.editId} onClose={() => setSheet(null)} />
    </>
  );
}

function PrayerItem({ prayer, onEdit }: { prayer: Prayer; onEdit: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  const remove = () => {
    const go = () => useApp.getState().deletePrayer(prayer.id);
    if (Platform.OS === 'web') return go();
    Alert.alert('Delete this prayer?', 'It will be removed from your journal on all your devices.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: go },
    ]);
  };
  return (
    <Surface style={prayer.answered ? styles.answeredCard : undefined}>
      <Text style={styles.when}>{prayer.answered ? `Answered ${timeAgo(prayer.answered)} · prayed ${timeAgo(prayer.created)}` : timeAgo(prayer.created)}</Text>
      <Pressable onPress={onEdit}>
        <Text style={styles.prayer}>{prayer.text}</Text>
      </Pressable>
      {prayer.ref && (
        <Pressable
          onPress={() => {
            const [b, c, v] = prayer.ref!.split(':').map(Number);
            openChapter(b, c, v);
          }}>
          <Text style={styles.ref}>{refLabel(prayer.ref)}</Text>
        </Pressable>
      )}
      <View style={styles.actions}>
        <Pressable
          onPress={() => {
            haptic.success();
            useApp.getState().toggleAnswered(prayer.id);
          }}
          style={[styles.answer, !!prayer.answered && { backgroundColor: colors.gold, borderColor: colors.gold }]}
          accessibilityRole="button">
          <Icon name="check" size={14} color={prayer.answered ? colors.onGold : colors.gold} strokeWidth={2.4} />
          <Text style={[styles.answerText, !!prayer.answered && { color: colors.onGold }]}>{prayer.answered ? 'Answered' : 'Mark answered'}</Text>
        </Pressable>
        <Pressable onPress={remove} hitSlop={10} accessibilityLabel="Delete prayer">
          <Icon name="trash" size={18} color={colors.faint} />
        </Pressable>
      </View>
    </Surface>
  );
}

/** Every highlighted verse, newest first, filterable by colour. */
export function HighlightsList({ header, bottom, top }: ListProps) {
  const styles = useStyles();
  const colors = useColors();
  const highlights = useApp((s) => s.highlights);
  const translation = useApp((s) => s.translation);
  const [color, setColor] = useState<HighlightColor | null>(null);
  const items = Object.entries(highlights)
    .filter(([, h]) => !color || h.color === color)
    .sort((a, b) => b[1].at - a[1].at);

  return (
    <FlatList
      data={items}
      keyExtractor={([ref]) => ref}
      contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: bottom }]}
      ListHeaderComponent={
        <View style={{ marginBottom: layout.gap }}>
          {header}
          <View style={styles.colorRow}>
            <Pressable onPress={() => setColor(null)} style={[styles.colorAll, !color && { borderColor: colors.gold }]}>
              <Text style={[styles.tabText, !color && { color: colors.gold }]}>All</Text>
            </Pressable>
            {HIGHLIGHT_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(color === c ? null : c)}
                accessibilityLabel={`Only ${c} highlights`}
                style={[styles.dot, { backgroundColor: `rgb(${HIGHLIGHT_RGB[c]})` }, color === c && { borderColor: colors.text }]}
              />
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={
        <Surface style={styles.empty}>
          <Text style={styles.emptyTitle}>Highlight the verses that speak to you</Text>
          <Text style={styles.emptyBody}>In the Bible reader, press and hold any verse and pick a colour.</Text>
        </Surface>
      }
      renderItem={({ item: [ref] }) => {
        const [b, c, v] = ref.split(':').map(Number);
        return (
          <View style={styles.hlWrap}>
            <Text style={styles.hlRef}>{refLabel(ref)}</Text>
            <VerseRow book={b} chapter={c} n={v} text={getChapter(translation, b, c)[v - 1] ?? ''} scale={1} onPress={() => openChapter(b, c, v)} />
          </View>
        );
      }}
    />
  );
}

const useStyles = makeStyles((colors) => ({
  content: { paddingHorizontal: layout.gutter, maxWidth: 600, width: '100%', alignSelf: 'center' },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { height: 34, paddingHorizontal: 14, borderRadius: 17, justifyContent: 'center', backgroundColor: colors.raised, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  tabOn: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  tabText: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.read },
  add: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  praise: { fontFamily: fonts.readItalic, fontSize: 15, lineHeight: 22, color: colors.gold, marginTop: 16 },
  empty: { alignItems: 'flex-start', padding: 22, gap: 6 },
  emptyTitle: { fontFamily: fonts.read, fontSize: 20, lineHeight: 27, color: colors.text, marginTop: 8 },
  emptyBody: { fontFamily: fonts.ui, fontSize: 14.5, lineHeight: 21, color: colors.quiet },
  answeredCard: { borderColor: colors.gold },
  when: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.quiet },
  prayer: { fontFamily: fonts.read, fontSize: 17, lineHeight: 26, color: colors.text, marginTop: 8 },
  ref: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.gold, marginTop: 8 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  answer: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, borderColor: colors.line },
  answerText: { fontFamily: fonts.uiMedium, fontSize: 13.5, color: colors.gold },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  colorAll: { height: 32, paddingHorizontal: 14, borderRadius: 16, justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  dot: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: 'transparent' },
  hlWrap: { marginHorizontal: -layout.gutter, marginBottom: 4 },
  hlRef: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.quiet, paddingHorizontal: layout.gutter, paddingTop: 12, paddingBottom: 2 },
}));
