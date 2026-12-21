import { Share, Text, View } from 'react-native';

import { moodInfo } from '@/data/moods';
import { currentStreak, dayKey, moodToday, useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { eyebrow, fonts } from '@/theme/tokens';

import { Icon } from '../icon';
import { PrimaryButton } from '../ui';

/** Shown once a day, the moment the daily goal is met: the streak, the week, and a way to share it. */
export function GoalCard() {
  const colors = useColors();
  const styles = useStyles();
  const activeDays = useApp((s) => s.activeDays);
  const goal = useApp((s) => s.dailyGoal);
  const mood = useApp(moodToday);
  const streak = Math.max(1, currentStreak({ activeDays }));
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return { key: dayKey(d), label: d.toLocaleDateString('en', { weekday: 'narrow' }), today: i === 6 };
  });
  const feeling = mood ? moodInfo(mood) : undefined;
  const line = feeling
    ? `${goal} cards for a${/^[aeiou]/i.test(feeling.label) ? 'n' : ''} ${feeling.label.toLowerCase()} heart. He met you there.`
    : `${goal} cards today. The Word is working on you.`;

  return (
    <>
      <Text style={styles.eyebrow}>Today’s reading is done</Text>
      <View style={styles.streakRow}>
        <Text style={styles.number}>{streak}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{streak === 1 ? 'day in the Word' : 'days in a row'}</Text>
          <Text style={styles.note}>{streak === 1 ? 'Every streak starts here.' : 'Come back tomorrow to make it ' + (streak + 1) + '.'}</Text>
        </View>
      </View>
      <View style={styles.week}>
        {week.map((d) => {
          const on = activeDays.includes(d.key);
          return (
            <View key={d.key} style={styles.day}>
              <View style={[styles.dayDot, on && styles.dayDotOn, d.today && !on && styles.dayDotToday]}>
                {on && <Icon name="check" size={14} color={colors.onGold} strokeWidth={3} />}
              </View>
              <Text style={[styles.dayLabel, d.today && { color: colors.text }]}>{d.label}</Text>
            </View>
          );
        })}
      </View>
      <Text style={styles.line}>{line}</Text>
      <View style={styles.actions}>
        <PrimaryButton
          label="Share"
          tone="quiet"
          onPress={() => Share.share({ message: `Day ${streak} of reading the Bible every day with Scarlet Thread.` })}
          style={styles.share}
        />
        <Text style={styles.keep}>Keep going, or come back tomorrow.</Text>
      </View>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  eyebrow: { ...eyebrow, color: colors.gold },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 },
  number: { fontFamily: fonts.read, fontSize: 64, lineHeight: 72, color: colors.gold },
  label: { fontFamily: fonts.read, fontSize: 22, lineHeight: 28, color: colors.text },
  note: { fontFamily: fonts.ui, fontSize: 13.5, lineHeight: 19, color: colors.quiet, marginTop: 2 },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 },
  day: { alignItems: 'center', gap: 6 },
  dayDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  dayDotOn: { backgroundColor: colors.gold },
  dayDotToday: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.gold },
  dayLabel: { fontFamily: fonts.ui, fontSize: 12, color: colors.quiet },
  line: { fontFamily: fonts.read, fontSize: 18, lineHeight: 27, color: colors.read, marginTop: 26 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 24, flexWrap: 'wrap' },
  share: { height: 40, paddingHorizontal: 22 },
  keep: { fontFamily: fonts.ui, fontSize: 13, color: colors.faint },
}));
