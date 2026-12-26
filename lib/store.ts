import 'expo-sqlite/localStorage/install';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Topic } from '@/data/content';
import type { Mood } from '@/data/moods';
import type { CardStyleId } from '@/data/styles';
import type { Translation } from '@/lib/bible';
import { useCelebration } from '@/lib/celebration';
import { supabase } from '@/lib/supabase';
import type { AppearancePref } from '@/theme/theme';

export type TextSize = 's' | 'm' | 'l';
export const DAILY_GOALS = [5, 10, 20] as const;

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const isToday = (key: string | null) => key === dayKey();

type Note = { text: string; at: number };

export type HighlightColor = 'gold' | 'green' | 'blue' | 'rose';
export const HIGHLIGHT_COLORS: HighlightColor[] = ['gold', 'green', 'blue', 'rose'];
type Highlight = { color: HighlightColor; at: number };

/** A prayer in the journal. `ref` is an optional 'book:chapter:verse'. */
export type Prayer = {
  id: string;
  text: string;
  ref?: string;
  created: number;
  at: number;
  answered?: number;
};

export type Reminders = {
  on: boolean;
  hour: number;
  minute: number;
  streakNudge: boolean;
};

/**
 * A pending write to Supabase. Ops are keyed by row, so a newer change to the same
 * row replaces an older one that hasn't been sent yet (e.g. like → unlike while offline).
 */
type Op = {
  table: 'likes' | 'saves' | 'notes' | 'highlights' | 'journal' | 'progress';
  kind: 'upsert' | 'delete';
  row: Record<string, unknown>;
};

type State = {
  // Settings
  appearance: AppearancePref;
  /** The look of the feed's cards (data/styles.ts). */
  cardStyle: CardStyleId;
  haptics: boolean;
  translation: Translation;
  textSize: TextSize;
  dailyGoal: number;

  // Personal data. Keys are "<kind>:<id>" (see data/content.ts); values are timestamps.
  liked: Record<string, number>;
  saved: Record<string, number>;
  notes: Record<string, Note>;
  /** Keyed by 'book:chapter:verse'. */
  highlights: Record<string, Highlight>;
  journal: Record<string, Prayer>;

  // Feed state
  affinity: Partial<Record<Topic, number>>;
  mood: { day: string; mood: Mood } | null;
  day: string;
  viewedToday: number;
  activeDays: string[];
  lastActiveDay: string | null;
  hintSeen: boolean;
  /** The reader has turned a page inside a card once, so the tap hint can go. */
  tapSeen: boolean;
  seenNames: Record<string, true>;
  totals: {
    amen: number;
    quizAnswered: number;
    quizCorrect: number;
    storiesWatched: number;
  };

  /** First-run questions answered. */
  onboarded: boolean;
  /** Scarlet Thread Plus: every episode, every season. Set from the store's entitlement. */
  plus: boolean;

  // Places to come back to
  lastRead: { book: number; chapter: number; verse: number } | null;
  /** Where read-aloud stopped, so listening resumes at the exact verse. */
  lastListen: { book: number; chapter: number; verse: number } | null;
  lastReelIndex: number;
  /** Scarlet Thread episodes watched (id → when). The feed offers the next unwatched one. */
  watched: Record<string, number>;
  /** The day the "goal reached" card was last shown, so it shows once a day. */
  goalShown: string | null;

  reminders: Reminders;
  /** People blocked in Read together (user id → name). Their chat and reactions are hidden. */
  blocked: Record<string, string>;

  userId: string | null;
  outbox: Record<string, Op>;

  set: (patch: Partial<State>) => void;
  touchDay: () => void;
  recordView: () => void;
  nudge: (topics: readonly Topic[], by: number) => void;
  setMood: (mood: Mood) => void;
  toggleLike: (key: string, topics?: readonly Topic[]) => boolean;
  like: (key: string, topics?: readonly Topic[]) => void;
  toggleSave: (key: string, topics?: readonly Topic[]) => boolean;
  setNote: (key: string, text: string) => void;
  setHighlight: (ref: string, color: HighlightColor | null) => void;
  addPrayer: (text: string, ref?: string) => string;
  editPrayer: (id: string, text: string) => void;
  toggleAnswered: (id: string) => void;
  deletePrayer: (id: string) => void;
  pushProgress: () => void;
  flush: () => Promise<void>;
  sayAmen: () => void;
  answerQuiz: (correct: boolean) => void;
  seeName: (id: string) => void;
  markWatched: (id: string) => void;
  syncFromRemote: (userId: string) => Promise<void>;
  clearUser: () => void;
};

const iso = (t: number) => new Date(t).toISOString();

/** The row key an op is stored under, so later changes to the same row replace it. */
const opKey = (table: Op['table'], id: string) => `${table}|${id}`;

function progressData(s: Pick<State, 'activeDays' | 'lastActiveDay' | 'totals' | 'lastRead' | 'dailyGoal'>) {
  return {
    activeDays: s.activeDays,
    lastActiveDay: s.lastActiveDay,
    totals: s.totals,
    lastRead: s.lastRead,
    dailyGoal: s.dailyGoal,
  };
}

/** Errors with a Postgres/PostgREST code are permanent (bad row, RLS); anything else is treated as offline. */
const isPermanent = (e: { code?: string }) => !!e.code && !e.code.startsWith('08');

let flushing: Promise<void> | null = null;
let flushTimer: ReturnType<typeof setTimeout> | undefined;

const without = <T>(rec: Record<string, T>, key: string) => {
  const next = { ...rec };
  delete next[key];
  return next;
};

export const useApp = create<State>()(
  persist(
    (set, get) => {
      const store: State = {
        appearance: 'light',
        cardStyle: 'glow',
        haptics: true,
        translation: 'kjv',
        textSize: 'm',
        dailyGoal: 10,
        liked: {},
        saved: {},
        notes: {},
        highlights: {},
        journal: {},
        affinity: {},
        mood: null,
        day: dayKey(),
        viewedToday: 0,
        activeDays: [],
        lastActiveDay: null,
        hintSeen: false,
        tapSeen: false,
        seenNames: {},
        totals: { amen: 0, quizAnswered: 0, quizCorrect: 0, storiesWatched: 0 },
        onboarded: false,
        plus: false,
        lastRead: null,
        lastListen: null,
        lastReelIndex: 0,
        watched: {},
        goalShown: null,
        reminders: { on: false, hour: 8, minute: 0, streakNudge: true },
        blocked: {},
        userId: null,
        outbox: {},

        set: (patch) => set(patch),

        touchDay: () => {
          const today = dayKey();
          if (get().day !== today) set({ day: today, viewedToday: 0 });
        },

        recordView: () => {
          get().touchDay();
          const viewed = get().viewedToday + 1;
          const patch: Partial<State> = { viewedToday: viewed };
          const today = dayKey();
          if (viewed >= get().dailyGoal && get().lastActiveDay !== today) {
            patch.lastActiveDay = today;
            patch.activeDays = [...get().activeDays.filter((d) => d !== today), today].slice(-60);
          }
          set(patch);
          if (patch.lastActiveDay) {
            get().pushProgress();
            useCelebration.setState({ streak: Math.max(1, currentStreak(get())) });
          }
        },

        nudge: (topics, by) => {
          const affinity = { ...get().affinity };
          for (const t of topics) affinity[t] = Math.max(0, Math.min(30, (affinity[t] ?? 0) + by));
          set({ affinity });
        },

        setMood: (mood) => set({ mood: { day: dayKey(), mood } }),

        toggleLike: (key, topics = []) => {
          const on = !get().liked[key];
          set({
            liked: on ? { ...get().liked, [key]: Date.now() } : without(get().liked, key),
          });
          if (on) get().nudge(topics, 2);
          queue('likes', key, on ? 'upsert' : 'delete', { reel_id: key });
          return on;
        },
        like: (key, topics) => {
          if (!get().liked[key]) get().toggleLike(key, topics);
        },

        toggleSave: (key, topics = []) => {
          const on = !get().saved[key];
          set({
            saved: on ? { ...get().saved, [key]: Date.now() } : without(get().saved, key),
          });
          if (on) get().nudge(topics, 3);
          queue('saves', key, on ? 'upsert' : 'delete', {
            kind: 'card',
            item_id: key,
          });
          return on;
        },

        setNote: (key, text) => {
          const t = text.trim();
          const at = Date.now();
          set({
            notes: t ? { ...get().notes, [key]: { text: t, at } } : without(get().notes, key),
          });
          queue('notes', key, t ? 'upsert' : 'delete', t ? { key, text: t, updated_at: iso(at) } : { key });
        },

        setHighlight: (ref, color) => {
          const at = Date.now();
          set({
            highlights: color ? { ...get().highlights, [ref]: { color, at } } : without(get().highlights, ref),
          });
          queue('highlights', ref, color ? 'upsert' : 'delete', color ? { ref, color, updated_at: iso(at) } : { ref });
        },

        addPrayer: (text, ref) => {
          const now = Date.now();
          const id = `${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`;
          writePrayer({ id, text: text.trim(), ref, created: now, at: now });
          return id;
        },
        editPrayer: (id, text) => {
          const p = get().journal[id];
          if (p && text.trim()) writePrayer({ ...p, text: text.trim(), at: Date.now() });
        },
        toggleAnswered: (id) => {
          const p = get().journal[id];
          if (p)
            writePrayer({
              ...p,
              answered: p.answered ? undefined : Date.now(),
              at: Date.now(),
            });
        },
        deletePrayer: (id) => {
          set({ journal: without(get().journal, id) });
          queue('journal', id, 'delete', { id });
        },

        sayAmen: () => {
          set({ totals: { ...get().totals, amen: get().totals.amen + 1 } });
          get().pushProgress();
        },
        answerQuiz: (correct) => {
          set({
            totals: {
              ...get().totals,
              quizAnswered: get().totals.quizAnswered + 1,
              quizCorrect: get().totals.quizCorrect + (correct ? 1 : 0),
            },
          });
          get().pushProgress();
        },
        seeName: (id) => {
          if (!get().seenNames[id]) set({ seenNames: { ...get().seenNames, [id]: true } });
        },
        markWatched: (id) => {
          if (get().watched[id]) return;
          set({ watched: { ...get().watched, [id]: Date.now() }, totals: { ...get().totals, storiesWatched: get().totals.storiesWatched + 1 } });
          get().pushProgress();
        },

        pushProgress: () =>
          queue('progress', 'me', 'upsert', {
            data: progressData(get()),
            updated_at: iso(Date.now()),
          }),

        /** Sends pending writes in order. Offline failures stay queued; permanent ones are dropped. */
        flush: () => {
          if (flushing) return flushing;
          flushing = (async () => {
            const client = supabase;
            const userId = get().userId;
            if (!client || !userId) return;
            for (const [k, op] of Object.entries(get().outbox)) {
              if (op.row.user_id !== userId) {
                // Written by an account that has since signed out.
                set({ outbox: without(get().outbox, k) });
                continue;
              }
              const conflict = {
                likes: 'user_id,reel_id',
                saves: 'user_id,kind,item_id',
                notes: 'user_id,key',
                highlights: 'user_id,ref',
                journal: 'user_id,id',
                progress: 'user_id',
              }[op.table];
              const { error } =
                op.kind === 'upsert'
                  ? await client.from(op.table).upsert(op.row, { onConflict: conflict })
                  : await client.from(op.table).delete().match(op.row);
              if (error && !isPermanent(error)) return; // offline: try again later
              if (error) console.warn(`[sync] ${op.table}:`, error.message);
              // Only remove it if it wasn't replaced by a newer change while we were sending.
              if (get().outbox[k] === op) set({ outbox: without(get().outbox, k) });
            }
          })().finally(() => {
            flushing = null;
          });
          return flushing;
        },

        syncFromRemote: async (userId) => {
          set({ userId });
          const client = supabase;
          if (!client) return;
          const [likes, saves, notes, highlights, journal, progress] = await Promise.all([
            client.from('likes').select('reel_id,created_at'),
            client.from('saves').select('item_id,created_at'),
            client.from('notes').select('key,text,updated_at'),
            client.from('highlights').select('ref,color,updated_at'),
            client.from('journal').select('id,text,ref,answered_at,created_at,updated_at'),
            client.from('progress').select('data').maybeSingle(),
          ]);
          const failed = [likes, saves, notes, highlights, journal, progress].find((r) => r.error);
          if (failed) {
            console.warn('[sync] pull failed:', failed.error?.message);
            return;
          }
          const t = (x: unknown) => Date.parse(x as string);
          const s = get();

          // Likes and saves: union. Anything only on this device gets sent up.
          const rLiked = Object.fromEntries(likes.data!.map((r) => [r.reel_id as string, t(r.created_at)]));
          const rSaved = Object.fromEntries(saves.data!.map((r) => [r.item_id as string, t(r.created_at)]));
          for (const k of Object.keys(s.liked)) if (!rLiked[k]) queue('likes', k, 'upsert', { reel_id: k });
          for (const k of Object.keys(s.saved)) if (!rSaved[k]) queue('saves', k, 'upsert', { kind: 'card', item_id: k });

          // Notes, highlights, prayers: newest version of each wins.
          const mNotes = { ...s.notes };
          for (const r of notes.data!) {
            const at = t(r.updated_at);
            if (!mNotes[r.key] || mNotes[r.key].at < at) mNotes[r.key] = { text: r.text, at };
          }
          for (const [k, n] of Object.entries(s.notes))
            if (!notes.data!.some((r) => r.key === k && t(r.updated_at) >= n.at))
              queue('notes', k, 'upsert', {
                key: k,
                text: n.text,
                updated_at: iso(n.at),
              });

          const mHigh = { ...s.highlights };
          for (const r of highlights.data!) {
            const at = t(r.updated_at);
            if (!mHigh[r.ref] || mHigh[r.ref].at < at) mHigh[r.ref] = { color: r.color as HighlightColor, at };
          }
          for (const [k, h] of Object.entries(s.highlights))
            if (!highlights.data!.some((r) => r.ref === k && t(r.updated_at) >= h.at))
              queue('highlights', k, 'upsert', {
                ref: k,
                color: h.color,
                updated_at: iso(h.at),
              });

          const mJournal = { ...s.journal };
          for (const r of journal.data!) {
            const at = t(r.updated_at);
            if (!mJournal[r.id] || mJournal[r.id].at < at)
              mJournal[r.id] = {
                id: r.id,
                text: r.text,
                ref: r.ref ?? undefined,
                created: t(r.created_at),
                at,
                answered: r.answered_at ? t(r.answered_at) : undefined,
              };
          }
          for (const p of Object.values(s.journal))
            if (!journal.data!.some((r) => r.id === p.id && t(r.updated_at) >= p.at)) queue('journal', p.id, 'upsert', prayerRow(p));

          // Progress: keep the best of both.
          const rp = (progress.data?.data ?? {}) as Partial<ReturnType<typeof progressData>>;
          const totals = { ...s.totals };
          for (const k of Object.keys(totals) as (keyof State['totals'])[]) totals[k] = Math.max(totals[k], rp.totals?.[k] ?? 0);
          const activeDays = [...new Set([...(rp.activeDays ?? []), ...s.activeDays])].sort().slice(-60);
          const lastActiveDay = [s.lastActiveDay, rp.lastActiveDay ?? null].filter(Boolean).sort().pop() ?? null;

          set({
            liked: { ...rLiked, ...s.liked },
            saved: { ...rSaved, ...s.saved },
            notes: mNotes,
            highlights: mHigh,
            journal: mJournal,
            totals,
            activeDays,
            lastActiveDay,
            lastRead: s.lastRead ?? rp.lastRead ?? null,
          });
          get().pushProgress();
        },

        clearUser: () =>
          set({
            userId: null,
            liked: {},
            saved: {},
            notes: {},
            highlights: {},
            journal: {},
            outbox: {},
          }),
      };

      function writePrayer(p: Prayer) {
        set({ journal: { ...get().journal, [p.id]: p } });
        queue('journal', p.id, 'upsert', prayerRow(p));
      }

      /** Queue a write for the signed-in user (signed out, nothing is queued: it's pushed on sign-in). */
      function queue(table: Op['table'], id: string, kind: Op['kind'], row: Record<string, unknown>) {
        const userId = get().userId;
        if (!supabase || !userId) return;
        set({
          outbox: {
            ...get().outbox,
            [opKey(table, id)]: {
              table,
              kind,
              row: { user_id: userId, ...row },
            },
          },
        });
        // Batch quick bursts (several likes in a row) into one send.
        clearTimeout(flushTimer);
        flushTimer = setTimeout(() => get().flush(), 800);
      }

      return store;
    },
    {
      name: 'bible-app',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')) as Partial<State>,
    },
  ),
);

const prayerRow = (p: Prayer) => ({
  id: p.id,
  text: p.text,
  ref: p.ref ?? null,
  answered_at: p.answered ? iso(p.answered) : null,
  created_at: iso(p.created),
  updated_at: iso(p.at),
});

/** Send pending writes whenever the app comes back to the foreground, and save progress when it leaves. */
let lifecycleStarted = false;
export function startSyncLifecycle() {
  if (lifecycleStarted) return;
  lifecycleStarted = true;
  AppState.addEventListener('change', (state) => {
    const app = useApp.getState();
    if (!app.userId) return;
    if (state === 'active') app.flush();
    else if (state === 'background') app.pushProgress();
  });
}

export const moodToday = (s: Pick<State, 'mood'>) => (s.mood && isToday(s.mood.day) ? s.mood.mood : null);

/**
 * Days in a row that met the daily goal, counting back from today (or yesterday, if today isn't done yet).
 * One missed day is forgiven per streak: life happens, and a 200-day streak shouldn't die to a time zone.
 */
export function currentStreak(s: Pick<State, 'activeDays'>) {
  const days = new Set(s.activeDays);
  const has = (d: Date) => days.has(dayKey(d));
  const d = new Date();
  if (!has(d)) d.setDate(d.getDate() - 1);
  let n = 0;
  let forgiven = false;
  for (;;) {
    if (has(d)) {
      n++;
      d.setDate(d.getDate() - 1);
      continue;
    }
    const before = new Date(d);
    before.setDate(before.getDate() - 1);
    if (!forgiven && n > 0 && has(before)) {
      forgiven = true;
      d.setDate(d.getDate() - 1);
      continue;
    }
    break;
  }
  return n;
}
