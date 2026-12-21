import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { CloseButton, PrimaryButton } from '@/components/ui';
import { friendlyError, useAuth } from '@/lib/auth';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

export default function SignInScreen() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { signInWithEmail, signUpWithEmail, signInWithApple, signInWithGoogle, sendPasswordReset } = useAuth();
  const [showEmail, setShowEmail] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [mode, setMode] = useState<'signIn' | 'signUp' | 'forgot'>('signIn');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') AppleAuthentication.isAvailableAsync().then(setAppleAvailable);
  }, []);

  const done = () => (router.canGoBack() ? router.back() : router.replace('/you'));

  const switchTo = (m: typeof mode) => {
    setMode(m);
    setError('');
    setInfo('');
  };

  const submit = async () => {
    setError('');
    setInfo('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter your email address.');
    if (mode !== 'forgot' && password.length < 6) return setError('Use a password of at least 6 characters.');
    setBusy(true);
    try {
      if (mode === 'forgot') {
        await sendPasswordReset(email.trim());
        setInfo('If there’s an account for this email, a link to reset your password is on its way. Open it on this phone.');
      } else if (mode === 'signIn') {
        await signInWithEmail(email.trim(), password);
        done();
      } else {
        const { needsConfirmation } = await signUpWithEmail(email.trim(), password);
        if (needsConfirmation) {
          switchTo('signIn');
          setInfo('We sent a link to confirm your account. Open it on this phone and you’ll be signed in.');
        } else done();
      }
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError('');
    setGoogleBusy(true);
    try {
      if (await signInWithGoogle()) done();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setGoogleBusy(false);
    }
  };

  const apple = async () => {
    try {
      await signInWithApple();
      done();
    } catch (e) {
      if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return;
      setError(friendlyError(e));
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <CloseButton style={{ alignSelf: 'flex-end', marginTop: Platform.OS === 'ios' ? 12 : insets.top + 8, marginRight: 12 }} />
      <View style={styles.container}>
        <Text style={styles.title}>
          {mode === 'signIn' ? 'Save your journey' : mode === 'signUp' ? 'Create your account' : 'Reset your password'}
        </Text>
        <Text style={styles.subtitle}>
          {mode === 'forgot'
            ? 'Enter your email and we’ll send you a link to choose a new password.'
            : 'Keep your saved verses, highlights, prayers and streak on every device.'}
        </Text>

        {mode !== 'forgot' && (
          <>
            <Pressable
              onPress={google}
              disabled={googleBusy}
              style={({ pressed }) => [styles.google, pressed && { opacity: 0.85 }]}
              accessibilityRole="button">
              {googleBusy ? (
                <ActivityIndicator color="#1F1F1F" />
              ) : (
                <>
                  <GoogleLogo />
                  <Text style={styles.googleText}>Continue with Google</Text>
                </>
              )}
            </Pressable>
            {appleAvailable && (
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                buttonStyle={
                  colors.scheme === 'dark'
                    ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                    : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
                }
                cornerRadius={layout.radius.md}
                style={styles.apple}
                onPress={apple}
              />
            )}
            {!showEmail && (
              <Pressable onPress={() => setShowEmail(true)} style={{ padding: 12 }}>
                <Text style={styles.forgot}>Use email instead</Text>
              </Pressable>
            )}
            {showEmail && <Text style={styles.or}>or use email</Text>}
          </>
        )}

        {(showEmail || mode === 'forgot') && (
          <>
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={colors.faint}
              selectionColor={colors.gold}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              value={email}
              onChangeText={setEmail}
            />
            {mode !== 'forgot' && (
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={colors.faint}
                selectionColor={colors.gold}
                secureTextEntry
                textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={submit}
              />
            )}

            {!!error && (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            )}
            {!!info && <Text style={styles.info}>{info}</Text>}

            {busy ? (
              <View style={styles.busy}>
                <ActivityIndicator color={colors.gold} />
              </View>
            ) : (
              <PrimaryButton
                label={mode === 'signIn' ? 'Sign in' : mode === 'signUp' ? 'Create account' : 'Send reset link'}
                onPress={submit}
                style={{ marginTop: 4 }}
              />
            )}

            {mode === 'signIn' && (
              <Pressable onPress={() => switchTo('forgot')} style={{ paddingTop: 8 }}>
                <Text style={styles.forgot}>Forgot password?</Text>
              </Pressable>
            )}
            <Pressable onPress={() => switchTo(mode === 'signIn' ? 'signUp' : 'signIn')} style={{ padding: 12 }}>
              <Text style={styles.switch}>
                {mode === 'signIn'
                  ? 'New here? Create an account'
                  : mode === 'signUp'
                    ? 'Already have an account? Sign in'
                    : 'Back to sign in'}
              </Text>
            </Pressable>
          </>
        )}
        {!showEmail && mode !== 'forgot' && !!error && <Text style={styles.error}>{error}</Text>}
      </View>
    </KeyboardAvoidingView>
  );
}

function GoogleLogo() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  container: { paddingHorizontal: layout.gutter, paddingTop: 12, gap: 12 },
  title: { fontFamily: fonts.read, fontSize: 30, color: colors.text },
  subtitle: { fontFamily: fonts.ui, fontSize: 15, lineHeight: 21, color: colors.quiet, marginBottom: 12 },
  apple: { width: '100%', height: 50 },
  google: {
    height: 50,
    borderRadius: layout.radius.md,
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#DADCE0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleText: { fontFamily: fonts.uiMedium, fontSize: 16, color: '#1F1F1F' },
  or: { fontFamily: fonts.ui, textAlign: 'center', fontSize: 13, color: colors.faint, marginVertical: 4 },
  input: {
    height: 50,
    borderRadius: layout.radius.md,
    paddingHorizontal: 14,
    fontFamily: fonts.ui,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.raised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  busy: { height: 50, alignItems: 'center', justifyContent: 'center' },
  error: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 20, color: colors.wrong },
  info: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 20, color: colors.gold },
  forgot: { fontFamily: fonts.ui, color: colors.quiet, textAlign: 'center', fontSize: 14 },
  switch: { fontFamily: fonts.uiMedium, color: colors.gold, textAlign: 'center', fontSize: 14.5 },
}));
