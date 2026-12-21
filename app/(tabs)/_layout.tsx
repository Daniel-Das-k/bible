import { Redirect } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBar, TabButton } from '@/components/tab-bar';
import { useApp } from '@/lib/store';
import { TabBarSpace, tabBarSpace } from '@/theme/layout';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const onboarded = useApp((s) => s.onboarded);
  // Three questions on first open, then never again.
  if (!onboarded) return <Redirect href="/welcome" />;
  // The bar floats over the screens, so each one runs on behind it and keeps this much room at its foot.
  return (
    <TabBarSpace.Provider value={tabBarSpace(insets.bottom)}>
      <Tabs>
        <TabSlot style={{ flex: 1 }} />
        <TabList asChild>
          <BottomBar>
            <TabTrigger name="feed" href="/" asChild>
              <TabButton icon="feed" label="Feed" />
            </TabTrigger>
            <TabTrigger name="stories" href="/stories" asChild>
              <TabButton icon="film" label="Stories" />
            </TabTrigger>
            <TabTrigger name="bible" href="/bible" asChild>
              <TabButton icon="book" label="Bible" />
            </TabTrigger>
            <TabTrigger name="you" href="/you" asChild>
              <TabButton icon="user" label="You" />
            </TabTrigger>
          </BottomBar>
        </TabList>
      </Tabs>
    </TabBarSpace.Provider>
  );
}
