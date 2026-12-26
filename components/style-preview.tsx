import { Text, View } from 'react-native';

import { cardStyle, type CardStyleId } from '@/data/styles';
import { makeStyles, PaletteOverride } from '@/theme/theme';
import { fonts } from '@/theme/tokens';

import { CardStyleLayer, paletteFor } from './card-style';

type Props = { id: CardStyleId; active: boolean; height?: number };

/** A card style as a small card of its own, in the style's own colours: one verse over the style's background. */
export function StylePreview(props: Props) {
  return (
    <PaletteOverride.Provider value={paletteFor(props.id) ?? 'base'}>
      <Preview {...props} />
    </PaletteOverride.Provider>
  );
}

function Preview({ id, active, height = 230 }: Props) {
  const styles = useStyles();
  const world = cardStyle(id).world;
  return (
    <View style={[styles.preview, { height }, active && styles.previewOn]}>
      <CardStyleLayer style={id} seed="verse:psalm-23" />
      <View style={[styles.text, world && styles.inWorld]}>
        <Text style={styles.verse}>The Lord is my shepherd; I shall not want.</Text>
        <Text style={styles.ref}>Psalm 23:1</Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  preview: { borderRadius: 14, overflow: 'hidden', backgroundColor: colors.page, borderWidth: 1, borderColor: colors.line },
  previewOn: { borderColor: colors.gold, borderWidth: 1.5 },
  inWorld: { backgroundColor: `rgba(${colors.pageRgb},0.35)` },
  text: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  verse: { fontFamily: fonts.read, fontSize: 17, lineHeight: 25, color: colors.text, textAlign: 'center' },
  ref: { fontFamily: fonts.ui, fontSize: 11.5, color: colors.quiet, textAlign: 'center', marginTop: 8 },
}));
