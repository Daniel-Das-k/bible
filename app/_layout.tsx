import { InterTight_400Regular, InterTight_500Medium, InterTight_600SemiBold } from '@expo-google-fonts/inter-tight';
import { Literata_400Regular, Literata_400Regular_Italic, Literata_500Medium } from '@expo-google-fonts/literata';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Appearance, Platform, Pressable, Text, View } from 'react-native';
import 'react-native-reanimated';

import { AuthProvider } from '@/lib/auth';
import { startPurchases } from '@/lib/plus';
import { updateDailyVerseWidget } from '@/lib/widget';
import { useReminders } from '@/lib/reminders';
import { useApp } from '@/lib/store';
import { ThemedStatusBar, useColors } from '@/theme/theme';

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

  if (!ready) return null;

  return (
    <AuthProvider>
      <ThemeProvider value={theme}>
        <ThemedStatusBar />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="plus" options={{ presentation: 'modal' }} />
          <Stack.Screen name="sign-in" options={{ presentation: 'modal' }} />
          <Stack.Screen name="card/[key]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          <Stack.Screen name="feel/[mood]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          <Stack.Screen name="library" />
          <Stack.Screen name="book/[book]" />
          <Stack.Screen name="read/[book]/[chapter]" />
          <Stack.Screen name="auth-callback" options={{ animation: 'fade' }} />
          <Stack.Screen name="reset-password" options={{ animation: 'fade' }} />
          <Stack.Screen name="together/index" options={{ presentation: 'modal' }} />
          <Stack.Screen name="together/[code]" options={{ gestureEnabled: false }} />
        </Stack>
      </ThemeProvider>
    </AuthProvider>
  );
}
