import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Bar, PrimaryButton, Ring, SectionHeader, Segmented, Surface } from '@/components/ui';
import { NAMES } from '@/data/content';
import { FREE_EPISODES_PER_SEASON } from '@/data/reels';
import { cardStyle } from '@/data/styles';
import { REELS } from '@/lib/reels';
import { moodInfo, moodInk } from '@/data/moods';
import { openFeeling } from '@/components/emotion-tiles';
import { friendlyError, useAuth } from '@/lib/auth';
import { allowReminders } from '@/lib/reminders';
import type { Translation } from '@/lib/bible';
import { currentStreak, DAILY_GOALS, dayKey, isToday, moodToday, useApp, type TextSize } from '@/lib/store';
import { accountsOn } from '@/lib/supabase';
import { useTabBarSpace } from '@/theme/layout';
import { makeStyles, useColors, type AppearancePref } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

const TRANSLATION_OPTIONS: { id: Translation; label: string }[] = [
  { id: 'kjv', label: 'KJV' },
  { id: 'web', label: 'WEB' },
];
const APPEARANCE_OPTIONS: { id: AppearancePref; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'Auto' },
];
const SIZE_OPTIONS: { id: TextSize; label: string }[] = [
  { id: 's', label: 'Small' },
  { id: 'm', label: 'Medium' },
  { id: 'l', label: 'Large' },
];
const GOAL_OPTIONS = DAILY_GOALS.map((g) => ({ id: String(g), label: `${g} cards` }));
// React Native Web colours the 'on' thumb teal unless told otherwise.
const SWITCH_WEB = Platform.OS === 'web' ? ({ activeThumbColor: '#FFFFFF' } as object) : {};
const REMINDER_TIMES = [6, 7, 8, 9, 12, 21];
const clock = (h: number) => (h === 12 ? '12 pm' : h > 12 ? `${h - 12} pm` : `${h} am`);

export default function YouScreen() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const tabBar = useTabBarSpace();
  const s = useApp();
  const { session, signOut, deleteAccount, setDisplayName } = useAuth();
  const [editingName, setEditingName] = useState<string | null>(null);
  const mood = moodToday(s);
  const namesMet = NAMES.filter((n) => s.seenNames[n.id]).length;
  const streak = currentStreak(s);
  const target = s.dailyGoal;
  const viewed = isToday(s.day) ? s.viewedToday : 0;
  const left = Math.max(0, target - viewed);
  const streakNote = isToday(s.lastActiveDay)
    ? 'Today’s reading is done. One missed day never breaks a streak.'
    : streak
      ? `${left} more card${left === 1 ? '' : 's'} today. One missed day never breaks a streak.`
      : viewed
        ? `${left} more card${left === 1 ? '' : 's'} to finish today and start a streak.`
        : `Read ${target} cards today to start a streak.`;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return { key: dayKey(d), label: d.toLocaleDateString('en', { weekday: 'narrow' }), today: i === 6 };
  });
  const stats = [
    { value: s.activeDays.length, label: 'days in the Word' },
    { value: s.totals.amen, label: 'times Amen' },
    { value: Object.keys(s.notes).length, label: 'reflections' },
    { value: Object.values(s.journal).filter((p) => p.answered).length, label: 'prayers answered' },
    { value: s.totals.quizAnswered ? `${Math.round((s.totals.quizCorrect / s.totals.quizAnswered) * 100)}%` : '–', label: 'recall' },
    { value: Object.keys(s.watched).length, label: 'episodes watched' },
  ];
  const hasPractice = stats.some((st) => typeof st.value === 'number' && st.value > 0) || s.totals.quizAnswered > 0;
  const praying = Object.values(s.journal).filter((p) => !p.answered).length;
  const library = [
    { section: 'saved', icon: 'bookmark', label: 'Saved cards', count: Object.keys(s.saved).length },
    { section: 'highlights', icon: 'note', label: 'Highlights', count: Object.keys(s.highlights).length },
    { section: 'journal', icon: 'hands', label: 'Prayer journal', count: praying },
  ] as const;
  const watched = REELS.filter((r) => s.watched[r.id]).length;
  const user = session?.user;
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email;

  const saveName = async () => {
    if (editingName === null) return;
    try {
      if (editingName.trim()) await setDisplayName(editingName);
      setEditingName(null);
    } catch (e) {
      Alert.alert('Could not save your name', friendlyError(e));
    }
  };

  const toggleReminders = async (on: boolean) => {
    if (on && !(await allowReminders())) {
      Alert.alert(
        'Notifications are off',
        Platform.OS === 'web'
          ? 'Reminders work in the iPhone app.'
          : 'Turn on notifications for this app in Settings to get your daily verse.',
      );
      return;
    }
    s.set({ reminders: { ...s.reminders, on } });
  };

  const confirmDelete = () =>
    Alert.alert(
      'Delete account?',
      'This permanently deletes your account with its likes, saves, highlights, notes and prayers. This can’t be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteAccount().catch((e: Error) => Alert.alert('Could not delete account', e.message)),
        },
      ],
    );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: 40 + tabBar }]}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.greeting}>Grace and peace</Text>
        <Text style={styles.title}>Your journey</Text>

        <Surface style={styles.streak}>
          <View style={styles.streakTop}>
            <Text style={styles.streakNumber}>{streak}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.streakLabel}>day streak</Text>
              <Text style={styles.streakNote}>{streakNote}</Text>
            </View>
          </View>
          <View style={styles.week}>
            {week.map((d) => {
              const on = s.activeDays.includes(d.key);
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
        </Surface>

        <View style={styles.pair}>
          <Surface style={styles.half}>
            <Ring size={62} progress={Math.min(1, viewed / target)}>
              <Text style={styles.ringValue}>{viewed}</Text>
            </Ring>
            <Text style={styles.halfLabel}>cards today</Text>
            <Text style={styles.halfNote}>Goal {target}</Text>
          </Surface>
          <Surface style={styles.half}>
            <Text style={styles.halfLabel}>Your heart today</Text>
            {mood && moodInfo(mood) ? (
              <Pressable onPress={() => openFeeling(mood)} accessibilityRole="button">
                <Text style={[styles.mood, { color: moodInk(moodInfo(mood)!, colors.scheme) }]}>{moodInfo(mood)!.label}</Text>
                <Text style={styles.halfNote}>Tap for your verses</Text>
              </Pressable>
            ) : (
              // The question lives on the first feed card, so this is a quiet way there rather than an empty value.
              <Pressable onPress={() => router.navigate('/')} accessibilityRole="link" style={{ marginTop: 6 }}>
                <Text style={styles.halfNote}>Not asked yet.</Text>
                <Text style={styles.halfLink}>Tell me how you feel →</Text>
              </Pressable>
            )}
          </Surface>
        </View>

        <SectionHeader title="Your library" />
        <Surface style={styles.group}>
          {library.map((row, i) => (
            <Pressable
              key={row.section}
              onPress={() => router.push({ pathname: '/library', params: { section: row.section } })}
              style={[styles.libraryRow, i > 0 && styles.divider]}
              accessibilityRole="button">
              <View style={styles.libraryIcon}>
                <Icon name={row.icon} size={18} color={colors.gold} />
              </View>
              <Text style={styles.rowLabel}>{row.label}</Text>
              <Text style={styles.libraryCount}>{row.count}</Text>
              <Icon name="chevron-right" size={16} color={colors.faint} strokeWidth={2} />
            </Pressable>
          ))}
        </Surface>

        <SectionHeader title="Scarlet Thread" detail={`${watched} of ${REELS.length} episodes`} />
        <Pressable onPress={() => router.navigate('/stories')} accessibilityRole="button">
          {({ pressed }) => (
            <Surface style={pressed && { opacity: 0.85 }}>
              <Bar progress={watched / REELS.length} />
              <Text style={styles.collectionNote}>
                {watched === REELS.length
                  ? 'Every episode watched. Season 4 is coming.'
                  : `Next: ${REELS.find((r) => !s.watched[r.id])?.title ?? ''}`}
              </Text>
            </Surface>
          )}
        </Pressable>

        {/* The upsell belongs with the episodes it unlocks, not above the library. Plain, so the gold outline stays with "Start reading". */}
        <Pressable onPress={() => router.push('/plus')} accessibilityRole="button" style={{ marginTop: 12 }}>
          {({ pressed }) => (
            <Surface style={[styles.plusRow, pressed && { opacity: 0.85 }]}>
              <View style={styles.libraryIcon}>
                <Icon name="film" size={18} color={colors.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>{s.plus ? 'Scarlet Thread Plus' : 'Unlock every episode'}</Text>
                <Text style={styles.rowNote}>
                  {s.plus ? `All ${REELS.length} episodes are open. Thank you.` : `${FREE_EPISODES_PER_SEASON} free per season. Plus opens all ${REELS.length}.`}
                </Text>
              </View>
              <Icon name="chevron-right" size={16} color={colors.faint} strokeWidth={2} />
            </Surface>
          )}
        </Pressable>

        {/* Collections appear once there is something in them; a wall of zeros tells a new reader nothing. */}
        {namesMet > 0 && (
          <>
            <SectionHeader title="Names of God" detail={`${namesMet} of ${NAMES.length} met`} />
            <Surface>
              <Bar progress={namesMet / NAMES.length} />
              <View style={styles.names}>
                {NAMES.map((n) => {
                  const met = !!s.seenNames[n.id];
                  return (
                    <View key={n.id} style={[styles.name, met && styles.nameMet]}>
                      {met ? <Text style={styles.nameText}>{n.name}</Text> : <View style={styles.nameDot} />}
                    </View>
                  );
                })}
              </View>
            </Surface>
          </>
        )}

        {hasPractice && (
          <>
            <SectionHeader title="Your practice" />
            <View style={styles.grid}>
              {stats.map((st) => (
                <Surface key={st.label} style={styles.tile}>
                  <Text style={styles.tileValue}>{typeof st.value === 'number' ? st.value.toLocaleString() : st.value}</Text>
                  <Text style={styles.tileLabel}>{st.label}</Text>
                </Surface>
              ))}
            </View>
          </>
        )}

        {accountsOn && <SectionHeader title="Account" />}
        {accountsOn && (
          <Surface accent={!user}>
            {user ? (
              <>
                {editingName === null ? (
                  <Pressable
                    onPress={() => setEditingName((user.user_metadata?.full_name as string | undefined) ?? '')}
                    accessibilityHint="Edit your name">
                    <Text style={styles.accountName}>{name}</Text>
                    <Text style={styles.edit}>Edit name</Text>
                  </Pressable>
                ) : (
                  <View style={styles.nameEdit}>
                    <TextInput
                      value={editingName}
                      onChangeText={setEditingName}
                      placeholder="Your name"
                      placeholderTextColor={colors.faint}
                      selectionColor={colors.gold}
                      autoFocus
                      maxLength={40}
                      onSubmitEditing={saveName}
                      style={styles.nameInput}
                    />
                    <Pressable onPress={saveName} style={styles.nameSave}>
                      <Text style={styles.nameSaveText}>Save</Text>
                    </Pressable>
                  </View>
                )}
                <Text style={styles.accountNote}>{user.email}</Text>
                <Text style={styles.accountNote}>Your saves, highlights, notes, prayers and streak sync across your devices.</Text>
              </>
            ) : (
              <>
                <Text style={styles.accountName}>Keep your saves on every device</Text>
                <Text style={styles.accountNote}>Signing in is optional. Everything works without an account.</Text>
                <PrimaryButton label="Sign in" onPress={() => router.push('/sign-in')} style={{ marginTop: 16 }} />
              </>
            )}
          </Surface>
        )}

        <SectionHeader title="Reminders" />
        <Surface style={styles.group}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Daily verse</Text>
              <Text style={styles.rowNote}>A verse each morning, a fresh one every day.</Text>
            </View>
            <Switch value={s.reminders.on} onValueChange={toggleReminders} trackColor={{ true: colors.gold, false: colors.line }} thumbColor="#FFFFFF" {...SWITCH_WEB} />
          </View>
          {s.reminders.on && (
            <>
              <View style={[styles.setting, styles.divider]}>
                <Text style={styles.settingLabel}>Time</Text>
                <View style={styles.times}>
                  {REMINDER_TIMES.map((h) => {
                    const on = s.reminders.hour === h;
                    return (
                      <Pressable
                        key={h}
                        onPress={() => s.set({ reminders: { ...s.reminders, hour: h, minute: 0 } })}
                        style={[styles.time, on && styles.timeOn]}>
                        <Text style={[styles.timeText, on && { color: colors.gold }]}>{clock(h)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <View style={[styles.switchRow, styles.divider]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>Evening nudge</Text>
                  <Text style={styles.rowNote}>At 8 pm, only if today’s reading isn’t done.</Text>
                </View>
                <Switch
                  value={s.reminders.streakNudge}
                  onValueChange={(streakNudge) => s.set({ reminders: { ...s.reminders, streakNudge } })}
                  trackColor={{ true: colors.gold, false: colors.line }} thumbColor="#FFFFFF" {...SWITCH_WEB}
                />
              </View>
            </>
          )}
        </Surface>

        <SectionHeader title="Reading" />
        <Surface style={styles.group}>
          <Setting label="Translation">
            <Segmented value={s.translation} options={TRANSLATION_OPTIONS} onChange={(translation) => s.set({ translation })} />
          </Setting>
          <Setting label="Daily goal" divider>
            <Segmented value={String(s.dailyGoal)} options={GOAL_OPTIONS} onChange={(g) => s.set({ dailyGoal: Number(g) })} />
          </Setting>
          <Setting label="Text size" divider>
            <Segmented value={s.textSize} options={SIZE_OPTIONS} onChange={(textSize) => s.set({ textSize })} />
          </Setting>
        </Surface>

        <SectionHeader title="App" />
        <Surface style={styles.group}>
          <Pressable onPress={() => router.push('/styles')} style={styles.switchRow} accessibilityRole="button">
            <Text style={styles.rowLabel}>Card style</Text>
            <Text style={styles.rowDetail}>{cardStyle(s.cardStyle).name}</Text>
            <Icon name="chevron-right" size={16} color={colors.quiet} strokeWidth={2} />
          </Pressable>
          <Setting label="Appearance" divider>
            <Segmented value={s.appearance} options={APPEARANCE_OPTIONS} onChange={(appearance) => s.set({ appearance })} />
          </Setting>
          <View style={[styles.switchRow, styles.divider]}>
            <Text style={styles.rowLabel}>Vibration</Text>
            <Switch
              value={s.haptics}
              onValueChange={(haptics) => s.set({ haptics })}
              trackColor={{ true: colors.gold, false: colors.line }} thumbColor="#FFFFFF" {...SWITCH_WEB}
            />
          </View>
        </Surface>

        {user && (
          <Surface style={[styles.group, { marginTop: layout.gap }]}>
            <Pressable onPress={() => signOut()} style={styles.switchRow}>
              <Text style={styles.rowLabel}>Sign out</Text>
            </Pressable>
            <Pressable onPress={confirmDelete} style={[styles.switchRow, styles.divider]}>
              <Text style={[styles.rowLabel, { color: colors.wrong }]}>Delete account</Text>
            </Pressable>
          </Surface>
        )}

        <Text style={styles.credit}>Scripture: King James Version and World English Bible, both public domain.</Text>
        <Text style={styles.creditArt} onPress={() => Linking.openURL('https://www.metmuseum.org/hubs/open-access')} accessibilityRole="link">
          Paintings: medieval Bibles, Psalters and Books of Hours from The Metropolitan Museum of Art, public domain.
        </Text>
      </ScrollView>
    </View>
  );
}

function Setting({ label, divider, children }: { label: string; divider?: boolean; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={[styles.setting, divider && styles.divider]}>
      <Text style={styles.settingLabel}>{label}</Text>
      {children}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { paddingHorizontal: layout.gutter, maxWidth: 600, width: '100%', alignSelf: 'center' },
  greeting: { fontFamily: fonts.readItalic, fontSize: 18, color: colors.gold },
  title: { fontFamily: fonts.read, fontSize: 32, color: colors.text, marginTop: 2, marginBottom: 20 },
  streak: { gap: 18 },
  streakTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  streakNumber: { fontFamily: fonts.read, fontSize: 52, lineHeight: 60, color: colors.gold },
  streakLabel: { fontFamily: fonts.uiMedium, fontSize: 16, color: colors.text },
  streakNote: { fontFamily: fonts.ui, fontSize: 13.5, lineHeight: 19, color: colors.quiet, marginTop: 2 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 6 },
  dayDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  dayDotOn: { backgroundColor: colors.gold },
  dayDotToday: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.gold },
  dayLabel: { fontFamily: fonts.ui, fontSize: 12, color: colors.quiet },
  pair: { flexDirection: 'row', gap: 12, marginTop: 12 },
  half: { flex: 1, gap: 6 },
  ringValue: { fontFamily: fonts.uiSemi, fontSize: 18, color: colors.text },
  halfLabel: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.text, marginTop: 4 },
  halfNote: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.quiet },
  halfLink: { fontFamily: fonts.uiMedium, fontSize: 13.5, color: colors.gold, marginTop: 8 },
  mood: { fontFamily: fonts.read, fontSize: 24, color: colors.gold, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  plusRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  libraryRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  libraryIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  libraryCount: { fontFamily: fonts.ui, fontSize: 14, color: colors.quiet, fontVariant: ['tabular-nums'] },
  collectionNote: { fontFamily: fonts.ui, fontSize: 13.5, color: colors.quiet, marginTop: 12 },
  tile: { width: '47.8%', paddingVertical: 16 },
  tileValue: { fontFamily: fonts.read, fontSize: 26, color: colors.text },
  tileLabel: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, marginTop: 2 },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  name: {
    height: 30,
    minWidth: 30,
    borderRadius: 15,
    backgroundColor: colors.page,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  nameMet: { backgroundColor: colors.goldSoft },
  nameText: { fontFamily: fonts.uiMedium, fontSize: 12.5, color: colors.gold },
  nameDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.line },
  accountName: { fontFamily: fonts.read, fontSize: 19, lineHeight: 26, color: colors.text },
  accountNote: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 20, color: colors.quiet, marginTop: 4 },
  group: { paddingVertical: 4 },
  setting: { paddingVertical: 14, gap: 10 },
  settingLabel: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.read },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  rowLabel: { flex: 1, fontFamily: fonts.uiMedium, fontSize: 15, color: colors.text },
  edit: { fontFamily: fonts.ui, fontSize: 13, color: colors.gold, marginTop: 2 },
  nameEdit: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameInput: {
    flex: 1,
    height: 44,
    borderRadius: layout.radius.sm,
    paddingHorizontal: 12,
    fontFamily: fonts.read,
    fontSize: 17,
    color: colors.text,
    backgroundColor: colors.page,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  nameSave: { height: 44, paddingHorizontal: 16, borderRadius: layout.radius.sm, backgroundColor: colors.gold, justifyContent: 'center' },
  nameSaveText: { fontFamily: fonts.uiMedium, fontSize: 15, color: colors.onGold },
  rowNote: { fontFamily: fonts.ui, fontSize: 12.5, lineHeight: 17, color: colors.quiet, marginTop: 2 },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  time: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  timeOn: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  timeText: { fontFamily: fonts.uiMedium, fontSize: 13.5, color: colors.read },
  credit: { fontFamily: fonts.ui, fontSize: 12, color: colors.faint, textAlign: 'center', marginTop: 28 },
  creditArt: { fontFamily: fonts.ui, fontSize: 12, lineHeight: 17, color: colors.faint, textAlign: 'center', marginTop: 6, textDecorationLine: 'underline' },
  rowDetail: { fontFamily: fonts.ui, fontSize: 14, color: colors.quiet, marginRight: 4 },
}));
