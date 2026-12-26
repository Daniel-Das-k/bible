import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { CloseButton, PrimaryButton } from '@/components/ui';
import { EPISODES, FREE_EPISODES_PER_SEASON } from '@/data/reels';
import { haptic } from '@/lib/feedback';
import { buy, loadPlans, PLANS, restore, type Plan } from '@/lib/plus';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { eyebrow, fonts, layout } from '@/theme/tokens';

/** Fill these in before submitting; the stores require both links on a subscription screen. */
const TERMS_URL = Platform.OS === 'android' ? 'https://play.google.com/about/play-terms/' : 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const PRIVACY_URL = 'https://daniel-das-k.github.io/bible/privacy.html';

const PERKS = [
  { icon: 'film', text: `Every episode of Scarlet Thread, all ${EPISODES.length} and every new season` },
  { icon: 'play', text: 'Episodes play on, one after another, with nothing in the way' },
  { icon: 'heart', text: 'Keeps the feed, the reader and the daily verse free for everyone' },
] as const;

/** The one paid thing in the app. Reached only from a locked episode or the You tab, never on launch. */
export default function PlusScreen() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const plus = useApp((s) => s.plus);
  const [plans, setPlans] = useState<Plan[]>(PLANS);
  const [choice, setChoice] = useState<Plan['id']>('yearly');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadPlans().then(setPlans);
  }, []);

  const say = (title: string, message: string) => (Platform.OS === 'web' ? window.alert(`${title}\n${message}`) : Alert.alert(title, message));

  const purchase = async () => {
    const plan = plans.find((p) => p.id === choice)!;
    setBusy(true);
    const r = await buy(plan);
    setBusy(false);
    if (r.ok) {
      haptic.success();
      router.back();
    } else if (r.message) say('Couldn’t complete the purchase', r.message);
  };

  const restoreNow = async () => {
    setBusy(true);
    const r = await restore();
    setBusy(false);
    if (r.ok) {
      haptic.success();
      router.back();
    } else if (r.message) say('Restore', r.message);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 30 }]} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>Scarlet Thread Plus</Text>
        <Text style={styles.title}>{plus ? 'You have Plus.' : 'Every episode, every season.'}</Text>
        <Text style={styles.lead}>
          {plus
            ? 'Thank you. Every episode is open, and new seasons arrive as they are finished.'
            : `The first ${FREE_EPISODES_PER_SEASON} episodes of each season are free. Plus opens the rest, and keeps everything else in the app free for everyone.`}
        </Text>

        <View style={styles.perks}>
          {PERKS.map((p) => (
            <View key={p.text} style={styles.perk}>
              <View style={styles.perkIcon}>
                <Icon name={p.icon} size={16} color={colors.gold} />
              </View>
              <Text style={styles.perkText}>{p.text}</Text>
            </View>
          ))}
        </View>

        {!plus && (
          <>
            <View style={styles.plans}>
              {plans.map((p) => {
                const on = p.id === choice;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => {
                      haptic.tap();
                      setChoice(p.id);
                    }}
                    style={[styles.plan, on && styles.planOn]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.planTitle}>{p.title}</Text>
                      {p.note && <Text style={styles.planNote}>{p.note}</Text>}
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.planPrice, on && { color: colors.gold }]}>{p.price}</Text>
                      <Text style={styles.planPer}>{p.per}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <PrimaryButton label={busy ? 'One moment…' : choice === 'yearly' ? 'Start 7 days free' : 'Subscribe'} onPress={() => !busy && purchase()} style={{ marginTop: 18 }} />
            <Pressable onPress={() => !busy && restoreNow()} style={styles.restore} accessibilityRole="button">
              <Text style={styles.restoreText}>Restore purchases</Text>
            </Pressable>
            <Text style={styles.fine}>
              Renews automatically until cancelled. Cancel any time in your App Store or Google Play settings. The free trial converts to the yearly plan unless cancelled before it ends.
            </Text>
            <Text style={styles.fine}>
              <Text style={styles.link} onPress={() => WebBrowser.openBrowserAsync(TERMS_URL)} accessibilityRole="link">
                Terms of use
              </Text>
              {' · '}
              <Text style={styles.link} onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)} accessibilityRole="link">
                Privacy policy
              </Text>
            </Text>
          </>
        )}
      </ScrollView>
      <CloseButton style={{ position: 'absolute', top: insets.top + 4, right: 16 }} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { paddingHorizontal: layout.gutter, maxWidth: 560, width: '100%', alignSelf: 'center' },
  eyebrow: { ...eyebrow, color: colors.gold },
  title: { fontFamily: fonts.read, fontSize: 34, lineHeight: 42, color: colors.text, marginTop: 12 },
  lead: { fontFamily: fonts.read, fontSize: 17, lineHeight: 26, color: colors.read, marginTop: 12 },
  perks: { gap: 14, marginTop: 28 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  perkIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  perkText: { flex: 1, fontFamily: fonts.ui, fontSize: 15, lineHeight: 21, color: colors.text },
  plans: { gap: 10, marginTop: 30 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: layout.radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.raised },
  planOn: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  planTitle: { fontFamily: fonts.uiSemi, fontSize: 16, color: colors.text },
  planNote: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.quiet, marginTop: 2 },
  planPrice: { fontFamily: fonts.uiSemi, fontSize: 18, color: colors.text, fontVariant: ['tabular-nums'] },
  planPer: { fontFamily: fonts.ui, fontSize: 12, color: colors.quiet },
  restore: { alignSelf: 'center', paddingVertical: 14 },
  restoreText: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.read },
  fine: { fontFamily: fonts.ui, fontSize: 12, lineHeight: 17, color: colors.faint, textAlign: 'center', marginTop: 6 },
  link: { color: colors.quiet, textDecorationLine: 'underline' },
}));
