import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/ui';
import { friendlyError, useAuth } from '@/lib/auth';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

// On the web, Google sign-in runs in a popup that lands here: hand the result back to the
// main window (which finishes signing in) and close the popup.
const popup = Platform.OS === 'web' ? WebBrowser.maybeCompleteAuthSession() : null;

/** Where the "confirm your email" link lands: swaps the one-time code for a session. */
export default function AuthCallback() {
  if (popup?.type === 'success') return null;
  return <Callback />;
}

function Callback() {
  const colors = useColors();
  const styles = useStyles();
  const { code, error_description } = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const { exchangeCode } = useAuth();
  const [state, setState] = useState<{ done: boolean; error?: string }>({
    done: false,
    error: error_description || (!code ? 'This link is missing its code. Try signing in instead.' : undefined),
  });

  useEffect(() => {
    if (!code || error_description) return;
    exchangeCode(code)
      .then(() => setState({ done: true }))
      .catch((e) => setState({ done: false, error: friendlyError(e) }));
  }, [code, error_description, exchangeCode]);

  return (
    <View style={styles.screen}>
      {state.error ? (
        <>
          <Text style={styles.title}>That link didn’t work</Text>
          <Text style={styles.body}>{state.error} Links only work once and expire after a while.</Text>
          <PrimaryButton label="Go to sign in" onPress={() => router.replace('/sign-in')} />
        </>
      ) : state.done ? (
        <>
          <Text style={styles.title}>You’re all set</Text>
          <Text style={styles.body}>Your email is confirmed and you’re signed in. Your saves and streak will now follow you to every device.</Text>
          <PrimaryButton label="Start reading" onPress={() => router.replace('/')} />
        </>
      ) : (
        <ActivityIndicator color={colors.gold} />
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page, justifyContent: 'center', paddingHorizontal: layout.gutter, gap: 14 },
  title: { fontFamily: fonts.read, fontSize: 30, color: colors.text },
  body: { fontFamily: fonts.ui, fontSize: 15.5, lineHeight: 22, color: colors.quiet, marginBottom: 10 },
}));
