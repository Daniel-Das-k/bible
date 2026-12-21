import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { PrimaryButton } from '@/components/ui';
import { TOPICS, type Topic } from '@/data/content';
import { haptic } from '@/lib/feedback';
import { allowReminders } from '@/lib/reminders';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { eyebrow, fonts, layout } from '@/theme/tokens';

type Pace = 'starting' | 'onoff' | 'daily';
const PACES: { id: Pace; label: string; note: string; goal: number }[] = [
  { id: 'starting', label: 'Just starting', note: 'A few verses a day is plenty.', goal: 5 },
  { id: 'onoff', label: 'On and off', note: 'A rhythm that is easy to keep.', goal: 10 },
  { id: 'daily', label: 'Most days already', note: 'Room to go deeper.', goal: 20 },
];
const TIMES: { id: number; label: string }[] = [
  { id: 7, label: '7 am' },
  { id: 8, label: '8 am' },
  { id: 9, label: '9 am' },
  { id: 21, label: '9 pm' },
  { id: 0, label: 'Not now' },
];
/** How much a chosen theme leans the first feeds. */
const WANT_BOOST = 8;

/**
 * Three questions on first open. Each answer visibly changes the app: the daily goal, what the
 * feed leans towards, and when it reminds you. Everything can be changed later in You.
 */
export default function WelcomeScreen() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [pace, setPace] = useState<Pace | null>(null);
  const [wants, setWants] = useState<Topic[]>([]);
  const [time, setTime] = useState<number | null>(null);

  const finish = async () => {
    const s = useApp.getState();
    const affinity = { ...s.affinity };
    for (const t of wants) affinity[t] = Math.min(30, (affinity[t] ?? 0) + WANT_BOOST);
    const hour = time ?? 0;
    const on = hour > 0 && (await allowReminders());
    s.set({
      onboarded: true,
      dailyGoal: PACES.find((p) => p.id === pace)?.goal ?? 10,
      affinity,
      reminders: { ...s.reminders, on, hour: hour || s.reminders.hour, minute: 0 },
    });
    router.replace('/');
  };

  const next = () => {
    haptic.tap();
    if (step < 2) setStep(step + 1);
    else finish();
  };
  const canGo = step === 0 ? !!pace : step === 1 ? wants.length > 0 : time !== null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>Scarlet Thread</Text>
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, i <= step && styles.dotOn]} />
          ))}
        </View>

        {step === 0 && (
          <>
            <Text style={styles.title}>How is your Bible reading right now?</Text>
            <Text style={styles.sub}>This sets a daily goal you can actually hit.</Text>
            <View style={styles.options}>
              {PACES.map((p) => (
                <Option key={p.id} label={p.label} note={p.note} on={pace === p.id} onPress={() => setPace(p.id)} />
              ))}
            </View>
          </>
        )}

        {step === 1 && (
          <>
            <Text style={styles.title}>What do you want more of?</Text>
            <Text style={styles.sub}>Pick any. The feed leans this way from day one.</Text>
            <View style={styles.chips}>
              {TOPICS.map((t) => {
                const on = wants.includes(t.id);
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      haptic.tap();
                      setWants(on ? wants.filter((x) => x !== t.id) : [...wants, t.id]);
                    }}
                    style={[styles.chip, on && styles.chipOn]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}>
                    <Text style={[styles.chipText, on && { color: colors.gold }]}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.title}>When should today’s verse find you?</Text>
            <Text style={styles.sub}>One quiet notification a day. Nothing else.</Text>
            <View style={styles.chips}>
              {TIMES.map((t) => {
                const on = time === t.id;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      haptic.tap();
                      setTime(t.id);
                    }}
                    style={[styles.chip, on && styles.chipOn]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}>
                    <Text style={[styles.chipText, on && { color: colors.gold }]}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <View style={{ flex: 1 }} />
        <PrimaryButton label={step < 2 ? 'Next' : 'Open my feed'} onPress={next} disabled={!canGo} style={styles.button} />
        <Pressable
          onPress={() => {
            useApp.getState().set({ onboarded: true });
            router.replace('/');
          }}
          style={styles.skip}
          accessibilityRole="button">
          <Text style={styles.skipText}>Skip for now</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Option({ label, note, on, onPress }: { label: string; note: string; on: boolean; onPress: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[styles.option, on && styles.optionOn]}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}>
      <View style={{ flex: 1 }}>
        <Text style={styles.optionLabel}>{label}</Text>
        <Text style={styles.optionNote}>{note}</Text>
      </View>
      {on && <Icon name="check" size={18} color={colors.gold} strokeWidth={2.4} />}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { flexGrow: 1, paddingHorizontal: layout.gutter, maxWidth: 560, width: '100%', alignSelf: 'center' },
  eyebrow: { ...eyebrow, color: colors.gold },
  dots: { flexDirection: 'row', gap: 6, marginTop: 14, marginBottom: 28 },
  dot: { width: 22, height: 3, borderRadius: 2, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.gold },
  title: { fontFamily: fonts.read, fontSize: 30, lineHeight: 38, color: colors.text },
  sub: { fontFamily: fonts.ui, fontSize: 14.5, lineHeight: 20, color: colors.quiet, marginTop: 8, marginBottom: 22 },
  options: { gap: 10 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: layout.radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.raised },
  optionOn: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  optionLabel: { fontFamily: fonts.uiSemi, fontSize: 16, color: colors.text },
  optionNote: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { height: 42, paddingHorizontal: 18, borderRadius: 21, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.raised, justifyContent: 'center' },
  chipOn: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  chipText: { fontFamily: fonts.uiMedium, fontSize: 15, color: colors.read },
  button: { marginTop: 32 },
  skip: { alignSelf: 'center', paddingVertical: 14 },
  skipText: { fontFamily: fonts.ui, fontSize: 14, color: colors.quiet },
}));
