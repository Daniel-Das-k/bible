import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardFooter } from '@/components/action-row';
import { CardFrame } from '@/components/card-frame';
import { PagedVerseCard, versePages } from '@/components/cards/verse-card';
import { CardBody, footerLabel, itemFromKey, sourceOf } from '@/components/feed-card';
import { NoteSheet } from '@/components/note-sheet';
import { PageBars } from '@/components/reading';
import { CloseButton } from '@/components/ui';
import { PASSAGES, passageRef, passageText } from '@/data/content';
import { haptic } from '@/lib/feedback';
import { useApp } from '@/lib/store';
import { HEADER_HEIGHT } from '@/theme/layout';
import { PaletteOverride, useFeedColors } from '@/theme/theme';

/**
 * A saved card, full screen, the way it looked in the feed, so in the feed's colours: a card style's world is dark in
 * both themes, and the close button sits on its scene.
 */
export default function SavedCardScreen() {
  return (
    <PaletteOverride.Provider value={useFeedColors()}>
      <SavedCard />
    </PaletteOverride.Provider>
  );
}

function SavedCard() {
  const insets = useSafeAreaInsets();
  const { key } = useLocalSearchParams<{ key: string }>();
  const item = itemFromKey(key);
  const [height, setHeight] = useState(0);
  const [page, setPage] = useState(0);
  const [noteOpen, setNoteOpen] = useState(false);
  const liked = useApp((s) => !!s.liked[key]);
  const saved = useApp((s) => !!s.saved[key]);
  const noted = useApp((s) => !!s.notes[key]);
  const translation = useApp((s) => s.translation);
  const size = useApp((s) => s.textSize);
  if (!item) return null;

  const passage = item.kind === 'verse' ? PASSAGES.find((p) => p.id === item.id) : undefined;
  const pages = passage ? versePages(passage) : [];
  const contentTop = insets.top + HEADER_HEIGHT + 16;
  const contentBottom = insets.bottom + 90;
  const { toggleLike, toggleSave, like } = useApp.getState();

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 && (
        <CardFrame
          height={height}
          contentTop={contentTop}
          contentBottom={contentBottom}
          seed={key}
          onDoubleTap={() => {
            like(key, item.topics);
            haptic.medium();
          }}
          onSingleTap={
            pages.length
              ? (side) => {
                  const next = side === 'next' ? page + 1 : page - 1;
                  if (next < 0 || next >= pages.length) return;
                  haptic.tap();
                  setPage(next);
                }
              : undefined
          }
          overlay={
            <>
              {pages.length > 0 && <PageBars count={pages.length} index={page} top={contentTop - 6} />}
              <CardFooter
                label={footerLabel(item, 'short')}
                onSource={sourceOf(item)}
                bottom={insets.bottom + 20}
                actions={{
                  liked,
                  saved,
                  noted,
                  onLike: () => (toggleLike(key, item.topics) ? haptic.medium() : haptic.tap()),
                  onSave: () => (toggleSave(key, item.topics) ? haptic.medium() : haptic.tap()),
                  onNote: () => setNoteOpen(true),
                  onShare: () =>
                    Share.share({ message: passage ? `“${passageText(passage, translation)}” (${passageRef(passage)})` : footerLabel(item) }),
                }}
              />
              <NoteSheet open={noteOpen} noteKey={key} source={footerLabel(item)} onClose={() => setNoteOpen(false)} />
            </>
          }>
          {passage && pages.length ? (
            <PagedVerseCard passage={passage} translation={translation} size={size} pages={pages} page={page} />
          ) : (
            <CardBody item={item} />
          )}
        </CardFrame>
      )}
      <CloseButton style={{ position: 'absolute', top: insets.top + 4, right: 16 }} />
    </View>
  );
}
