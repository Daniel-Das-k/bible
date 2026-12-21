import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEvent } from 'expo';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type ListViewToken,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { CardFooter } from '@/components/action-row';
import { openChapter } from '@/components/feed-card';
import { Icon } from '@/components/icon';
import { PrimaryButton } from '@/components/ui';
import { contentKey } from '@/data/content';
import { formatRef } from '@/lib/bible';
import { haptic } from '@/lib/feedback';
import { FREE_EPISODES_PER_SEASON as EPISODE_FREE } from '@/data/reels';
import { episodeLabel, REELS, useReels, type Reel } from '@/lib/reels';
import { useApp } from '@/lib/store';
import { HEADER_HEIGHT, useChrome } from '@/theme/layout';
import { palettes, fonts, layout } from '@/theme/tokens';

// Video is always shown on the night palette, whatever the app's appearance.
const night = palettes.dark;
const DOUBLE_TAP_MS = 260;
/** The episodes are 9:16; the thread colour comes from the series' own end card. */
const VIDEO_ASPECT = 9 / 16;
const THREAD_RED = '#D9442F';

export default function StoriesScreen() {
  const reels = useReels();
  const { start } = useLocalSearchParams<{ start?: string }>();
  const lastReelIndex = useApp((s) => s.lastReelIndex);
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(lastReelIndex);
  const [focused, setFocused] = useState(true);
  const listRef = useRef<FlatList<Reel>>(null);
  const chrome = useChrome();

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  // Jump to a story opened from the feed (/stories?start=3). Index adjusted during render; the effect only scrolls.
  const [handledStart, setHandledStart] = useState<string>();
  if (start != null && start !== handledStart && reels && height) {
    setHandledStart(start);
    setIndex(Math.max(0, Math.min(reels.length - 1, Number(start))));
  }
  useEffect(() => {
    if (handledStart == null || !height) return;
    listRef.current?.scrollToOffset({ offset: index * height, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handledStart, height]);

  useEffect(() => {
    useApp.getState().set({ lastReelIndex: index });
  }, [index]);

  const [onViewable] = useState(() => ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const first = viewableItems.find((v) => v.isViewable && v.index != null);
    if (first?.index != null) setIndex(first.index);
  });
  const [viewability] = useState({ itemVisiblePercentThreshold: 60 });

  const safeIndex = reels ? Math.min(index, reels.length - 1) : 0;
  const count = reels?.length ?? 0;

  // When an episode ends, the next one starts (the series is meant to be watched in order).
  const advance = useCallback(
    (from: number) => {
      if (!height || from + 1 >= count) return;
      listRef.current?.scrollToOffset({ offset: (from + 1) * height, animated: true });
    },
    [height, count],
  );

  return (
    <View style={styles.screen} onLayout={(e: LayoutChangeEvent) => setHeight(Math.round(e.nativeEvent.layout.height))}>
      {focused && <StatusBar style="light" />}
      {!reels || !height ? (
        <ActivityIndicator color={night.gold} style={StyleSheet.absoluteFill} />
      ) : (
        <FlatList
          ref={listRef}
          data={reels}
          keyExtractor={(r) => r.id}
          renderItem={({ item, index: i }) => (
            <StoryPage reel={item} index={i} height={height} active={focused && i === safeIndex} load={Math.abs(i - safeIndex) <= 1} onEnd={advance} />
          )}
          extraData={`${safeIndex}:${focused}`}
          initialScrollIndex={safeIndex}
          getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
          {...(Platform.OS === 'web'
            ? { pagingEnabled: true }
            : { snapToInterval: height, snapToAlignment: 'start' as const, disableIntervalMomentum: true })}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={viewability}
          windowSize={3}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
        />
      )}
      <View style={[styles.header, { paddingTop: chrome.insets.top }]} pointerEvents="none">
        <View style={styles.headerRow}>
          <Text style={styles.word}>Stories</Text>
          {reels && (
            <Text style={styles.count}>
              {safeIndex + 1} of {reels.length}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

type PageProps = { reel: Reel; index: number; height: number; active: boolean; load: boolean; onEnd: (index: number) => void };

const StoryPage = memo(function StoryPage({ reel, index, height, active, load, onEnd }: PageProps) {
  const chrome = useChrome();
  const { width } = useWindowDimensions();
  const key = contentKey('story', reel.id);
  const liked = useApp((s) => !!s.liked[key]);
  const saved = useApp((s) => !!s.saved[key]);
  const plus = useApp((s) => s.plus);
  const locked = !plus && !reel.free;
  const [userPaused, setUserPaused] = useState(false);
  const [wasActive, setWasActive] = useState(active);
  const lastTap = useRef(0);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [burstAt, setBurstAt] = useState({ x: 0, y: 0 });
  const burst = useSharedValue(0);
  const burstOpacity = useSharedValue(0);

  // Clear a manual pause when the story scrolls away (state adjusted during render).
  if (active !== wasActive) {
    setWasActive(active);
    if (!active) setUserPaused(false);
  }

  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    [],
  );

  const onPress = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      if (pending.current) clearTimeout(pending.current);
      setBurstAt({ x: pageX, y: pageY });
      burst.set(0.4);
      burst.set(withSequence(withSpring(1.1, { damping: 10, stiffness: 260 }), withSpring(1, { damping: 14 })));
      burstOpacity.set(0.95);
      burstOpacity.set(withDelay(360, withTiming(0, { duration: 320 })));
      useApp.getState().like(key, reel.topics);
      haptic.medium();
      return;
    }
    lastTap.current = now;
    pending.current = setTimeout(() => setUserPaused((p) => !p), DOUBLE_TAP_MS);
  };
  const burstStyle = useAnimatedStyle(() => ({ opacity: burstOpacity.value, transform: [{ scale: burst.value }] }));

  // The whole 9:16 frame is shown, anchored to the top, so the captions baked into the video
  // are never cropped on tall phones and the app's own text sits in the band beneath it.
  const videoHeight = Math.min(height, Math.round(width / VIDEO_ASPECT));
  const frame = { width, height: videoHeight };
  const from = formatRef(reel.ref);
  const to = reel.echo ? formatRef(reel.echo) : null;
  const shareMessage = `${reel.title} (Scarlet Thread ${episodeLabel(reel)}): ${reel.story} ${from}${to ? ` → ${to}` : ''}`;

  return (
    <View style={[styles.page, { height, backgroundColor: reel.color }]}>
      {reel.poster != null && (
        <>
          <Image source={reel.poster} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={40} />
          <View style={styles.backdropTint} />
          <Image source={reel.poster} style={[styles.frame, frame]} contentFit="contain" />
        </>
      )}
      {load && !locked && (
        <StoryVideo
          url={reel.videoUrl}
          frame={frame}
          playing={active && !userPaused}
          active={active}
          bottom={chrome.contentBottom - 34}
          top={chrome.insets.top + HEADER_HEIGHT + 8}
          onWatched={() => useApp.getState().markWatched(reel.id)}
          onEnd={() => {
            useApp.getState().markWatched(reel.id);
            if (active) onEnd(index);
          }}
        />
      )}

      <Pressable style={StyleSheet.absoluteFill} onPress={onPress} accessibilityLabel="Play or pause. Double tap to like." />

      {/* Deep enough that the header still reads over a bright sky in the poster or the video's first frame. */}
      <LinearGradient
        pointerEvents="none"
        colors={[`rgba(${night.pageRgb},0.9)`, `rgba(${night.pageRgb},0.55)`, `rgba(${night.pageRgb},0)`]}
        locations={[0, 0.45, 1]}
        style={[styles.topShade, { height: chrome.insets.top + HEADER_HEIGHT + 70 }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[`rgba(${night.pageRgb},0)`, `rgba(${night.pageRgb},0.75)`, `rgba(${night.pageRgb},0.96)`]}
        locations={[0, 0.45, 1]}
        style={[styles.bottomShade, { height: chrome.contentBottom + 260 }]}
      />

      {locked && (
        <View style={styles.center} pointerEvents="box-none">
          <View style={styles.lockCard}>
            <View style={styles.lockDisc}>
              <Icon name="film" size={22} color={night.onGold} strokeWidth={2} />
            </View>
            <Text style={styles.lockTitle}>Episode {reel.episode} is part of Plus</Text>
            <Text style={styles.lockNote}>The first {EPISODE_FREE} of every season are free. Plus opens all {REELS.length}.</Text>
            <PrimaryButton label={`Unlock all ${REELS.length} episodes`} onPress={() => router.push('/plus')} style={{ alignSelf: 'stretch', marginTop: 16 }} />
          </View>
        </View>
      )}

      {active && userPaused && !locked && (
        <View pointerEvents="none" style={styles.center}>
          <View style={styles.playDisc}>
            <Icon name="play" size={30} color={night.onGold} filled strokeWidth={0} />
          </View>
        </View>
      )}

      <View pointerEvents="box-none" style={[styles.caption, { bottom: chrome.contentBottom - 6, maxWidth: width - layout.gutter * 2 }]}>
        <Text style={styles.eyebrow}>{episodeLabel(reel)}</Text>
        <Text style={styles.title}>{reel.title}</Text>
        <Text style={styles.story} numberOfLines={3}>
          {reel.story}
        </Text>
        <View style={styles.thread}>
          <Pressable onPress={() => openChapter(reel.ref.book, reel.ref.chapter, reel.ref.verseStart)} hitSlop={8} accessibilityRole="link" accessibilityLabel={`Read ${from}`}>
            <Text style={styles.threadRef}>{from}</Text>
          </Pressable>
          {to && reel.echo && (
            <>
              <View style={styles.threadLine} />
              <Pressable onPress={() => openChapter(reel.echo!.book, reel.echo!.chapter, reel.echo!.verseStart)} hitSlop={8} accessibilityRole="link" accessibilityLabel={`Read ${to}`}>
                <Text style={styles.threadRef}>{to}</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>

      <CardFooter
        label={`Episode ${episodeLabel(reel)}`}
        bottom={chrome.footerBottom}
        onDark
        actions={{
          liked,
          saved,
          onLike: () => (useApp.getState().toggleLike(key, reel.topics) ? haptic.medium() : haptic.tap()),
          onSave: () => (useApp.getState().toggleSave(key, reel.topics) ? haptic.medium() : haptic.tap()),
          onShare: () => Share.share({ message: shareMessage }),
        }}
      />

      <Animated.View pointerEvents="none" style={[styles.burst, { left: burstAt.x - 48, top: burstAt.y - 48 }, burstStyle]}>
        <Icon name="heart" size={96} color={night.gold} filled strokeWidth={0} />
      </Animated.View>
    </View>
  );
});

type VideoProps = {
  url: string;
  frame: { width: number; height: number };
  playing: boolean;
  active: boolean;
  /** Where the progress line sits. */
  bottom: number;
  /** Where a "couldn't load" notice sits: just under the header, clear of the caption. */
  top: number;
  onEnd: () => void;
  onWatched: () => void;
};

function StoryVideo({ url, frame, playing, active, bottom, top, onEnd, onWatched }: VideoProps) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.25;
  });
  const { currentTime } = useEvent(player, 'timeUpdate', {
    currentTime: 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });

  // Only ask for playback once the source can actually play. Calling play() while the source is still
  // loading (or has failed) leaves a rejected promise behind on web: AbortError when pause() follows,
  // NotSupportedError when the URL isn't playable media.
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const failed = status === 'error';
  useEffect(() => {
    if (playing && status === 'readyToPlay') player.play();
    else if (!playing) player.pause();
  }, [playing, status, player]);

  const endRef = useRef(onEnd);
  useEffect(() => {
    endRef.current = onEnd;
  });
  useEffect(() => {
    const sub = player.addListener('playToEnd', () => endRef.current());
    return () => sub.remove();
  }, [player]);

  // Start from the beginning whenever the story scrolls off screen.
  useEffect(() => {
    // Assigning currentTime is expo-video's documented seek API.
    // eslint-disable-next-line react-hooks/immutability
    if (!active) player.currentTime = 0;
  }, [active, player]);

  const progress = player.duration > 0 ? Math.min(1, currentTime / player.duration) : 0;

  // Most of the way through counts as watched, so the feed moves on to the next episode.
  const watchedRef = useRef(onWatched);
  useEffect(() => {
    watchedRef.current = onWatched;
  });
  useEffect(() => {
    if (progress >= 0.6) watchedRef.current();
  }, [progress]);

  return (
    <>
      {!failed && <VideoView player={player} style={[styles.frame, frame]} contentFit="contain" nativeControls={false} />}
      <View style={[styles.track, { bottom }]} pointerEvents="none">
        <View style={[styles.trackFill, { width: `${progress * 100}%` }]} />
      </View>
      {failed && (
        <View style={[styles.unavailable, { top }]} pointerEvents="none">
          <Text style={styles.unavailableText}>This episode couldn’t load. Check your connection and try again.</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: night.page },
  header: { position: 'absolute', top: 0, left: 0, right: 0 },
  headerRow: { height: HEADER_HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: layout.gutter },
  // The same serif title every tab uses; here it sits over the video, so it stays white.
  word: { fontFamily: fonts.read, fontSize: 18, color: night.text },
  count: { fontFamily: fonts.ui, fontSize: 13, color: night.read, fontVariant: ['tabular-nums'] },
  page: { width: '100%', overflow: 'hidden' },
  backdropTint: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: `rgba(${night.pageRgb},0.45)` },
  frame: { position: 'absolute', top: 0, left: 0 },
  topShade: { position: 'absolute', left: 0, right: 0, top: 0 },
  bottomShade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  lockCard: { marginHorizontal: layout.gutter + 8, padding: 22, borderRadius: layout.radius.lg, backgroundColor: `rgba(${night.pageRgb},0.86)`, alignItems: 'center' },
  lockDisc: { width: 52, height: 52, borderRadius: 26, backgroundColor: night.gold, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  lockTitle: { fontFamily: fonts.read, fontSize: 22, lineHeight: 28, color: night.text, textAlign: 'center' },
  lockNote: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 20, color: night.read, textAlign: 'center', marginTop: 6 },
  playDisc: { width: 72, height: 72, borderRadius: 36, backgroundColor: night.gold, alignItems: 'center', justifyContent: 'center', paddingLeft: 4, opacity: 0.92 },
  caption: { position: 'absolute', left: layout.gutter + 4 },
  eyebrow: { fontFamily: fonts.uiMedium, fontSize: 11.5, letterSpacing: 1.2, textTransform: 'uppercase', color: night.gold, marginBottom: 8 },
  title: { fontFamily: fonts.read, fontSize: 30, lineHeight: 38, color: night.text },
  story: { fontFamily: fonts.read, fontSize: 16.5, lineHeight: 24, color: night.read, marginTop: 6 },
  thread: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  threadRef: { fontFamily: fonts.uiMedium, fontSize: 13, color: night.gold },
  threadLine: { width: 34, height: 2, borderRadius: 1, backgroundColor: THREAD_RED, marginHorizontal: 10 },
  track: { position: 'absolute', left: 28, right: 28, height: 2, borderRadius: 1, backgroundColor: night.line },
  trackFill: { height: 2, borderRadius: 1, backgroundColor: night.gold },
  unavailable: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '84%',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: `rgba(${night.pageRgb},0.8)`,
  },
  unavailableText: { fontFamily: fonts.ui, fontSize: 13, lineHeight: 18, color: night.read, textAlign: 'center' },
  burst: { position: 'absolute', width: 96, height: 96 },
});
