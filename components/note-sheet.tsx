import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptic } from '@/lib/feedback';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

type Props = { open: boolean; noteKey: string; source: string; onClose: () => void };

/** A private reflection on a card. It appears in Saved and syncs when signed in. */
export function NoteSheet({ open, noteKey, source, onClose }: Props) {
  if (!open) return null;
  return <Sheet noteKey={noteKey} source={source} onClose={onClose} />;
}

function Sheet({ noteKey, source, onClose }: Omit<Props, 'open'>) {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const existing = useApp((s) => s.notes[noteKey]?.text ?? '');
  const [text, setText] = useState(existing);

  const save = () => {
    useApp.getState().setNote(noteKey, text);
    haptic.success();
    onClose();
  };

  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.title}>Your reflection</Text>
          <Text style={styles.source}>{source}</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="What is this verse saying to you today?"
            placeholderTextColor={colors.faint}
            selectionColor={colors.gold}
            multiline
            autoFocus
            style={styles.input}
          />
          <View style={styles.row}>
            <Text style={styles.private}>Only you can see this.</Text>
            <Pressable onPress={save} style={styles.save} accessibilityRole="button">
              <Text style={styles.saveText}>Save</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: colors.raised, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 20, paddingHorizontal: layout.gutter },
  title: { fontFamily: fonts.read, fontSize: 22, color: colors.text },
  source: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, marginTop: 2 },
  input: {
    minHeight: 120,
    marginTop: 16,
    fontFamily: fonts.readItalic,
    fontSize: 17,
    lineHeight: 25,
    color: colors.text,
    textAlignVertical: 'top',
    borderLeftWidth: 2,
    borderLeftColor: colors.gold,
    paddingLeft: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  private: { fontFamily: fonts.ui, fontSize: 13, color: colors.faint },
  save: { height: 40, paddingHorizontal: 22, borderRadius: 20, backgroundColor: colors.gold, justifyContent: 'center' },
  saveText: { fontFamily: fonts.uiSemi, fontSize: 15, color: colors.onGold },
}));
