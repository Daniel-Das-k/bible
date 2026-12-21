import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { CloseButton, PrimaryButton, Surface } from '@/components/ui';
import { friendlyError, useAuth } from '@/lib/auth';
import { BOOKS } from '@/lib/bible';
import { useApp } from '@/lib/store';
import { createRoom } from '@/lib/together';
import { accountsOn } from '@/lib/supabase';
import { voiceSupported } from '@/lib/voice';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

/** Start a "Read together" room for a chapter, or join one with a code. */
export default function TogetherStart() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const lastRead = useApp((s) => s.lastRead);
  const params = useLocalSearchParams<{ book?: string; chapter?: string }>();
  const book = Number(params.book) || lastRead?.book || 43;
  const chapter = Number(params.chapter) || (params.book ? 1 : lastRead?.chapter) || 1;
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const user = session?.user;
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0] || 'Friend';

  const start = async () => {
    setBusy(true);
    setError('');
    try {
      const room = await createRoom(book, chapter, name);
      router.replace({ pathname: '/together/[code]', params: { code: room.code } });
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  const join = () => {
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(c)) return setError('Room codes are 6 letters and numbers.');
    router.replace({ pathname: '/together/[code]', params: { code: c } });
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <CloseButton style={{ alignSelf: 'flex-end', marginTop: Platform.OS === 'ios' ? 12 : insets.top + 8, marginRight: 12 }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.badge}>
          <Icon name="users" size={26} color={colors.gold} />
        </View>
        <Text style={styles.title}>Read together</Text>
        <Text style={styles.subtitle}>
          Open the Word with a friend, your family or your small group. Everyone sees the same verse as the leader moves through the
          chapter{voiceSupported ? ', and you can talk as you read.' : '.'}
        </Text>

        {!accountsOn ? (
          <Surface>
            <Text style={styles.cardTitle}>Coming soon on this build</Text>
            <Text style={styles.cardBody}>Read together needs accounts, which turn on once Supabase is connected.</Text>
          </Surface>
        ) : !user ? (
          <Surface accent>
            <Text style={styles.cardTitle}>Sign in to read together</Text>
            <Text style={styles.cardBody}>Rooms are private and invite-only, so everyone in one has an account.</Text>
            <PrimaryButton label="Sign in" onPress={() => router.push('/sign-in')} style={{ marginTop: 16 }} />
          </Surface>
        ) : (
          <>
            <Surface>
              <Text style={styles.label}>Start a room</Text>
              <Text style={styles.cardTitle}>
                {BOOKS[book - 1]?.name} {chapter}
              </Text>
              <Text style={styles.cardBody}>You’ll lead. Share the code and pass the lead to anyone in the room.</Text>
              {busy ? <ActivityIndicator color={colors.gold} style={{ height: 50, marginTop: 16 }} /> : <PrimaryButton label="Start reading together" onPress={start} style={{ marginTop: 16 }} />}
            </Surface>

            <Surface>
              <Text style={styles.label}>Join a room</Text>
              <View style={styles.joinRow}>
                <TextInput
                  value={code}
                  onChangeText={(t) => setCode(t.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6))}
                  placeholder="ABC234"
                  placeholderTextColor={colors.faint}
                  selectionColor={colors.gold}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={6}
                  onSubmitEditing={join}
                  style={styles.code}
                />
                <PrimaryButton label="Join" tone="quiet" onPress={join} style={{ flex: 0, paddingHorizontal: 22 }} />
              </View>
            </Surface>
            {!!error && <Text style={styles.error}>{error}</Text>}
            <Text style={styles.note}>Rooms close after 24 hours. You can report or block anyone, and the leader can remove people.</Text>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { paddingHorizontal: layout.gutter, paddingBottom: 40, gap: 14 },
  badge: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.read, fontSize: 32, color: colors.text, marginTop: 6 },
  subtitle: { fontFamily: fonts.ui, fontSize: 15, lineHeight: 22, color: colors.quiet, marginBottom: 6 },
  label: { fontFamily: fonts.uiMedium, fontSize: 12.5, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.gold, marginBottom: 6 },
  cardTitle: { fontFamily: fonts.read, fontSize: 22, color: colors.text },
  cardBody: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 20, color: colors.quiet, marginTop: 4 },
  joinRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 6 },
  code: {
    flex: 1,
    height: 50,
    borderRadius: layout.radius.md,
    paddingHorizontal: 16,
    fontFamily: fonts.uiSemi,
    fontSize: 20,
    letterSpacing: 4,
    color: colors.text,
    backgroundColor: colors.page,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  error: { fontFamily: fonts.ui, fontSize: 14, color: colors.wrong },
  note: { fontFamily: fonts.ui, fontSize: 12.5, lineHeight: 18, color: colors.faint, textAlign: 'center', marginTop: 6 },
}));
