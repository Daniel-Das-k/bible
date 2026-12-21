import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { makeStyles, useColors } from '@/theme/theme';
import { layout } from '@/theme/tokens';

import { Icon } from './icon';

const DOUBLE_TAP_MS = 260;

type Props = {
  height: number;
  contentTop: number;
  contentBottom: number;
  onDoubleTap?: () => void;
  /** Called with 'next' or 'prev' for taps on the right or left of the card. */
  onSingleTap?: (side: 'next' | 'prev') => void;
  /** The card's key: picks its glow and keeps it. */
  seed?: string;
  /** "r,g,b": use this colour for the glow instead of picking one (emotion cards). */
  tint?: string;
  children: ReactNode;
  overlay?: ReactNode;
};

/** A full-screen page with its content centred and always fitting. */
export function CardFrame({ height, contentTop, contentBottom, onDoubleTap, onSingleTap, seed, tint, children, overlay }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const lastTap = useRef(0);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [burstAt, setBurstAt] = useState({ x: 0, y: 0 });
  const burst = useSharedValue(0);
  const burstOpacity = useSharedValue(0);

  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    [],
  );

  const onPress = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    const now = Date.now();
    if (onDoubleTap && now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      if (pending.current) clearTimeout(pending.current);
      setBurstAt({ x: pageX, y: pageY });
      burst.set(0.4);
      burst.set(withSequence(withSpring(1.1, { damping: 10, stiffness: 260 }), withSpring(1, { damping: 14 })));
      burstOpacity.set(0.95);
      burstOpacity.set(withDelay(360, withTiming(0, { duration: 320 })));
      onDoubleTap();
      return;
    }
    lastTap.current = now;
    if (!onSingleTap) return;
    const side = pageX > width * 0.33 ? 'next' : 'prev';
    // Wait out the double-tap window so a like never also turns the page.
    if (onDoubleTap) pending.current = setTimeout(() => onSingleTap(side), DOUBLE_TAP_MS);
    else onSingleTap(side);
  };

  const burstStyle = useAnimatedStyle(() => ({ opacity: burstOpacity.value, transform: [{ scale: burst.value }] }));

  return (
    <View style={[styles.card, { height }]}>
      <Pressable onPress={onPress} style={StyleSheet.absoluteFill} accessible={false}>
        <View style={[StyleSheet.absoluteFill, styles.card]}>
          <GlowLayer seed={seed ?? ''} tint={tint} />
          <View style={[styles.content, { paddingTop: contentTop, paddingBottom: contentBottom }]}>
            <FitBox>{children}</FitBox>
          </View>
        </View>
      </Pressable>
      {overlay}
      <Animated.View pointerEvents="none" style={[styles.burst, { left: burstAt.x - 48, top: burstAt.y - 48 }, burstStyle]}>
        <Icon name="heart" size={96} color={colors.gold} filled strokeWidth={0} />
      </Animated.View>
    </View>
  );
}

/** Centres its children and scales them down (never up) when a passage is too long to fit. */
function FitBox({ children }: { children: ReactNode }) {
  const styles = useStyles();
  const [box, setBox] = useState(0);
  const [natural, setNatural] = useState(0);
  const scale = box && natural > box ? Math.max(0.6, box / natural) : 1;
  return (
    <View style={styles.fitOuter} onLayout={(e: LayoutChangeEvent) => setBox(e.nativeEvent.layout.height)}>
      <View style={{ transform: [{ scale }] }} onLayout={(e: LayoutChangeEvent) => setNatural(e.nativeEvent.layout.height)}>
        {children}
      </View>
    </View>
  );
}

/** Turns a card key into a steady number, so the same card always gets the same glow. */
function pick(seed: string, n: number) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return Math.abs(h) % n;
}

// Candlelight, emerald, brass: warm light in the corner of the page, kept within the page's own
// green and gold so the verse stays the brightest thing on it. (Olive and cedar were tried and
// read as a khaki stain on the night page, so they are gone.)
const GLOWS = ['201,166,94', '60,120,95', '185,150,85'];

/** A soft coloured light drifting very slowly behind the card, darkest where the verse sits. */
function GlowLayer({ seed, tint }: { seed: string; tint?: string }) {
  const colors = useColors();
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.set(withRepeat(withTiming(1, { duration: 18000, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [drift]);
  const moving = useAnimatedStyle(() => ({ transform: [{ scale: 1.1 + 0.15 * drift.get() }, { translateY: -20 * drift.get() }] }));
  const glow = tint ?? GLOWS[pick(seed, GLOWS.length)];
  const strength = (colors.scheme === 'dark' ? 0.22 : 0.16) * (tint ? 1.5 : 1);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: colors.page }]}>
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
  card: { backgroundColor: colors.page, overflow: 'hidden' },
  content: { flex: 1, paddingHorizontal: layout.gutter },
  fitOuter: { flex: 1, justifyContent: 'center' },
  burst: { position: 'absolute', width: 96, height: 96 },
}));
