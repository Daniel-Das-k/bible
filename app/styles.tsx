import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCardStyle } from '@/components/card-style';
import { Icon } from '@/components/icon';
import { StylePreview } from '@/components/style-preview';
import { CloseButton } from '@/components/ui';
import { CARD_STYLES } from '@/data/styles';
import { haptic } from '@/lib/feedback';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

/** Every card style, each shown as a small card of its own. All of them are free. */
export default function Styles() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const inUse = useCardStyle();

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Card styles</Text>
          <CloseButton />
        </View>
        <Text style={styles.sub}>Light behind every verse you read and share. Glow sets each card on a page from a medieval Bible.</Text>

        <View style={styles.grid}>
          {/* An empty cell after an odd last tile keeps it the same size as the others. */}
          {[...CARD_STYLES, ...(CARD_STYLES.length % 2 ? [null] : [])].map((s) => {
            if (!s) return <View key="spacer" style={styles.tile} />;
            const active = inUse === s.id;
            return (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`${s.name} style${active ? ', in use' : ''}`}
                onPress={() => {
                  haptic.tap();
                  useApp.getState().set({ cardStyle: s.id });
                }}
                style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}>
                <StylePreview id={s.id} active={active} />
                <View style={styles.tileFoot}>
                  <Text style={styles.tileName}>{s.name}</Text>
                  {active ? <Icon name="check" size={16} color={colors.gold} strokeWidth={2.6} /> : <Text style={styles.tileState}>Use</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { paddingHorizontal: layout.gutter, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.read, fontSize: 32, color: colors.text },
  sub: { fontFamily: fonts.ui, fontSize: 14.5, lineHeight: 21, color: colors.quiet, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 20 },
  tile: { width: '48%', flexGrow: 1 },
  tileFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingTop: 8 },
  tileName: { fontFamily: fonts.uiMedium, fontSize: 14.5, color: colors.text },
  tileState: { fontFamily: fonts.uiMedium, fontSize: 13.5, color: colors.quiet },
}));
