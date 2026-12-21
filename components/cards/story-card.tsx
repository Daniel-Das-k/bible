import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatRef } from '@/lib/bible';
import { episodeLabel, type Reel } from '@/lib/reels';
import { useApp } from '@/lib/store';
import { haptic } from '@/lib/feedback';
import { makeStyles, useColors } from '@/theme/theme';
import { eyebrow, fill, fonts, layout } from '@/theme/tokens';

import { Icon } from '../icon';

export const openStory = (index: number) => router.push({ pathname: '/stories', params: { start: String(index) } });

/** A Scarlet Thread episode in the feed: poster, title, one line, and the way into Stories. */
export function StoryCard({ reel, index }: { reel: Reel; index: number }) {
  const colors = useColors();
  const styles = useStyles();
  const plus = useApp((s) => s.plus);
  const watch = () => {
    haptic.tap();
    openStory(index);
  };
  return (
    <>
      <Text style={styles.eyebrow}>Episode · {episodeLabel(reel)}</Text>
      <Pressable onPress={watch} style={({ pressed }) => [styles.poster, { backgroundColor: reel.color }, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`Watch ${reel.title}`}>
        {reel.poster != null && <Image source={reel.poster} style={StyleSheet.absoluteFill} contentFit="cover" />}
        <View style={styles.shade} />
        {!plus && !reel.free && <Text style={styles.pill}>Plus</Text>}
        <View style={styles.play}>
          <Icon name="play" size={22} color={colors.onGold} filled strokeWidth={0} />
        </View>
      </Pressable>
      <Text style={styles.title}>{reel.title}</Text>
      <Text style={styles.story}>{reel.story}</Text>
      <Text style={styles.thread}>
        {formatRef(reel.ref)}
        {reel.echo ? `  →  ${formatRef(reel.echo)}` : ''}
      </Text>
      <Pressable onPress={watch} style={styles.button} accessibilityRole="button">
        <Text style={styles.buttonText}>Watch the story</Text>
      </Pressable>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  eyebrow: { ...eyebrow, color: colors.gold },
  poster: { height: 220, borderRadius: layout.radius.lg, marginTop: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  shade: { ...fill, backgroundColor: `rgba(${colors.pageRgb},0.25)` },
  pill: { position: 'absolute', top: 12, right: 12, fontFamily: fonts.uiSemi, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.onGold, backgroundColor: colors.gold, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
  title: { fontFamily: fonts.read, fontSize: 30, lineHeight: 38, color: colors.text, marginTop: 22 },
  story: { fontFamily: fonts.read, fontSize: 18, lineHeight: 27, color: colors.read, marginTop: 8 },
  thread: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.gold, marginTop: 12 },
  button: { alignSelf: 'flex-start', height: 38, paddingHorizontal: 20, borderRadius: 19, borderWidth: 1, borderColor: colors.gold, justifyContent: 'center', marginTop: 22 },
  buttonText: { fontFamily: fonts.uiMedium, fontSize: 15, color: colors.gold },
}));
