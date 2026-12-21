import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { keyText, NAMES, PASSAGES, passageRef, PRAYERS } from '@/data/content';
import { BOOKS, getChapter } from '@/lib/bible';
import { REELS, type Reel } from '@/lib/reels';
import { useApp } from '@/lib/store';
import { makeStyles } from '@/theme/theme';
import { fonts } from '@/theme/tokens';

import { Surface, timeAgo } from './ui';

export type SavedKind = 'verse' | 'prayer' | 'name' | 'story' | 'ref';

export const kindOf = (key: string) => key.slice(0, key.indexOf(':')) as SavedKind;

/** True when a saved key still points at something that exists (content can change between versions). */
export function exists(key: string, reels: Reel[]) {
  const kind = kindOf(key);
  const id = key.slice(key.indexOf(':') + 1);
  if (kind === 'verse') return PASSAGES.some((p) => p.id === id);
  if (kind === 'prayer') return PRAYERS.some((p) => p.id === id);
  if (kind === 'name') return NAMES.some((p) => p.id === id);
  if (kind === 'story') return reels.some((r) => r.id === id);
  if (kind === 'ref') return true;
  return false;
}

/** A saved card shown as a small version of itself: the line worth keeping, and your note. */
export function SavedCard({ contentKey, at, reels = REELS }: { contentKey: string; at: number; reels?: Reel[] }) {
  const styles = useStyles();
  const note = useApp((s) => s.notes[contentKey]);
  const translation = useApp((s) => s.translation);
  const kind = kindOf(contentKey);
  const id = contentKey.slice(contentKey.indexOf(':') + 1);

  const reflection = note ? (
    <View style={styles.note}>
      <Text style={styles.noteLabel}>Your reflection</Text>
      <Text style={styles.noteText} numberOfLines={3}>
        {note.text}
      </Text>
    </View>
  ) : null;

  if (kind === 'verse' || kind === 'prayer') {
    const item = (kind === 'verse' ? PASSAGES : PRAYERS).find((p) => p.id === id);
    if (!item) return null;
    return (
      <Surface>
        {kind === 'prayer' && <Text style={styles.title}>{(item as (typeof PRAYERS)[number]).title}</Text>}
        <Text style={styles.line} numberOfLines={4}>
          {keyText(item, translation)}
        </Text>
        {reflection}
        <Footer label={(kind === 'prayer' ? 'Prayer · ' : '') + passageRef(item)} at={at} />
      </Surface>
    );
  }

  if (kind === 'ref') {
    const [book, chapter, verse] = id.split(':').map(Number);
    return (
      <Surface>
        <Text style={styles.line} numberOfLines={4}>
          {getChapter(translation, book, chapter)[verse - 1]}
        </Text>
        {reflection}
        <Footer label={`${BOOKS[book - 1]?.name} ${chapter}:${verse}`} at={at} />
      </Surface>
    );
  }

  if (kind === 'name') {
    const item = NAMES.find((n) => n.id === id);
    if (!item) return null;
    return (
      <Surface>
        <View style={styles.split}>
          <View style={{ flex: 1 }}>
            <Text style={styles.translit}>{item.name}</Text>
            <Text style={styles.meaning}>{item.meaning}</Text>
          </View>
          <Text style={styles.original}>{item.original}</Text>
        </View>
        {reflection}
        <Footer label={`Name of God · ${item.ref}`} at={at} />
      </Surface>
    );
  }

  const reel = reels.find((r) => r.id === id);
  if (!reel) return null;
  const ref = { book: reel.ref.book, chapter: reel.ref.chapter, from: reel.ref.verseStart, to: reel.ref.verseEnd ?? reel.ref.verseStart };
  return (
    <Surface>
      <View style={styles.split}>
        <View style={[styles.swatch, { backgroundColor: reel.color, overflow: 'hidden' }]}>
          {reel.poster != null && <Image source={reel.poster} style={StyleSheet.absoluteFill} contentFit="cover" />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.translit}>{reel.title}</Text>
          <Text style={styles.meaning} numberOfLines={2}>
            {reel.story}
          </Text>
        </View>
      </View>
      <Footer label={`Story · ${passageRef(ref)}`} at={at} />
    </Surface>
  );
}

function Footer({ label, at }: { label: string; at: number }) {
  const styles = useStyles();
  return (
    <View style={styles.footer}>
      <Text style={styles.footerLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.footerTime}>{timeAgo(at)}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  title: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.gold, marginBottom: 4 },
  line: { fontFamily: fonts.read, fontSize: 17, lineHeight: 25, color: colors.text },
  split: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  translit: { fontFamily: fonts.uiMedium, fontSize: 18, color: colors.text },
  meaning: { fontFamily: fonts.read, fontSize: 15, lineHeight: 21, color: colors.read, marginTop: 2 },
  original: { fontSize: 30, lineHeight: 50, color: colors.gold },
  swatch: { width: 48, height: 64, borderRadius: 10 },
  note: { marginTop: 14, borderLeftWidth: 2, borderLeftColor: colors.gold, paddingLeft: 12 },
  noteLabel: { fontFamily: fonts.ui, fontSize: 12, color: colors.quiet },
  noteText: { fontFamily: fonts.readItalic, fontSize: 15, lineHeight: 22, color: colors.text, marginTop: 2 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  footerLabel: { flex: 1, fontFamily: fonts.ui, fontSize: 12.5, color: colors.quiet },
  footerTime: { fontFamily: fonts.ui, fontSize: 12, color: colors.faint },
}));
