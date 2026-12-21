import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput } from 'react-native';

import { PrimaryButton } from '@/components/ui';
import { friendlyError, useAuth } from '@/lib/auth';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

type Stage = 'checking' | 'choose' | 'saving' | 'done' | 'failed';

/** Where the "reset your password" link lands: signs in with the link's code, then asks for a new password. */
export default function ResetPassword() {
  const colors = useColors();
  const styles = useStyles();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { exchangeCode, setNewPassword } = useAuth();
  const [stage, setStage] = useState<Stage>(code ? 'checking' : 'failed');
  const [error, setError] = useState(code ? '' : 'This link is missing its code.');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');

  useEffect(() => {
    if (!code) return;
    exchangeCode(code)
      .then(() => setStage('choose'))
      .catch((e) => {
        setError(friendlyError(e));
        setStage('failed');
      });
  }, [code, exchangeCode]);

  const save = async () => {
    setError('');
    if (password.length < 6) return setError('Use a password of at least 6 characters.');
    if (password !== again) return setError('The two passwords don’t match.');
    setStage('saving');
    try {
      await setNewPassword(password);
      setStage('done');
    } catch (e) {
      setError(friendlyError(e));
      setStage('choose');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {stage === 'checking' && <ActivityIndicator color={colors.gold} />}

      {stage === 'failed' && (
        <>
          <Text style={styles.title}>That link didn’t work</Text>
          <Text style={styles.body}>{error} Reset links work once and expire after an hour. Ask for a new one from the sign-in screen.</Text>
          <PrimaryButton label="Go to sign in" onPress={() => router.replace('/sign-in')} />
        </>
      )}

      {(stage === 'choose' || stage === 'saving') && (
        <>
          <Text style={styles.title}>Choose a new password</Text>
          <TextInput style={styles.input} placeholder="New password" placeholderTextColor={colors.faint} selectionColor={colors.gold}
            secureTextEntry textContentType="newPassword" value={password} onChangeText={setPassword} />
          <TextInput style={styles.input} placeholder="Type it again" placeholderTextColor={colors.faint} selectionColor={colors.gold}
            secureTextEntry textContentType="newPassword" value={again} onChangeText={setAgain} onSubmitEditing={save} />
          {!!error && <Text style={styles.error}>{error}</Text>}
          {stage === 'saving' ? <ActivityIndicator color={colors.gold} style={{ height: 50 }} /> : <PrimaryButton label="Save password" onPress={save} />}
        </>
      )}

      {stage === 'done' && (
        <>
          <Text style={styles.title}>Password changed</Text>
          <Text style={styles.body}>You’re signed in with your new password.</Text>
          <PrimaryButton label="Continue" onPress={() => router.replace('/')} />
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page, justifyContent: 'center', paddingHorizontal: layout.gutter, gap: 12 },
  title: { fontFamily: fonts.read, fontSize: 30, color: colors.text, marginBottom: 6 },
  body: { fontFamily: fonts.ui, fontSize: 15.5, lineHeight: 22, color: colors.quiet, marginBottom: 10 },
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
  error: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 20, color: colors.wrong },
}));
