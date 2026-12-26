import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { createContext, useContext, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { GLOW } from '@/data/art';
import { SCENES } from '@/data/scenes';
import { cardStyle, type CardStyleId } from '@/data/styles';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { inks } from '@/theme/tokens';

/** Shows cards in a given style regardless of the reader's choice, for previews such as the style picker's. */
export const CardStyleOverride = createContext<CardStyleId | null>(null);

/**
 * True inside a card of scripture set in one of the worlds. Those cards are set like a poster: everything centred in
 * the scene's light.
 */
export const Folio = createContext(false);
export const useFolio = () => useContext(Folio);

/** The colours a style gives its cards, or null for Glow and Plain, which follow the app's theme. */
export const paletteFor = (style: CardStyleId) => {
  const world = cardStyle(style).world;
  return world ? inks[world].dark : null;
};

/** The style the cards should use: a preview's override, else the chosen one. */
export function useCardStyle(): CardStyleId {
  const forced = useContext(CardStyleOverride);
  const chosen = useApp((s) => s.cardStyle);
  return forced ?? cardStyle(chosen).id;
}

/** Turns a card key into a steady number, so the same card always gets the same background. */
export function pick(seed: string, n: number) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return Math.abs(h) % n;
}

/**
 * What's behind a card. Glow: a softened manuscript painting. Plain: candlelight on the bare page. The worlds: one of
 * the world's scenes, a different one from card to card.
 */
export function CardStyleLayer({ style, seed = '', tint }: { style: CardStyleId; seed?: string; tint?: string }) {
  const s = cardStyle(style);
  if (s.id === 'glow') return <GlowLayer seed={seed} />;
  if (!s.world) return <CandleLayer seed={seed} tint={tint} />;
  const scenes = SCENES[s.world];
  return (
    <Image
      pointerEvents="none"
      source={scenes[pick(seed, scenes.length)]}
      contentFit="cover"
      style={[StyleSheet.absoluteFill, { backgroundColor: inks[s.world].dark.page }]}
      accessible={false}
    />
  );
}

type ShadeProps = { top: number; height: number; head: number; foot: number };

/**
 * Darkness laid softly over a scene where things have to be read: behind the words, and under the header at the top
 * and the reference row at the bottom. It fades in and out over a long way, like shadow in the scene, with no edge.
 */
export function SceneShade({ top, height, head, foot }: ShadeProps) {
  const colors = useColors();
  const clear = `rgba(${colors.pageRgb},0)`;
  const dark = `rgba(${colors.pageRgb},0.5)`;
  const fade = 110;
  const whole = height + 2 * fade;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={[`rgba(${colors.pageRgb},0.6)`, clear]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: head + 20 }} />
      <LinearGradient
        colors={[clear, dark, dark, clear]}
        locations={[0, fade / whole, 1 - fade / whole, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: top - fade, height: whole }}
      />
      <LinearGradient
        colors={[clear, `rgba(${colors.pageRgb},0.86)`, `rgba(${colors.pageRgb},0.94)`]}
        locations={[0, 0.45, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: foot + 80 }}
      />
    </View>
  );
}

// On paper the veil is heavier: dark manuscript pages under a light veil turn grey, so light mode keeps only a tint.
const VEIL = { dark: [0.5, 0.86, 0.86, 0.6], light: [0.74, 0.9, 0.9, 0.78] };

/** A softened manuscript painting drifting very slowly behind the card, veiled most where the verse sits. */
function GlowLayer({ seed }: { seed: string }) {
  const colors = useColors();
  const styles = useStyles();
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.set(withRepeat(withTiming(1, { duration: 18000, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [drift]);
  const moving = useAnimatedStyle(() => ({ transform: [{ scale: 1.08 + 0.07 * drift.get() }] }));

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.under]}>
      <Animated.View style={[StyleSheet.absoluteFill, moving]}>
        <Image source={GLOW[pick(seed, GLOW.length)]} contentFit="cover" style={StyleSheet.absoluteFill} accessible={false} />
      </Animated.View>
      <LinearGradient
        colors={VEIL[colors.scheme].map((a) => `rgba(${colors.pageRgb},${a})`) as [string, string, string, string]}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

// Candlelight, emerald, brass: warm light in the corner of the page, kept within the page's own green and gold so the
// verse stays the brightest thing on it.
const CANDLES = ['201,166,94', '60,120,95', '185,150,85'];

/** Plain: a soft coloured light drifting very slowly behind the card. `tint` sets the colour (the heart cards). */
function CandleLayer({ seed, tint }: { seed: string; tint?: string }) {
  const colors = useColors();
  const styles = useStyles();
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.set(withRepeat(withTiming(1, { duration: 18000, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [drift]);
  const moving = useAnimatedStyle(() => ({ transform: [{ scale: 1.1 + 0.15 * drift.get() }, { translateY: -20 * drift.get() }] }));
  const glow = tint ?? CANDLES[pick(seed, CANDLES.length)];
  const strength = (colors.scheme === 'dark' ? 0.22 : 0.16) * (tint ? 1.5 : 1);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.under]}>
      <Animated.View style={[StyleSheet.absoluteFill, moving]}>
        <LinearGradient
          colors={[`rgba(${glow},${strength})`, `rgba(${glow},0)`]}
          start={{ x: pick(seed + 'x', 2) ? 1 : 0, y: 0 }}
          end={{ x: 0.5, y: 0.55 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={[`rgba(${glow},0)`, `rgba(${glow},${strength * 0.45})`]}
          start={{ x: 0.5, y: 0.6 }}
          end={{ x: pick(seed + 'y', 2) ? 0 : 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  under: { overflow: 'hidden', backgroundColor: colors.page },
}));
