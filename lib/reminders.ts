import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { formatRef, getPassage } from '@/lib/bible';
import { currentStreak, dayKey, useApp } from '@/lib/store';
import { verseOfTheDay } from '@/lib/votd';

/**
 * Local reminders (nothing leaves the phone):
 * - a morning verse at the time the person picked, with that day's actual verse, for the next 10 days;
 * - an evening "keep your streak" nudge at 8pm, only on days the goal isn't met yet.
 * Everything is rescheduled each time the app opens, so the verses stay fresh.
 */
const DAYS_AHEAD = 10;
const NUDGE_HOUR = 20;
const supported = Platform.OS === 'ios' || Platform.OS === 'android';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** Asks once; returns whether reminders can be shown. */
export async function allowReminders(): Promise<boolean> {
  if (!supported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daily', { name: 'Daily verse', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return asked.granted;
}

export async function scheduleReminders() {
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const s = useApp.getState();
  if (!s.reminders.on) return;
  const perms = await Notifications.getPermissionsAsync();
  if (!perms.granted) return;

  const now = new Date();
  const goalDoneToday = s.lastActiveDay === dayKey(now);
  const streak = currentStreak(s);

  for (let i = 0; i < DAYS_AHEAD; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);

    const morning = new Date(day);
    morning.setHours(s.reminders.hour, s.reminders.minute, 0, 0);
    if (morning > now) {
      const ref = verseOfTheDay(day);
      const text = getPassage(s.translation, ref);
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Your verse for today',
          body: `${text.length > 170 ? text.slice(0, 167).trimEnd() + '…' : text} (${formatRef(ref)})`,
          data: { url: `/read/${ref.book}/${ref.chapter}?verse=${ref.verseStart}` },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: morning, channelId: 'daily' },
      });
    }

    if (s.reminders.streakNudge && !(i === 0 && goalDoneToday)) {
      const evening = new Date(day);
      evening.setHours(NUDGE_HOUR, 0, 0, 0);
      if (evening > now) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'A few minutes with God',
            body: 'A few verses before the day ends. Your daily reading is waiting.',
            data: { url: '/' },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: evening, channelId: 'daily' },
        });
      }
    }
  }
}

/** Keeps reminders fresh (on open, when settings change, when today's goal is met) and opens the right screen on tap. */
export function useReminders(ready: boolean, open: (url: string) => void) {
  const on = useApp((s) => s.reminders.on);
  const hour = useApp((s) => s.reminders.hour);
  const minute = useApp((s) => s.reminders.minute);
  const nudge = useApp((s) => s.reminders.streakNudge);
  const doneDay = useApp((s) => s.lastActiveDay);
  const translation = useApp((s) => s.translation);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  });

  useEffect(() => {
    if (ready) scheduleReminders().catch((e) => console.warn('[reminders]', e));
  }, [ready, on, hour, minute, nudge, doneDay, translation]);

  useEffect(() => {
    if (!supported || !ready) return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (typeof url === 'string') openRef.current(url);
    });
    return () => sub.remove();
  }, [ready]);
}
