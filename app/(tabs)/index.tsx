import { useEffect, useRef, useState } from 'react';
import { AppState, FlatList, Platform, View, type ListViewToken } from 'react-native';

import { FeedCard } from '@/components/feed-card';
import { FeedHeader } from '@/components/feed-header';
import type { Topic } from '@/data/content';
import type { FeedItem } from '@/feed/engine';
import { createSession, goalItem } from '@/feed/session';
import { useReels, type Reel } from '@/lib/reels';
import { useApp } from '@/lib/store';
import { makeStyles, PaletteOverride, useFeedColors } from '@/theme/theme';

const BATCH = 10;

/** The feed, in its own colours: a card style's world is dark in both themes, and so is the feed set in it. */
export default function FeedScreen() {
  return (
    <PaletteOverride.Provider value={useFeedColors()}>
      <FeedPage />
    </PaletteOverride.Provider>
  );
}

function FeedPage() {
  const styles = useStyles();
  const reels = useReels();
  // Cards fill the screen, measured rather than assumed; the tab bar floats over the bottom.
  const [height, setHeight] = useState(0);
  return (
    <View style={styles.screen} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 && reels && <Feed height={height} reels={reels} />}
    </View>
  );
}

function Feed({ height, reels }: { height: number; reels: Reel[] }) {
  const hintSeen = useApp((s) => s.hintSeen);
  const [session, setSession] = useState(() => createSession(null, reels));
  const [items, setItems] = useState(() => session.start(BATCH));
  const [active, setActive] = useState(0);
  // "For you" opens with the day card; the swipe hint belongs on the first real card after it.
  const firstCard = items[0]?.kind === 'day' ? 1 : 0;

  const listRef = useRef<FlatList<FeedItem>>(null);
  const seen = useRef(new Set<string>());
  const activeSince = useRef(0);
  const onActiveChange = useRef<(index: number) => void>(() => {});
  const restart = useRef<() => void>(() => {});

  useEffect(() => {
    activeSince.current = Date.now();
    useApp.getState().touchDay();
  }, []);

  // Coming back to the app on a new day starts a fresh feed, with a new check-in.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const before = useApp.getState().day;
      useApp.getState().touchDay();
      if (useApp.getState().day !== before) restart.current();
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    onActiveChange.current = (index) => {
      const prev = items[active];
      const next = items[index];
      if (!next) return;
      const app = useApp.getState();
      const frame = next.kind === 'day' || next.kind === 'goal';
      if (!frame && !seen.current.has(next.key)) {
        seen.current.add(next.key);
        app.recordView();
        // The moment today's goal is met, one card marks it, then the feed carries on.
        const s = useApp.getState();
        if (s.viewedToday >= s.dailyGoal && s.goalShown !== s.day) {
          s.set({ goalShown: s.day });
          setItems((list) => [...list.slice(0, index + 1), goalItem(), ...list.slice(index + 1)]);
        }
      }
      if (index === active) return;
      // Lingering on a card leans the feed towards its topics; skipping past quickly leans away.
      const dwell = Date.now() - activeSince.current;
      if (prev && prev.kind !== 'day' && prev.kind !== 'goal') {
        if (dwell > 4000) app.nudge(prev.topics, 1);
        else if (dwell < 1200) app.nudge(prev.topics, -0.5);
      }
      if (index > firstCard && !app.hintSeen) app.set({ hintSeen: true });
      activeSince.current = Date.now();
      setActive(index);
    };
  });

  const [onViewable] = useState(() => ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const first = viewableItems.find((v) => v.isViewable && v.index != null);
    if (first?.index != null) onActiveChange.current(first.index);
  });
  const [viewability] = useState({ itemVisiblePercentThreshold: 60 });

  // After the check-in, the cards still to come are swapped for ones that meet the reader's mood.
  // The day card stays put so the reply can be read; the feed moves on by itself a moment later.
  const onMood = () => {
    const at = active;
    setItems((list) => [...list.slice(0, at + 1), ...session.replace(list.slice(at + 1), BATCH)]);
    setTimeout(() => listRef.current?.scrollToIndex({ index: at + 1, animated: true }), 1600);
  };

  const changeTopic = (t: Topic | null) => {
    const next = createSession(t, reels);
    setSession(next);
    setItems(next.start(BATCH));
    setActive(0);
    activeSince.current = Date.now();
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  useEffect(() => {
    restart.current = () => changeTopic(session.topic);
  });

  return (
    <>
      <FlatList
        ref={listRef}
        data={items}
        keyExtractor={(i) => i.key}
        renderItem={({ item, index }) => (
          <FeedCard
            item={item}
            height={height}
            active={index === active}
            showHint={index === firstCard && !hintSeen}
            onMood={onMood}
          />
        )}
        {...(Platform.OS === 'web'
          ? { pagingEnabled: true }
          : { snapToInterval: height, snapToAlignment: 'start' as const, disableIntervalMomentum: true })}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={viewability}
        onEndReached={() => setItems((list) => [...list, ...session.take(BATCH)])}
        onEndReachedThreshold={3}
        windowSize={5}
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        removeClippedSubviews={Platform.OS === 'android'}
      />
      <FeedHeader topic={session.topic} onTopic={changeTopic} />
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
}));
