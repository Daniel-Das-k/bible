import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArtPanel } from '@/components/art';
import { Icon } from '@/components/icon';
import { InkText } from '@/components/ink-text';
import { ProgressRule } from '@/components/progress-rule';
import { PrimaryButton } from '@/components/ui';
import { TOPICS, type Topic } from '@/data/content';
import { haptic } from '@/lib/feedback';
import { allowReminders } from '@/lib/reminders';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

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
 * A title page, then three questions on first open. Each answer visibly changes the app: the daily goal, what the
 * feed leans towards, and when it reminds you. Everything can be changed later in You.
 */
export default function WelcomeScreen() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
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
    if (step < 3) setStep(step + 1);
    else finish();
  };
  const canGo = step === 0 ? true : step === 1 ? !!pace : step === 2 ? wants.length > 0 : time !== null;

  const total = 4;
  const canBack = step > 0;

  return (
    <View style={styles.screen}>
      <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <Pressable
          hitSlop={12}
          disabled={!canBack}
          onPress={() => setStep(step - 1)}
          style={[styles.back, !canBack && styles.gone]}
          accessibilityLabel="Back">
          <Icon name="chevron-left" size={20} color={colors.read} strokeWidth={2} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <ProgressRule progress={step / (total - 1)} />
        </View>
      </View>

      {step === 0 && (
        <View style={styles.hook}>
          <ArtPanel art="nativity" fade="deep" caption="top" style={[styles.art, { height: height * 0.42 }]} />
          <View style={styles.hookWords}>
            <InkText key="hook" delay={350} style={styles.big}>
              Scroll the Bible, <Text style={styles.em}>not your feed.</Text>
            </InkText>
            <Animated.Text entering={FadeIn.delay(1700).duration(700)} style={styles.subCentre}>
              A verse for how you feel, the whole Bible to read, and the story told in episodes. Three questions and it is yours.
            </Animated.Text>
          </View>
        </View>
      )}

      {step > 0 && (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 12 }]} showsVerticalScrollIndicator={false}>
          {step === 1 && (
            <>
              <InkText key="q1" style={styles.title}>
                How is your Bible reading right now?
              </InkText>
              <Animated.Text key="s1" entering={FadeIn.delay(900).duration(600)} style={styles.subCentre}>
                This sets a daily goal you can actually hit.
              </Animated.Text>
              <Animated.View entering={FadeIn.delay(220).duration(400)} style={styles.list}>
                {PACES.map((p) => (
                  <Line key={p.id} label={p.label} note={p.note} on={pace === p.id} onPress={() => setPace(p.id)} />
                ))}
              </Animated.View>
            </>
          )}

          {step === 2 && (
            <>
              <InkText key="q2" style={styles.title}>
                What do you want more of?
              </InkText>
              <Animated.Text key="s2" entering={FadeIn.delay(900).duration(600)} style={styles.subCentre}>
                Pick any. The feed leans this way from day one.
              </Animated.Text>
              <Animated.View entering={FadeIn.delay(220).duration(400)} style={styles.grid}>
                {TOPICS.map((t) => {
                  const on = wants.includes(t.id);
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => {
                        haptic.tap();
                        setWants(on ? wants.filter((x) => x !== t.id) : [...wants, t.id]);
                      }}
                      style={({ pressed }) => [styles.cell, pressed && { opacity: 0.6 }]}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}>
                      <Text style={[styles.cellLabel, on && { color: colors.text }]}>{t.label}</Text>
                      <View style={[styles.rule, on && styles.ruleOn]} />
                    </Pressable>
                  );
                })}
              </Animated.View>
            </>
          )}

          {step === 3 && (
            <>
              <InkText key="q3" style={styles.title}>
                When should today’s verse find you?
              </InkText>
              <Animated.Text key="s3" entering={FadeIn.delay(900).duration(600)} style={styles.subCentre}>
                One quiet notification a day. Nothing else.
              </Animated.Text>
              <Animated.View entering={FadeIn.delay(220).duration(400)} style={styles.list}>
                {TIMES.map((t) => (
                  <Line key={t.id} label={t.label} on={time === t.id} onPress={() => setTime(t.id)} />
                ))}
              </Animated.View>
              <Text style={styles.asideQuote}>“Thy word is a lamp unto my feet, and a light unto my path.”</Text>
              <Text style={styles.asideSource}>Psalm 119:105</Text>
            </>
          )}
        </ScrollView>
      )}

      <View style={[styles.foot, { paddingBottom: insets.bottom + 8 }]}>
        <PrimaryButton label={step === 0 ? 'Begin' : step < total - 1 ? 'Next' : 'Open my feed'} onPress={next} disabled={!canGo} />
        <Pressable
          onPress={() => {
            useApp.getState().set({ onboarded: true });
            router.replace('/');
          }}
          style={styles.skip}
          accessibilityRole="button">
          <Text style={styles.skipText}>Skip for now</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** One answer: a serif line with a round mark, and an optional note under it. */
function Line({ label, note, on, onPress }: { label: string; note?: string; on: boolean; onPress: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.line, pressed && { opacity: 0.6 }]}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.lineLabel, on && { color: colors.text }]}>{label}</Text>
        {note && <Text style={styles.lineNote}>{note}</Text>}
      </View>
      <View style={[styles.mark, on && styles.markOn]}>{on && <Icon name="check" size={13} color={colors.page} strokeWidth={3} />}</View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: layout.gutter - 8, paddingRight: layout.gutter, zIndex: 2 },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  gone: { opacity: 0 },
  hook: { flex: 1 },
  art: { marginTop: 8 },
  hookWords: { flex: 1, justifyContent: 'center', paddingHorizontal: layout.gutter, maxWidth: 600, width: '100%', alignSelf: 'center' },
  big: { fontFamily: fonts.read, fontSize: 34, lineHeight: 44, color: colors.text, textAlign: 'center' },
  em: { fontFamily: fonts.readItalic, color: colors.gold },
  content: { flexGrow: 1, paddingHorizontal: layout.gutter, paddingTop: 22, maxWidth: 600, width: '100%', alignSelf: 'center' },
  title: { fontFamily: fonts.read, fontSize: 28, lineHeight: 36, color: colors.text, textAlign: 'center' },
  subCentre: { fontFamily: fonts.ui, fontSize: 16, lineHeight: 23, color: colors.quiet, textAlign: 'center', marginTop: 10 },
  list: { marginTop: 14 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  lineLabel: { fontFamily: fonts.read, fontSize: 20, color: colors.quiet },
  lineNote: { fontFamily: fonts.ui, fontSize: 13.5, color: colors.faint, marginTop: 2 },
  mark: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  markOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, paddingTop: 8 },
  cell: { width: '46%', paddingTop: 16 },
  cellLabel: { fontFamily: fonts.read, fontSize: 18, color: colors.quiet, marginBottom: 10 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  ruleOn: { height: 2, backgroundColor: colors.gold },
  asideQuote: { fontFamily: fonts.readItalic, fontSize: 15.5, lineHeight: 23, color: colors.read, textAlign: 'center', marginTop: 24 },
  asideSource: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, textAlign: 'center', marginTop: 8 },
  foot: { paddingHorizontal: layout.gutter, paddingTop: 8, maxWidth: 600, width: '100%', alignSelf: 'center' },
  skip: { alignSelf: 'center', paddingVertical: 14 },
  skipText: { fontFamily: fonts.ui, fontSize: 14, color: colors.quiet },
}));
