import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { moodInfo, moodInk, type Mood } from '@/data/moods';
import { formatRef, getPassage } from '@/lib/bible';
import { haptic } from '@/lib/feedback';
import { moodToday, useApp } from '@/lib/store';
import { verseOfTheDay } from '@/lib/votd';
import { makeStyles, useColors } from '@/theme/theme';
import { eyebrow, fonts } from '@/theme/tokens';

import { EmotionGrid, openFeeling } from '../emotion-tiles';
import { Icon } from '../icon';

const DATE = new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * The first card of every day: the date, the verse of the day, and one honest question. Answering it
 * re-rolls the rest of today's feed in place; the feeling's own verses are one tap further.
 */
export function DayCard({ onPick }: { onPick?: (mood: Mood) => void }) {
  const colors = useColors();
  const styles = useStyles();
  const translation = useApp((s) => s.translation);
  const chosen = useApp(moodToday);
  const [changing, setChanging] = useState(false);
  const info = chosen ? moodInfo(chosen) : undefined;
  const votd = verseOfTheDay();
  const showGrid = !info || changing;

  return (
    <>
      <Text style={styles.date}>{DATE.format(new Date())}</Text>
      <Text style={styles.verse}>{getPassage(translation, votd)}</Text>
      <Text style={styles.ref}>Verse of the day · {formatRef(votd)}</Text>

      <View style={styles.rule} />

      {showGrid ? (
        <>
          <Text style={styles.question}>How is your heart today?</Text>
          <EmotionGrid
            compact
            chosen={chosen}
            onPick={(m) => {
              haptic.success();
              useApp.getState().setMood(m);
              setChanging(false);
              onPick?.(m);
            }}
          />
        </>
      ) : (
        <Animated.View entering={FadeIn.duration(400)} style={styles.answer}>
          <View style={styles.answerRow}>
            <View style={[styles.dot, { backgroundColor: moodInk(info, colors.scheme) }]} />
            <Text style={[styles.answerLabel, { color: moodInk(info, colors.scheme) }]}>{info.label} today</Text>
            <Pressable onPress={() => setChanging(true)} hitSlop={8} accessibilityRole="button">
              <Text style={styles.change}>Change</Text>
            </Pressable>
          </View>
          <Text style={styles.reply}>{info.reply}</Text>
          <Pressable onPress={() => openFeeling(info.id)} style={styles.deck} accessibilityRole="link">
            <Text style={[styles.deckText, { color: moodInk(info, colors.scheme) }]}>
              {info.verses.length} verses for a{/^[aeiou]/i.test(info.label) ? 'n' : ''} {info.label.toLowerCase()} heart
            </Text>
            <Icon name="chevron-right" size={16} color={moodInk(info, colors.scheme)} strokeWidth={2} />
          </Pressable>
          <Text style={styles.swipe}>Swipe up for today’s feed.</Text>
        </Animated.View>
      )}
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  date: { ...eyebrow, color: colors.gold },
  verse: { fontFamily: fonts.read, fontSize: 21, lineHeight: 31, color: colors.text, marginTop: 12 },
  ref: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, marginTop: 8 },
  rule: { height: 1, backgroundColor: colors.line, marginVertical: 22 },
  question: { fontFamily: fonts.read, fontSize: 22, lineHeight: 30, color: colors.text, marginBottom: 14 },
  answer: { gap: 10 },
  answerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  answerLabel: { flex: 1, fontFamily: fonts.uiSemi, fontSize: 15 },
  change: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet },
  reply: { fontFamily: fonts.read, fontSize: 17, lineHeight: 26, color: colors.read },
  deck: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  deckText: { fontFamily: fonts.uiMedium, fontSize: 14.5 },
  swipe: { fontFamily: fonts.ui, fontSize: 13, color: colors.faint, marginTop: 8 },
}));
