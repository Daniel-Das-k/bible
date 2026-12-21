import * as Clipboard from 'expo-clipboard';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { haptic } from '@/lib/feedback';
import { HIGHLIGHT_COLORS, useApp, type HighlightColor } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, HIGHLIGHT_RGB, layout } from '@/theme/tokens';

export type VerseTarget = { book: number; chapter: number; verse: number; text: string; reference: string };

type Props = {
  target: VerseTarget | null;
  onClose: () => void;
  onNote: (t: VerseTarget) => void;
  onImage: (t: VerseTarget) => void;
  onPray: (t: VerseTarget) => void;
};

/** Long-press menu for one verse: highlight colours, then copy / save / note / image / pray. */
export function VerseActions({ target, onClose, onNote, onImage, onPray }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const ref = target ? `${target.book}:${target.chapter}:${target.verse}` : '';
  const current = useApp((s) => (ref ? s.highlights[ref]?.color : undefined));
  const saved = useApp((s) => (ref ? !!s.saved[`ref:${ref}`] : false));
  if (!target) return null;

  const pick = (c: HighlightColor) => {
    haptic.tap();
    useApp.getState().setHighlight(ref, current === c ? null : c);
    onClose();
  };

  const actions: { icon: IconName; label: string; run: () => void }[] = [
    {
      icon: 'copy',
      label: 'Copy',
      run: async () => {
        await Clipboard.setStringAsync(`“${target.text}” (${target.reference})`);
        haptic.success();
        onClose();
      },
    },
    {
      icon: 'bookmark',
      label: saved ? 'Saved' : 'Save',
      run: () => {
        haptic.tap();
        useApp.getState().toggleSave(`ref:${ref}`);
        onClose();
      },
    },
    { icon: 'note', label: 'Note', run: () => onNote(target) },
    { icon: 'image', label: 'Image', run: () => onImage(target) },
    { icon: 'hands', label: 'Pray', run: () => onPray(target) },
  ];

  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <Text style={styles.ref}>{target.reference}</Text>
        <Text style={styles.text} numberOfLines={3}>
          {target.text}
        </Text>

        <View style={styles.colors}>
          {HIGHLIGHT_COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => pick(c)}
              accessibilityLabel={current === c ? `Remove ${c} highlight` : `Highlight ${c}`}
              style={[styles.swatch, { backgroundColor: `rgb(${HIGHLIGHT_RGB[c]})` }, current === c && { borderColor: colors.text }]}>
              {current === c && <Icon name="check" size={16} color="#fff" strokeWidth={2.4} />}
            </Pressable>
          ))}
          {current && (
            <Pressable onPress={() => pick(current)} style={styles.clear} accessibilityLabel="Remove highlight">
              <Icon name="x" size={16} color={colors.quiet} strokeWidth={2} />
            </Pressable>
          )}
        </View>

        <View style={styles.actions}>
          {actions.map((a) => (
            <Pressable key={a.label} onPress={a.run} style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]} accessibilityRole="button">
              <View style={styles.actionIcon}>
                <Icon name={a.icon} size={20} color={colors.gold} filled={a.icon === 'bookmark' && saved} />
              </View>
              <Text style={styles.actionText}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    backgroundColor: colors.page,
    borderTopLeftRadius: layout.radius.lg,
    borderTopRightRadius: layout.radius.lg,
    paddingHorizontal: layout.gutter,
    paddingTop: 20,
    gap: 16,
  },
  ref: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.gold, letterSpacing: 0.4 },
  text: { fontFamily: fonts.read, fontSize: 16, lineHeight: 24, color: colors.read, marginTop: -8 },
  colors: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  swatch: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  clear: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.raised },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  action: { alignItems: 'center', gap: 6, minWidth: 54 },
  actionIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.read },
}));
