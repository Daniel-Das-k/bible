import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, type ListViewToken } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { NoteSheet } from '@/components/note-sheet';
import { PrayerSheet } from '@/components/prayer-sheet';
import { SIZE_SCALE } from '@/components/reading';
import { Segmented } from '@/components/ui';
import { VerseActions, type VerseTarget } from '@/components/verse-actions';
import { VerseImageSheet } from '@/components/verse-image';
import { VerseRow } from '@/components/verse-row';
import { BOOKS, getChapter, type Translation } from '@/lib/bible';
import { haptic } from '@/lib/feedback';
import { useReadAloud } from '@/lib/read-aloud';
import { useApp } from '@/lib/store';
import { accountsOn } from '@/lib/supabase';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

type Verse = { n: number; text: string };

/**
 * One whole chapter, opened at a given verse if asked. Tap a verse to save it; press and hold
 * to highlight, copy, note, share as an image or pray. Can read the chapter aloud.
 */
export default function ChapterScreen() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ book: string; chapter: string; verse?: string; listen?: string }>();
  const book = Number(params.book);
  const chapter = Number(params.chapter);
  const target = params.verse ? Number(params.verse) : 0;
  const meta = BOOKS[book - 1];
  const translation = useApp((s) => s.translation);
  const size = useApp((s) => s.textSize);
  const raw = getChapter(translation, book, chapter);
  const verses: Verse[] = raw.map((text, i) => ({ n: i + 1, text }));
  const listRef = useRef<FlatList<Verse>>(null);
  const [menu, setMenu] = useState<VerseTarget | null>(null);
  const [sheet, setSheet] = useState<{ kind: 'note' | 'image' | 'pray'; target: VerseTarget } | null>(null);
  // iOS can't present a sheet while another is still closing, so wait for the menu to fade out.
  const openSheet = (kind: 'note' | 'image' | 'pray', target: VerseTarget) => {
    setMenu(null);
    setTimeout(() => setSheet({ kind, target }), 350);
  };
  const label = (n: number) => `${BOOKS[book - 1]?.name} ${chapter}:${n}`;

  // A tap saves a verse with only a small bookmark to show for it, so a short line says what just happened.
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = (text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1500);
  };
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const nextChapter =
    chapter < (BOOKS[book - 1]?.chapters ?? 0) ? { book, chapter: chapter + 1 } : book < 66 ? { book: book + 1, chapter: 1 } : null;
  // Listening picks up at the exact verse it stopped at, chapter by chapter.
  const resume = useApp.getState().lastListen;
  const aloud = useReadAloud({
    verses: raw,
    autoStart: params.listen === '1',
    startAt: resume && resume.book === book && resume.chapter === chapter ? resume.verse : 1,
    onVerse: (n) => {
      useApp.getState().set({ lastListen: { book, chapter, verse: n } });
      listRef.current?.scrollToIndex({ index: n - 1, viewPosition: 0.3, animated: true });
    },
    onEnd: () => {
      if (nextChapter)
        router.replace({
          pathname: '/read/[book]/[chapter]',
          params: { book: String(nextChapter.book), chapter: String(nextChapter.chapter), listen: '1' },
        });
    },
  });

  // The requested verse is lit, then fades; remember which one has faded.
  const targetKey = `${book}:${chapter}:${target}`;
  const [fadedKey, setFadedKey] = useState<string>();
  const highlight = target && fadedKey !== targetKey ? target : 0;

  const [onViewable] = useState(() => ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const first = viewableItems.find((v) => v.isViewable);
    if (first?.item) useApp.getState().set({ lastRead: { book, chapter, verse: (first.item as Verse).n } });
  });

  // Jump to the requested verse once the list has laid out, then let the highlight fade.
  useEffect(() => {
    if (target < 2) return;
    const jump = setTimeout(() => listRef.current?.scrollToIndex({ index: target - 1, viewPosition: 0.15, animated: false }), 50);
    const fade = setTimeout(() => setFadedKey(targetKey), 2400);
    return () => {
      clearTimeout(jump);
      clearTimeout(fade);
    };
  }, [target, targetKey]);

  if (!meta) return null;

  const prev = chapter > 1 ? { book, chapter: chapter - 1 } : book > 1 ? { book: book - 1, chapter: BOOKS[book - 2].chapters } : null;
  const next = nextChapter;
  const go = (to: { book: number; chapter: number }) =>
    router.replace({ pathname: '/read/[book]/[chapter]', params: { book: String(to.book), chapter: String(to.chapter) } });
  const scale = SIZE_SCALE[size];

  const header = (
    <View style={styles.header}>
      <Text style={styles.headerName}>
        {meta.name} {chapter}
      </Text>
      <Text style={styles.headerMeta}>
        Chapter {chapter} of {meta.chapters} · {verses.length} verses
      </Text>
      <View style={styles.trans}>
        <Segmented<Translation>
          value={translation}
          options={[
            { id: 'kjv', label: 'KJV' },
            { id: 'web', label: 'WEB' },
          ]}
          onChange={(t) => useApp.getState().set({ translation: t })}
        />
      </View>
    </View>
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <Pressable hitSlop={12} onPress={() => router.back()} accessibilityLabel="Back" style={styles.back}>
          <Icon name="chevron-left" size={24} color={colors.read} strokeWidth={2} />
        </Pressable>
        <Text style={styles.barTitle} numberOfLines={1}>
          {meta.name} {chapter}
        </Text>
        {accountsOn && (
          <Pressable
            hitSlop={10}
            onPress={() => router.push({ pathname: '/together', params: { book: String(book), chapter: String(chapter) } })}
            accessibilityLabel="Read this chapter together with someone"
            style={styles.barBtn}>
            <Icon name="users" size={20} color={colors.read} />
          </Pressable>
        )}
        <Pressable
          hitSlop={10}
          onPress={() => (aloud.playing ? aloud.pause() : aloud.play())}
          accessibilityLabel={aloud.playing ? 'Pause reading aloud' : 'Listen to this chapter'}
          style={styles.barBtn}>
          <Icon name="headphones" size={20} color={aloud.playing || aloud.verse ? colors.gold : colors.read} />
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={verses}
        keyExtractor={(v) => String(v.n)}
        contentContainerStyle={{ paddingBottom: insets.bottom + (aloud.verse ? 110 : 40) }}
        onViewableItemsChanged={onViewable}
        initialNumToRender={Math.max(12, target + 4)}
        onScrollToIndexFailed={(e) => {
          listRef.current?.scrollToOffset({ offset: e.averageItemLength * e.index, animated: false });
          setTimeout(() => listRef.current?.scrollToIndex({ index: e.index, viewPosition: 0.15, animated: false }), 120);
        }}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <VerseRow
            book={book}
            chapter={chapter}
            n={item.n}
            text={item.text}
            scale={scale}
            lit={item.n === highlight || item.n === aloud.verse}
            onPress={() => {
              haptic.tap();
              const on = useApp.getState().toggleSave(`ref:${book}:${chapter}:${item.n}`);
              say(on ? `Saved ${label(item.n)}. Hold a verse for more.` : `Removed ${label(item.n)} from saved.`);
            }}
            onLongPress={() => {
              haptic.medium();
              setMenu({ book, chapter, verse: item.n, text: item.text, reference: label(item.n) });
            }}
          />
        )}
        ListFooterComponent={
          <View style={styles.nav}>
            {prev ? (
              <Pressable onPress={() => go(prev)} style={styles.navBtn}>
                <Icon name="chevron-left" size={16} color={colors.gold} strokeWidth={2} />
                <Text style={styles.navText}>
                  {BOOKS[prev.book - 1].name} {prev.chapter}
                </Text>
              </Pressable>
            ) : (
              <View />
            )}
            {next ? (
              <Pressable onPress={() => go(next)} style={styles.navBtn}>
                <Text style={styles.navText}>
                  {BOOKS[next.book - 1].name} {next.chapter}
                </Text>
                <Icon name="chevron-right" size={16} color={colors.gold} strokeWidth={2} />
              </Pressable>
            ) : (
              <View />
            )}
          </View>
        }
      />

      {toast && (
        <Animated.View
          entering={FadeIn.duration(160)}
          exiting={FadeOut.duration(220)}
          pointerEvents="none"
          style={[styles.toast, { bottom: insets.bottom + (aloud.verse ? 84 : 20) }]}>
          <Text style={styles.toastText} numberOfLines={1}>
            {toast}
          </Text>
        </Animated.View>
      )}

      {aloud.verse > 0 && (
        <View style={[styles.player, { marginBottom: insets.bottom + 10 }]}>
          <Pressable
            onPress={() => (aloud.playing ? aloud.pause() : aloud.play())}
            style={styles.playBtn}
            accessibilityLabel={aloud.playing ? 'Pause' : 'Play'}>
            <Icon name={aloud.playing ? 'pause' : 'play'} size={18} color={colors.onGold} filled />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.playerTitle}>{aloud.playing ? 'Reading aloud' : 'Paused'}</Text>
            <Text style={styles.playerSub}>
              Verse {aloud.verse} of {verses.length}
            </Text>
          </View>
          <Pressable onPress={aloud.changeRate} style={styles.rate} accessibilityLabel="Change reading speed">
            <Text style={styles.rateText}>{aloud.rate}×</Text>
          </Pressable>
        </View>
      )}

      <VerseActions
        target={menu}
        onClose={() => setMenu(null)}
        onNote={(t) => openSheet('note', t)}
        onImage={(t) => openSheet('image', t)}
        onPray={(t) => openSheet('pray', t)}
      />
      <NoteSheet
        open={sheet?.kind === 'note'}
        noteKey={sheet ? `ref:${sheet.target.book}:${sheet.target.chapter}:${sheet.target.verse}` : ''}
        source={sheet?.target.reference ?? ''}
        onClose={() => setSheet(null)}
      />
      <VerseImageSheet
        open={sheet?.kind === 'image'}
        text={sheet?.target.text ?? ''}
        reference={sheet?.target.reference ?? ''}
        onClose={() => setSheet(null)}
      />
      <PrayerSheet
        open={sheet?.kind === 'pray'}
        verse={
          sheet ? { ref: `${sheet.target.book}:${sheet.target.chapter}:${sheet.target.verse}`, label: sheet.target.reference } : undefined
        }
        onClose={() => setSheet(null)}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 16 },
  back: { width: 32, height: 32, justifyContent: 'center' },
  barTitle: { flex: 1, fontFamily: fonts.uiMedium, fontSize: 15, color: colors.read },
  barBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  player: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    paddingRight: 14,
    borderRadius: 28,
    backgroundColor: colors.raised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  playBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  playerTitle: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.text },
  playerSub: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.quiet },
  rate: {
    height: 32,
    minWidth: 48,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateText: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.gold },
  // The book leads and the chapter follows, as a reader would say it; the count sits quietly beneath.
  header: { alignItems: 'center', paddingHorizontal: layout.gutter, paddingTop: 18, paddingBottom: 22 },
  headerName: { fontFamily: fonts.read, fontSize: 32, lineHeight: 40, color: colors.text },
  headerMeta: { fontFamily: fonts.ui, fontSize: 13, color: colors.quiet, marginTop: 6 },
  trans: { width: 160, marginTop: 18 },
  nav: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: layout.gutter, paddingTop: 24, gap: 10 },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.raised,
  },
  navText: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.gold },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '86%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.raised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  toastText: { fontFamily: fonts.uiMedium, fontSize: 13.5, color: colors.text },
}));
