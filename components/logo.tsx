import Svg, { Circle, Path } from 'react-native-svg';

/**
 * The Scarlet Thread mark: a scarlet thread looping once, with a gold knot where it crosses itself. The same curve as
 * the icon kit (scarlet-thread-work/icon/make_icon.py, a prolate cycloid turned 18°), drawn at the scale of
 * assets/images/splash-icon.png, so the launch animation picks up exactly where the native launch screen stops.
 */
export const BRAND = { scarlet: '#C4262E', scarletHi: '#E85852', gold: '#C9A65E', green: '#0C1512' } as const;

const SCALE = 1.3;
const WIDTH = 0.075 * SCALE;

function curve(n = 240, b = 1.9, rot = 18) {
  const a = (rot * Math.PI) / 180;
  const raw = Array.from({ length: n + 1 }, (_, i) => {
    const t = -Math.PI + (2 * Math.PI * i) / n;
    const x = t - b * Math.sin(t);
    const y = b * Math.cos(t);
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)] as const;
  });
  const xs = raw.map((p) => p[0]);
  const ys = raw.map((p) => p[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return raw.map(([x, y]) => {
    const u = 0.5 + ((x - cx) / span) * 0.7;
    const v = 0.5 - ((y - cy) / span) * 0.7;
    return [0.5 + (u - 0.5) * SCALE, 0.5 + (v - 0.5) * SCALE] as const;
  });
}

const POINTS = curve();
const toPath = (dx = 0, dy = 0) => POINTS.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + dx).toFixed(4)} ${(y + dy).toFixed(4)}`).join(' ');
const THREAD = toPath();
const SHINE = toPath(-0.006, -0.006);

// Where the loop crosses itself: the closest pair of points that aren't neighbours along the thread.
const KNOT = (() => {
  let best = { d: Infinity, i: 0 };
  for (let i = 0; i < POINTS.length; i++) {
    for (let j = i + 20; j < POINTS.length; j++) {
      const d = (POINTS[i][0] - POINTS[j][0]) ** 2 + (POINTS[i][1] - POINTS[j][1]) ** 2;
      if (d < best.d) best = { d, i };
    }
  }
  return POINTS[best.i];
})();

export function Logo({ size, thread = BRAND.scarlet, knot = BRAND.gold }: { size: number; thread?: string; knot?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1 1">
      <Path d={THREAD} stroke={thread} strokeWidth={WIDTH} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {thread === BRAND.scarlet && (
        <Path d={SHINE} stroke={BRAND.scarletHi} strokeWidth={WIDTH * 0.28} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      )}
      <Circle cx={KNOT[0]} cy={KNOT[1]} r={WIDTH * 0.55} fill={knot} />
    </Svg>
  );
}

/** A small gold knot, for ornaments on the page: the tip of the progress rule. */
export function Knot({ size, color = BRAND.gold }: { size: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={22} fill={color} />
      <Path d="M8 50 C 28 30, 72 70, 92 50" stroke={color} strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.55} />
    </Svg>
  );
}
