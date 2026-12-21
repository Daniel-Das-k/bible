import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptic } from '@/lib/feedback';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

/** Backgrounds for the image, as gradient stops plus the ink colour that reads on them. */
const STYLES = [
  { id: 'night', colors: ['#0C1512', '#1B2B23'] as const, ink: '#F3EBD8', accent: '#C9A65E' },
  { id: 'dawn', colors: ['#F3D9B1', '#E9A98B'] as const, ink: '#2A1D16', accent: '#8A4B2E' },
  { id: 'sea', colors: ['#14304A', '#2D6C7E'] as const, ink: '#EFF6F4', accent: '#A9D6CF' },
  { id: 'meadow', colors: ['#DCE8CF', '#9DBF97'] as const, ink: '#1B2A1E', accent: '#3E6B3F' },
  { id: 'rose', colors: ['#3A1E2B', '#7A3E54'] as const, ink: '#FBEFF2', accent: '#F0B7C6' },
];

type Props = { open: boolean; text: string; reference: string; onClose: () => void };

/** Turns a verse into a square image card for Instagram or WhatsApp stories. */
export function VerseImageSheet({ open, text, reference, onClose }: Props) {
  if (!open) return null;
  return <Sheet text={text} reference={reference} onClose={onClose} />;
}

function Sheet({ text, reference, onClose }: Omit<Props, 'open'>) {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const card = useRef<ComponentRef<typeof View>>(null);
  const [look, setLook] = useState(STYLES[0]);
  const [busy, setBusy] = useState(false);
  const size = text.length > 300 ? 15 : text.length > 220 ? 17 : text.length > 150 ? 19 : text.length > 100 ? 21 : text.length > 60 ? 24 : 28;

  const share = async () => {
    setBusy(true);
    try {
      if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
        const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: reference });
      } else {
        await Share.share({ message: `“${text}” (${reference})` });
      }
      haptic.success();
    } catch (e) {
      console.warn('[share image]', e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <Text style={styles.title}>Share as image</Text>

        <View ref={card} collapsable={false} style={styles.cardWrap}>
          <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
            <Text style={[styles.quote, { color: look.accent }]}>“</Text>
            <Text style={[styles.verse, { color: look.ink, fontSize: size, lineHeight: size * 1.42 }]}>{text}</Text>
            <View style={[styles.rule, { backgroundColor: look.accent }]} />
            <Text style={[styles.ref, { color: look.accent }]}>{reference}</Text>
            <Text style={[styles.brand, { color: look.ink }]}>Scarlet Thread</Text>
          </LinearGradient>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.swatches}>
          {STYLES.map((s) => (
            <Pressable
              key={s.id}
              accessibilityLabel={`${s.id} background`}
              onPress={() => {
                haptic.tap();
                setLook(s);
              }}>
              <LinearGradient colors={s.colors} style={[styles.swatch, look.id === s.id && { borderColor: colors.gold }]} />
            </Pressable>
          ))}
        </ScrollView>

        <Pressable onPress={share} disabled={busy} style={styles.button} accessibilityRole="button">
          {busy ? <ActivityIndicator color={colors.onGold} /> : <Text style={styles.buttonText}>Share image</Text>}
        </Pressable>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    backgroundColor: colors.page,
    borderTopLeftRadius: layout.radius.lg,
    borderTopRightRadius: layout.radius.lg,
    paddingHorizontal: layout.gutter,
    paddingTop: 20,
    gap: 16,
  },
  title: { fontFamily: fonts.uiMedium, fontSize: 16, color: colors.text },
  cardWrap: { alignSelf: 'center', width: '100%', maxWidth: 360, aspectRatio: 1, borderRadius: layout.radius.md, overflow: 'hidden' },
  card: { flex: 1, paddingHorizontal: 28, paddingVertical: 34, justifyContent: 'center' },
  quote: { fontFamily: fonts.read, fontSize: 52, lineHeight: 52, marginBottom: -8 },
  verse: { fontFamily: fonts.read },
  rule: { width: 36, height: 2, borderRadius: 1, marginTop: 18, opacity: 0.8 },
  ref: { fontFamily: fonts.uiSemi, fontSize: 14, letterSpacing: 0.6, marginTop: 12 },
  brand: { position: 'absolute', top: 20, right: 22, fontFamily: fonts.uiMedium, fontSize: 11, letterSpacing: 1.4, opacity: 0.55 },
  swatches: { gap: 12, paddingVertical: 2 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'transparent' },
  button: { height: 50, borderRadius: layout.radius.md, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: fonts.uiMedium, fontSize: 16, color: colors.onGold },
}));
