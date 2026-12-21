import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptic } from '@/lib/feedback';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

type Props = {
  open: boolean;
  /** Edit this prayer instead of writing a new one. */
  editId?: string;
  /** 'book:chapter:verse' to attach, with its label. */
  verse?: { ref: string; label: string };
  onClose: () => void;
};

/** Write (or edit) a prayer in the journal, optionally tied to a verse. */
export function PrayerSheet({ open, ...rest }: Props) {
  if (!open) return null;
  return <Sheet {...rest} />;
}

function Sheet({ editId, verse, onClose }: Omit<Props, 'open'>) {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const existing = useApp((s) => (editId ? s.journal[editId] : undefined));
  const [text, setText] = useState(existing?.text ?? '');

  const save = () => {
    const t = text.trim();
    if (!t) return onClose();
    const app = useApp.getState();
    if (editId) app.editPrayer(editId, t);
    else app.addPrayer(t, verse?.ref);
    haptic.success();
    onClose();
  };

  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.title}>{editId ? 'Edit prayer' : 'A prayer'}</Text>
          {verse && <Text style={styles.source}>With {verse.label}</Text>}
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Lord, …"
            placeholderTextColor={colors.faint}
            selectionColor={colors.gold}
            multiline
            autoFocus
            maxLength={4000}
            style={styles.input}
          />
          <Text style={styles.hint}>Only you can see your prayers. Mark them answered later and look back on His faithfulness.</Text>
          <View style={styles.row}>
            <Pressable onPress={onClose} style={styles.cancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={save} style={styles.save} accessibilityRole="button">
              <Text style={styles.saveText}>Save prayer</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    gap: 10,
  },
  title: { fontFamily: fonts.uiMedium, fontSize: 16, color: colors.text },
  source: { fontFamily: fonts.ui, fontSize: 13, color: colors.gold },
  input: {
    minHeight: 130,
    maxHeight: 260,
    borderRadius: layout.radius.md,
    padding: 14,
    fontFamily: fonts.read,
    fontSize: 17,
    lineHeight: 25,
    color: colors.text,
    backgroundColor: colors.raised,
    textAlignVertical: 'top',
  },
  hint: { fontFamily: fonts.ui, fontSize: 12.5, lineHeight: 18, color: colors.quiet },
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 },
  cancel: { height: 44, paddingHorizontal: 18, justifyContent: 'center' },
  cancelText: { fontFamily: fonts.uiMedium, fontSize: 15, color: colors.quiet },
  save: { height: 44, paddingHorizontal: 22, borderRadius: 22, backgroundColor: colors.gold, justifyContent: 'center' },
  saveText: { fontFamily: fonts.uiMedium, fontSize: 15, color: colors.onGold },
}));
