import { InterTight_400Regular, InterTight_500Medium, InterTight_600SemiBold } from '@expo-google-fonts/inter-tight';
import { Literata_400Regular, Literata_400Regular_Italic, Literata_500Medium } from '@expo-google-fonts/literata';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider, usePathname, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Appearance, Platform, Pressable, Text, View } from 'react-native';
import 'react-native-reanimated';

import { LaunchSplash } from '@/components/launch-splash';
import { StreakCelebration } from '@/components/streak-celebration';
import { AuthProvider } from '@/lib/auth';
import { startPurchases } from '@/lib/plus';
import { updateDailyVerseWidget } from '@/lib/widget';
import { useReminders } from '@/lib/reminders';
import { useApp } from '@/lib/store';
import { PaletteOverride, ThemedStatusBar, useColors, useFeedColors, useThemeColors } from '@/theme/theme';
import { palettes } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Shown instead of a blank screen if anything below crashes. System fonts on purpose: fonts may not have loaded. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const colors = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.page, justifyContent: 'center', paddingHorizontal: 28 }}>
      <Text style={{ fontSize: 22, color: colors.text, fontWeight: '500' }}>Something went wrong.</Text>
      <Pressable
        onPress={retry}
        style={{ marginTop: 24, height: 50, borderRadius: 14, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 16, color: colors.page, fontWeight: '500' }}>Try again</Text>
      </Pressable>
    </View>
  );
}

function useHydrated() {
  const [hydrated, setHydrated] = useState(() => useApp.persist.hasHydrated());
  useEffect(() => useApp.persist.onFinishHydration(() => setHydrated(true)), []);
  return hydrated;
}

export default function RootLayout() {
  const colors = useColors();
  const [fontsLoaded, fontError] = useFonts({
    Literata_400Regular,
    Literata_400Regular_Italic,
    Literata_500Medium,
    InterTight_400Regular,
    InterTight_500Medium,
    InterTight_600SemiBold,
  });
  const hydrated = useHydrated();
  const ready = (fontsLoaded || !!fontError) && hydrated;
  useReminders(ready, (url) => router.push(url as never));
  const appearance = useApp((s) => s.appearance);
  // The animated launch plays once, as the native splash hands over.
  const [launching, setLaunching] = useState(true);
  const base = colors.scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: colors.page, card: colors.page, primary: colors.text } };

  // Native pieces (alerts, the keyboard) follow the app's choice rather than the phone's.
  useEffect(() => {
    if (Platform.OS !== 'web') Appearance.setColorScheme(appearance === 'system' ? 'unspecified' : appearance);
  }, [appearance]);

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    startPurchases();
    updateDailyVerseWidget();
  }, [ready]);

  // Two kinds of screen don't take the palette in use. The feed, and a single card opened on its own, have colours of
  // their own in a card style's world (useFeedColors). The welcome is always in the app's own theme: it comes before a
  // style is chosen. What is drawn over them (the status bar, the streak celebration) goes with them.
  const pathname = usePathname();
  const feed = useFeedColors();
  const plain = useThemeColors();
  const cards = pathname === '/' || pathname.startsWith('/card/');
  const intro = pathname.startsWith('/welcome');
  // The launch is on parchment in both themes.
  const statusInk = launching ? palettes.light : intro ? 'base' : cards ? feed : null;

  if (!ready) return null;

  return (
    <AuthProvider>
      <ThemeProvider value={theme}>
        <PaletteOverride.Provider value={statusInk}>
          <ThemedStatusBar />
        </PaletteOverride.Provider>
        <PaletteOverride.Provider value={intro ? 'base' : null}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false, contentStyle: { backgroundColor: plain.page } }} />
            <Stack.Screen name="plus" options={{ presentation: 'modal' }} />
            <Stack.Screen name="styles" options={{ presentation: 'modal' }} />
            <Stack.Screen name="sign-in" options={{ presentation: 'modal' }} />
            <Stack.Screen
              name="card/[key]"
              options={{ presentation: 'fullScreenModal', animation: 'fade', contentStyle: { backgroundColor: (feed ?? colors).page } }}
            />
            <Stack.Screen name="feel/[mood]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
            <Stack.Screen name="library" />
            <Stack.Screen name="book/[book]" />
            <Stack.Screen name="read/[book]/[chapter]" />
            <Stack.Screen name="auth-callback" options={{ animation: 'fade' }} />
            <Stack.Screen name="reset-password" options={{ animation: 'fade' }} />
            <Stack.Screen name="together/index" options={{ presentation: 'modal' }} />
            <Stack.Screen name="together/[code]" options={{ gestureEnabled: false }} />
          </Stack>
        </PaletteOverride.Provider>
        {/* It comes up over the feed or a card, so it is in their colours. */}
        <PaletteOverride.Provider value={cards ? feed : null}>
          <StreakCelebration />
        </PaletteOverride.Provider>
        {launching && <LaunchSplash onDone={() => setLaunching(false)} />}
      </ThemeProvider>
    </AuthProvider>
  );
}
