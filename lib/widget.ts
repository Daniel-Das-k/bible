import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

import { formatRef, getPassage } from '@/lib/bible';
import { useApp } from '@/lib/store';
import { verseOfTheDay } from '@/lib/votd';

/** Home screen widgets need the native build; Expo Go and the web have none. */
export const widgetSupported = Platform.OS === 'ios' && !isRunningInExpoGo();

/** Pushes today's verse to the home screen widget. Safe to call often; it does nothing where there is no widget. */
export function updateDailyVerseWidget() {
  if (!widgetSupported) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const widget = require('@/widgets/daily-verse').default as { updateSnapshot: (props: { text: string; reference: string }) => void };
    const ref = verseOfTheDay();
    const text = getPassage(useApp.getState().translation, ref);
    widget.updateSnapshot({ text: text.length > 180 ? text.slice(0, 177).trimEnd() + '…' : text, reference: formatRef(ref) });
  } catch (e) {
    console.warn('[widget] update failed:', e);
  }
}
