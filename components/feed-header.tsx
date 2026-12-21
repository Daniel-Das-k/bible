import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TOPICS, topicLabel, type Topic } from '@/data/content';
import { haptic } from '@/lib/feedback';
import { isToday, useApp } from '@/lib/store';
import { HEADER_HEIGHT } from '@/theme/layout';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

import { Icon } from './icon';

export const WORDMARK = 'Scarlet Thread';

type Props = { topic: Topic | null; onTopic: (t: Topic | null) => void };

/** Wordmark, a topic picker and today's count. Nothing else sits above the verse. */
export function FeedHeader({ topic, onTopic }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const viewed = useApp((s) => (isToday(s.day) ? s.viewedToday : 0));
  const goal = useApp((s) => s.dailyGoal);
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.wrap, { paddingTop: insets.top }]} pointerEvents="box-none">
      <View style={styles.row}>
        <Text style={styles.word}>{WORDMARK}</Text>
        <View style={styles.right}>
          <Text style={styles.count} accessibilityLabel={`${viewed} of ${goal} cards today`}>
            {Math.min(viewed, goal)} of {goal}
          </Text>
          <Pressable
            hitSlop={10}
            onPress={() => {
              haptic.tap();
              setOpen(true);
            }}
            style={styles.picker}
            accessibilityRole="button"
            accessibilityLabel="Choose a topic">
            <Text style={styles.pickerText}>{topic ? topicLabel(topic) : 'For you'}</Text>
            <Icon name="chevron-down" size={16} color={colors.read} strokeWidth={2} />
          </Pressable>
        </View>
      </View>
      <TopicSheet
        open={open}
        topic={topic}
        onClose={() => setOpen(false)}
        onPick={(t) => {
          setOpen(false);
          if (t !== topic) onTopic(t);
        }}
      />
    </View>
  );
}

type SheetProps = { open: boolean; topic: Topic | null; onClose: () => void; onPick: (t: Topic | null) => void };

function TopicSheet({ open, topic, onClose, onPick }: SheetProps) {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const rows: { id: Topic | null; label: string }[] = [{ id: null, label: 'For you' }, ...TOPICS.map((t) => ({ id: t.id, label: t.label }))];
  return (
    <Modal visible={open} transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <Text style={styles.sheetTitle}>Show me</Text>
        {rows.map((r) => {
          const on = r.id === topic;
          return (
            <Pressable
              key={r.label}
              onPress={() => {
                haptic.tap();
                onPick(r.id);
              }}
              style={({ pressed }) => [styles.sheetRow, pressed && { opacity: 0.6 }]}>
              <Text style={[styles.sheetLabel, on && { color: colors.text }]}>{r.label}</Text>
              <View style={styles.sheetCheck}>{on && <Icon name="check" size={18} color={colors.gold} strokeWidth={2.2} />}</View>
            </Pressable>
          );
        })}
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { height: HEADER_HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: layout.gutter },
  // The wordmark in the same serif and gold as the eyebrow on You, so the tabs share one voice.
  word: { fontFamily: fonts.read, fontSize: 18, color: colors.gold },
  right: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  count: { fontFamily: fonts.ui, fontSize: 13, color: colors.faint, fontVariant: ['tabular-nums'] },
  picker: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pickerText: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.read },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: colors.raised, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 18, paddingHorizontal: 24 },
  sheetTitle: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, marginBottom: 6 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', height: 50, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  sheetLabel: { flex: 1, fontFamily: fonts.uiMedium, fontSize: 17, color: colors.read },
  sheetCheck: { width: 30, alignItems: 'flex-end' },
}));
