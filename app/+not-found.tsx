import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { PrimaryButton } from '@/components/ui';
import { makeStyles } from '@/theme/theme';
import { fonts } from '@/theme/tokens';

export default function NotFoundScreen() {
  const styles = useStyles();
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>This page does not exist.</Text>
      <PrimaryButton label="Go to the feed" onPress={() => router.replace('/')} style={{ marginTop: 24 }} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page, justifyContent: 'center', paddingHorizontal: 28 },
  title: { fontFamily: fonts.read, fontSize: 24, color: colors.text },
}));
