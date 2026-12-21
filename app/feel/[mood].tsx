import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Platform, Pressable, Share, Text, View, type ListViewToken } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardFooter } from '@/components/action-row';
import { CardFrame } from '@/components/card-frame';
import { openChapter } from '@/components/feed-card';
import { Icon } from '@/components/icon';
import { Scripture } from '@/components/reading';
import { CloseButton } from '@/components/ui';
import { passageRef, passageVerses, type Passage } from '@/data/content';
import { moodInfo, moodInk, type Mood, type MoodInfo, type MoodVerse } from '@/data/moods';
import { haptic } from '@/lib/feedback';
import { useApp } from '@/lib/store';
import { HEADER_HEIGHT } from '@/theme/layout';
import { makeStyles, useColors } from '@/theme/theme';
import { eyebrow, fonts, layout } from '@/theme/tokens';

type Item = { kind: 'intro' } | { kind: 'verse'; verse: MoodVerse; index: number } | { kind: 'prayer' };

const asPassage = (v: MoodVerse): Passage => ({ id: `${v.book}-${v.chapter}-${v.from}`, ...v, topics: [] });
/** Saved and liked as the key verse, so it shows up in Saved and opens in the reader. */
const verseKeyOf = (v: MoodVerse) => `ref:${v.book}:${v.chapter}:${v.key}`;

/** Verses for one feeling, full screen and swipeable, in that feeling's colour. */
export default function FeelingScreen() {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const info = moodInfo(useLocalSearchParams<{ mood: Mood }>().mood);
  const [height, setHeight] = useState(0);
  const [active, setActive] = useState(0);
  const [onViewable] = useState(() => ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const first = viewableItems.find((v) => v.isViewable && v.index != null);
    if (first?.index != null) setActive(first.index);
  });
  const [viewability] = useState({ itemVisiblePercentThreshold: 60 });
  if (!info) return null;

  const ink = moodInk(info, colors.scheme);
  const items: Item[] = [{ kind: 'intro' }, ...info.verses.map((verse, index) => ({ kind: 'verse' as const, verse, index })), { kind: 'prayer' }];
  const contentTop = insets.top + HEADER_HEIGHT + 16;
  const contentBottom = insets.bottom + 96;

  return (
    <View style={styles.screen} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 && (
        <FlatList
          data={items}
          keyExtractor={(it, i) => `${it.kind}-${i}`}
          renderItem={({ item }) => (
            <FeelCard item={item} info={info} height={height} contentTop={contentTop} contentBottom={contentBottom} bottom={insets.bottom + 20} />
          )}
          {...(Platform.OS === 'web'
            ? { pagingEnabled: true }
            : { snapToInterval: height, snapToAlignment: 'start' as const, disableIntervalMomentum: true })}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={viewability}
        />
      )}

      <View style={[styles.header, { paddingTop: insets.top }]} pointerEvents="box-none">
        <View style={styles.headerRow} pointerEvents="box-none">
          <View style={styles.badge}>
            <View style={[styles.dot, { backgroundColor: ink }]} />
            <Text style={[styles.badgeText, { color: ink }]}>{info.label}</Text>
          </View>
          <View style={styles.headerRight} pointerEvents="box-none">
            <Text style={styles.count}>
              {active + 1}/{items.length}
            </Text>
            <CloseButton />
          </View>
        </View>
        <View style={styles.bars} pointerEvents="none">
          {items.map((_, i) => (
            <View key={i} style={[styles.bar, { backgroundColor: i <= active ? ink : colors.line }]} />
          ))}
        </View>
      </View>
    </View>
  );
}

type CardProps = { item: Item; info: MoodInfo; height: number; contentTop: number; contentBottom: number; bottom: number };

function FeelCard({ item, info, height, contentTop, contentBottom, bottom }: CardProps) {
  const styles = useStyles();
  const colors = useColors();
  const ink = moodInk(info, colors.scheme);
  const translation = useApp((s) => s.translation);
  const size = useApp((s) => s.textSize);
  const key = item.kind === 'verse' ? verseKeyOf(item.verse) : null;
  const liked = useApp((s) => (key ? !!s.liked[key] : false));
  const saved = useApp((s) => (key ? !!s.saved[key] : false));

  if (item.kind === 'intro') {
    return (
      <CardFrame height={height} contentTop={contentTop} contentBottom={contentBottom} tint={info.rgb}>
        <Text style={[styles.eyebrow, { color: ink }]}>Feeling {info.label.toLowerCase()}</Text>
        <Text style={styles.headline}>{info.headline}</Text>
        <Text style={styles.welcome}>{info.welcome}</Text>
        <View style={styles.swipe}>
          <Icon name="chevron-up" size={16} color={ink} strokeWidth={2} />
          <Text style={[styles.swipeText, { color: ink }]}>Swipe up for {info.verses.length} verses for you</Text>
        </View>
      </CardFrame>
    );
  }

  if (item.kind === 'prayer') return <PrayerCard info={info} height={height} contentTop={contentTop} contentBottom={contentBottom} />;

  const p = asPassage(item.verse);
  const ref = passageRef(p);
  const { toggleLike, toggleSave, like } = useApp.getState();
  return (
    <CardFrame
      height={height}
      contentTop={contentTop}
      contentBottom={contentBottom}
      tint={info.rgb}
      onDoubleTap={() => {
        like(key!, info.topics);
        haptic.medium();
      }}
      overlay={
        <CardFooter
          label={ref}
          onSource={() => openChapter(p.book, p.chapter, p.from)}
          bottom={bottom}
          actions={{
            liked,
            saved,
            onLike: () => (toggleLike(key!, info.topics) ? haptic.medium() : haptic.tap()),
            onSave: () => (toggleSave(key!, info.topics) ? haptic.medium() : haptic.tap()),
            onShare: () => Share.share({ message: `“${passageVerses(p, translation).map((x) => x.text).join(' ')}” (${ref})\n\n${item.verse.lift}` }),
          }}
        />
      }>
      <Scripture verses={passageVerses(p, translation)} keyVerse={p.key} size={size} />
      <View style={[styles.lift, { borderLeftColor: ink }]}>
        <Text style={[styles.liftText, { color: ink }]}>{item.verse.lift}</Text>
      </View>
    </CardFrame>
  );
}

function PrayerCard({ info, height, contentTop, contentBottom }: { info: MoodInfo; height: number; contentTop: number; contentBottom: number }) {
  const styles = useStyles();
  const colors = useColors();
  const ink = moodInk(info, colors.scheme);
  const [said, setSaid] = useState(false);
  return (
    <CardFrame height={height} contentTop={contentTop} contentBottom={contentBottom} tint={info.rgb}>
      <Text style={[styles.eyebrow, { color: ink }]}>A prayer for you</Text>
      <Text style={styles.prayer}>{info.prayer}</Text>
      <View style={styles.prayerActions}>
        <Pressable
          disabled={said}
          accessibilityRole="button"
          onPress={() => {
            setSaid(true);
            useApp.getState().sayAmen();
            haptic.success();
          }}
          style={[styles.amen, { borderColor: ink }, said && { backgroundColor: ink }]}>
          <Text style={[styles.amenText, { color: said ? colors.page : ink }]}>{said ? 'Amen ✓' : 'Amen'}</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={styles.back} accessibilityRole="button">
          <Text style={styles.backText}>Back to the feed</Text>
        </Pressable>
      </View>
      {said && (
        <Animated.Text entering={FadeIn.duration(400)} style={[styles.after, { color: ink }]}>
          He heard you. Come back any time you feel this way.
        </Animated.Text>
      )}
    </CardFrame>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  header: { position: 'absolute', top: 0, left: 0, right: 0 },
  headerRow: { height: HEADER_HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: layout.gutter, paddingRight: 12 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  badgeText: { fontFamily: fonts.uiSemi, fontSize: 14 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { fontFamily: fonts.ui, fontSize: 13, color: colors.faint, fontVariant: ['tabular-nums'] },
  bars: { flexDirection: 'row', gap: 4, paddingHorizontal: 28, marginTop: 4 },
  bar: { flex: 1, height: 2, borderRadius: 1 },
  eyebrow: { ...eyebrow },
  headline: { fontFamily: fonts.read, fontSize: 34, lineHeight: 44, color: colors.text, marginTop: 14 },
  welcome: { fontFamily: fonts.read, fontSize: 19, lineHeight: 29, color: colors.read, marginTop: 16 },
  swipe: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 36 },
  swipeText: { fontFamily: fonts.uiMedium, fontSize: 14 },
  lift: { marginTop: 28, borderLeftWidth: 2, paddingLeft: 14 },
  liftText: { fontFamily: fonts.readItalic, fontSize: 18, lineHeight: 27 },
  prayer: { fontFamily: fonts.readItalic, fontSize: 22, lineHeight: 33, color: colors.text, marginTop: 16 },
  prayerActions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 30, flexWrap: 'wrap' },
  amen: { height: 40, paddingHorizontal: 22, borderRadius: 20, borderWidth: 1, justifyContent: 'center' },
  amenText: { fontFamily: fonts.uiMedium, fontSize: 15 },
  back: { height: 40, paddingHorizontal: 18, borderRadius: 20, justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  backText: { fontFamily: fonts.uiMedium, fontSize: 15, color: colors.read },
  after: { fontFamily: fonts.read, fontSize: 16, lineHeight: 24, marginTop: 18 },
}));
