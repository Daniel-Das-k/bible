import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';

export const RATES = [0.8, 1, 1.2] as const;

type Options = {
  verses: string[];
  /** Called with the 1-based verse number as each one starts. */
  onVerse: (n: number) => void;
  /** Called after the last verse finishes (e.g. to go to the next chapter). */
  onEnd: () => void;
  /** Start reading straight away (used when continuing into the next chapter). */
  autoStart?: boolean;
  /** Verse to begin from when nothing has been read yet (resuming where you stopped). */
  startAt?: number;
};

/**
 * Reads a chapter aloud with the phone's own voice, one verse at a time so the
 * reader can follow along. Works offline. Note: iPhones in silent mode stay silent.
 */
export function useReadAloud({ verses, onVerse, onEnd, autoStart, startAt = 1 }: Options) {
  const [playing, setPlaying] = useState(false);
  const [verse, setVerse] = useState(0);
  const [rate, setRate] = useState<number>(1);
  // Latest values for the speech callbacks, which outlive renders.
  const live = useRef({ verses, onVerse, onEnd, rate, token: 0 });
  useEffect(() => {
    live.current.verses = verses;
    live.current.onVerse = onVerse;
    live.current.onEnd = onEnd;
    live.current.rate = rate;
  });

  const speakFrom = (n: number) => {
    const token = ++live.current.token;
    const list = live.current.verses;
    // Skip verses that are empty in this translation.
    while (n <= list.length && !list[n - 1]?.trim()) n++;
    if (n > list.length) {
      setPlaying(false);
      setVerse(0);
      live.current.onEnd();
      return;
    }
    setVerse(n);
    live.current.onVerse(n);
    Speech.speak(list[n - 1], {
      rate: live.current.rate,
      language: 'en-US',
      onDone: () => {
        if (live.current.token === token) speakFrom(n + 1);
      },
      onError: () => {
        if (live.current.token === token) setPlaying(false);
      },
    });
  };

  const play = (from = verse || startAt) => {
    setPlaying(true);
    Speech.stop().finally(() => speakFrom(from));
  };
  const pause = () => {
    live.current.token++;
    setPlaying(false);
    Speech.stop();
  };
  const changeRate = () => {
    const next = RATES[(RATES.indexOf(rate as (typeof RATES)[number]) + 1) % RATES.length];
    setRate(next);
    live.current.rate = next;
    if (playing) play(verse || 1);
  };

  // Continue into a new chapter if asked; always stop when leaving the screen.
  const started = useRef(false);
  useEffect(() => {
    if (autoStart && !started.current) {
      started.current = true;
      setPlaying(true);
      Speech.stop().finally(() => speakFrom(startAt));
    }
    const ref = live.current;
    return () => {
      ref.token++;
      Speech.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { playing, verse, rate, play, pause, changeRate };
}
