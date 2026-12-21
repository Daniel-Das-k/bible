import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'heart'
  | 'bookmark'
  | 'share'
  | 'user'
  | 'check'
  | 'x'
  | 'chevron-up'
  | 'chevron-down'
  | 'chevron-right'
  | 'chevron-left'
  | 'book'
  | 'note'
  | 'feed'
  | 'search'
  | 'play'
  | 'pause'
  | 'film'
  | 'headphones'
  | 'users'
  | 'copy'
  | 'image'
  | 'bell'
  | 'mic'
  | 'mic-off'
  | 'send'
  | 'flag'
  | 'plus'
  | 'hands'
  | 'trash';

type Props = { name: IconName; size?: number; color: string; filled?: boolean; strokeWidth?: number };

export function Icon({ name, size = 24, color, filled = false, strokeWidth = 1.8 }: Props) {
  const s = { stroke: color, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  const f = filled ? { ...s, fill: color } : s;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'heart' && (
        <Path {...f} d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      )}
      {name === 'bookmark' && <Path {...f} d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />}
      {name === 'share' && (
        <>
          <Path {...s} d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
          <Path {...s} d="m16 6-4-4-4 4" />
          <Path {...s} d="M12 2v13" />
        </>
      )}
      {name === 'user' && (
        <>
          <Path {...s} d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <Circle {...f} cx={12} cy={7} r={4} />
        </>
      )}
      {name === 'check' && <Path {...s} d="M20 6 9 17l-5-5" />}
      {name === 'x' && (
        <>
          <Path {...s} d="M18 6 6 18" />
          <Path {...s} d="m6 6 12 12" />
        </>
      )}
      {name === 'chevron-up' && <Path {...s} d="m18 15-6-6-6 6" />}
      {name === 'chevron-down' && <Path {...s} d="m6 9 6 6 6-6" />}
      {name === 'chevron-right' && <Path {...s} d="m9 18 6-6-6-6" />}
      {name === 'chevron-left' && <Path {...s} d="m15 18-6-6 6-6" />}
      {name === 'book' && (
        <>
          <Path {...s} d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <Path {...s} d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </>
      )}
      {name === 'note' && (
        <>
          <Path {...s} d="M12 20h9" />
          <Path {...s} d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </>
      )}
      {name === 'feed' && (
        <>
          <Path {...s} d="M7 2h10" />
          <Rect {...f} x={4} y={6} width={16} height={16} rx={3} />
        </>
      )}
      {name === 'search' && (
        <>
          <Circle {...s} cx={11} cy={11} r={7} />
          <Path {...s} d="m20 20-3.5-3.5" />
        </>
      )}
      {name === 'play' && <Path {...f} d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" />}
      {name === 'pause' && (
        <>
          <Rect {...f} x={6} y={4} width={4} height={16} rx={1} />
          <Rect {...f} x={14} y={4} width={4} height={16} rx={1} />
        </>
      )}
      {name === 'film' && (
        <>
          <Rect {...f} x={3} y={3} width={18} height={18} rx={3} />
          <Path {...s} d="m10 8.5 5 3.5-5 3.5z" />
        </>
      )}
      {name === 'headphones' && (
        <>
          <Path {...s} d="M3 18v-6a9 9 0 0 1 18 0v6" />
          <Path {...f} d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </>
      )}
      {name === 'users' && (
        <>
          <Path {...s} d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <Circle {...f} cx={9} cy={7} r={4} />
          <Path {...s} d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      )}
      {name === 'copy' && (
        <>
          <Rect {...s} x={9} y={9} width={13} height={13} rx={2} />
          <Path {...s} d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </>
      )}
      {name === 'image' && (
        <>
          <Rect {...s} x={3} y={3} width={18} height={18} rx={2} />
          <Circle {...s} cx={9} cy={9} r={2} />
          <Path {...s} d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" />
        </>
      )}
      {name === 'bell' && (
        <>
          <Path {...f} d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <Path {...s} d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </>
      )}
      {(name === 'mic' || name === 'mic-off') && (
        <>
          <Rect {...f} x={9} y={2} width={6} height={12} rx={3} />
          <Path {...s} d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
          {name === 'mic-off' && <Path {...s} d="m2 2 20 20" />}
        </>
      )}
      {name === 'send' && <Path {...f} d="m22 2-7 20-4-9-9-4zM22 2 11 13" />}
      {name === 'flag' && (
        <>
          <Path {...f} d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <Path {...s} d="M4 22v-7" />
        </>
      )}
      {name === 'plus' && <Path {...s} d="M12 5v14M5 12h14" />}
      {name === 'hands' && (
        <Path {...f} d="M12 21V9.5a2.5 2.5 0 0 1 2.4-2.5l.6-4 1.5.5-.3 4.4L20 12l-1 6-4 3zM12 21V9.5A2.5 2.5 0 0 0 9.6 7L9 3l-1.5.5.3 4.4L4 12l1 6 4 3z" />
      )}
      {name === 'trash' && <Path {...s} d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />}
    </Svg>
  );
}
