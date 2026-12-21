import { BOOKS, getChapter, type Translation } from '@/lib/bible';

export type Topic = 'peace' | 'trust' | 'hope' | 'love' | 'forgiveness' | 'guidance' | 'strength' | 'gratitude';

export const TOPICS: readonly { id: Topic; label: string }[] = [
  { id: 'peace', label: 'Peace' },
  { id: 'trust', label: 'Trust' },
  { id: 'hope', label: 'Hope' },
  { id: 'love', label: 'Love' },
  { id: 'forgiveness', label: 'Forgiveness' },
  { id: 'guidance', label: 'Guidance' },
  { id: 'strength', label: 'Strength' },
  { id: 'gratitude', label: 'Gratitude' },
];

export const topicLabel = (t: Topic) => TOPICS.find((x) => x.id === t)?.label ?? t;

/** A run of verses in one chapter. `key` is the verse set brighter than the rest (hand-picked). */
export type Passage = {
  id: string;
  book: number;
  chapter: number;
  from: number;
  to: number;
  key: number;
  topics: readonly Topic[];
  /** Who is speaking, when it is a person. */
  speaker?: string;
};

export type Prayer = Passage & { title: string; when: string };

export type DivineName = {
  id: string;
  name: string;
  /** Hebrew or Greek original, shown small beside how to say it. */
  original: string;
  /** How to say it, in plain syllables. */
  say: string;
  meaning: string;
  reflection: string;
  ref: string;
  topics: readonly Topic[];
};

const p = (id: string, book: number, chapter: number, from: number, to: number, key: number, topics: Topic[], speaker?: string): Passage => ({
  id, book, chapter, from, to, key, topics, speaker,
});

export const PASSAGES: readonly Passage[] = [
  p('john-3-16', 43, 3, 16, 17, 16, ['love', 'hope'], 'Jesus'),
  p('ps-23', 19, 23, 1, 6, 4, ['peace', 'trust'], 'David'),
  p('prov-3-5', 20, 3, 5, 6, 5, ['trust', 'guidance']),
  p('phil-4-6', 50, 4, 6, 7, 7, ['peace', 'trust'], 'Paul'),
  p('isa-41-10', 23, 41, 10, 10, 10, ['strength', 'peace']),
  p('jer-29-11', 24, 29, 11, 13, 11, ['hope', 'guidance']),
  p('rom-8-28', 45, 8, 28, 28, 28, ['trust', 'hope'], 'Paul'),
  p('rom-8-38', 45, 8, 38, 39, 39, ['love', 'hope'], 'Paul'),
  p('matt-11-28', 40, 11, 28, 30, 28, ['peace', 'strength'], 'Jesus'),
  p('josh-1-9', 6, 1, 9, 9, 9, ['strength', 'trust']),
  p('isa-40-31', 23, 40, 28, 31, 31, ['strength', 'hope']),
  p('ps-46', 19, 46, 1, 3, 1, ['strength', 'peace']),
  p('lam-3-22', 25, 3, 22, 24, 23, ['hope', 'forgiveness']),
  p('1john-1-9', 62, 1, 9, 9, 9, ['forgiveness'], 'John'),
  p('ps-103-8', 19, 103, 8, 12, 12, ['forgiveness', 'love'], 'David'),
  p('isa-1-18', 23, 1, 18, 18, 18, ['forgiveness']),
  p('mic-6-8', 33, 6, 8, 8, 8, ['guidance']),
  p('ps-119-105', 19, 119, 105, 105, 105, ['guidance']),
  p('1cor-13-4', 46, 13, 4, 7, 4, ['love'], 'Paul'),
  p('1john-4-18', 62, 4, 16, 19, 18, ['love', 'peace'], 'John'),
  p('john-14-27', 43, 14, 27, 27, 27, ['peace'], 'Jesus'),
  p('john-16-33', 43, 16, 33, 33, 33, ['peace', 'strength'], 'Jesus'),
  p('2cor-12-9', 47, 12, 9, 10, 9, ['strength'], 'Paul'),
  p('phil-4-13', 50, 4, 11, 13, 13, ['strength', 'gratitude'], 'Paul'),
  p('1thess-5-16', 52, 5, 16, 18, 18, ['gratitude'], 'Paul'),
  p('ps-100', 19, 100, 1, 5, 4, ['gratitude']),
  p('ps-118-24', 19, 118, 24, 24, 24, ['gratitude']),
  p('james-1-5', 59, 1, 5, 5, 5, ['guidance'], 'James'),
  p('matt-6-33', 40, 6, 31, 34, 33, ['trust', 'peace'], 'Jesus'),
  p('ps-34-18', 19, 34, 17, 18, 18, ['hope', 'peace'], 'David'),
  p('rev-21-4', 66, 21, 3, 4, 4, ['hope']),
  p('isa-43-2', 23, 43, 1, 2, 2, ['trust', 'strength']),
  p('ps-27-1', 19, 27, 1, 1, 1, ['strength', 'trust'], 'David'),
  p('heb-11-1', 58, 11, 1, 1, 1, ['trust', 'hope']),
  p('rom-12-2', 45, 12, 2, 2, 2, ['guidance'], 'Paul'),
  p('gal-5-22', 48, 5, 22, 23, 22, ['love', 'peace'], 'Paul'),
  p('eph-2-8', 49, 2, 8, 10, 8, ['forgiveness', 'gratitude'], 'Paul'),
  p('col-3-12', 51, 3, 12, 14, 13, ['forgiveness', 'love'], 'Paul'),
  p('ps-139-14', 19, 139, 13, 14, 14, ['gratitude', 'love'], 'David'),
  p('zeph-3-17', 36, 3, 17, 17, 17, ['love', 'hope']),
  p('matt-5-3', 40, 5, 3, 9, 9, ['peace', 'hope'], 'Jesus'),
  p('ps-121', 19, 121, 1, 4, 2, ['trust', 'strength']),
];

const pr = (id: string, title: string, when: string, book: number, chapter: number, from: number, to: number, key: number, topics: Topic[], speaker?: string): Prayer => ({
  ...p(id, book, chapter, from, to, key, topics, speaker), title, when,
});

export const PRAYERS: readonly Prayer[] = [
  pr('lords-prayer', 'The Lord’s Prayer', 'Jesus taught his disciples to pray this way.', 40, 6, 9, 13, 10, ['guidance', 'forgiveness'], 'Jesus'),
  pr('blessing', 'The Priestly Blessing', 'For blessing someone you love, or yourself, at the start of the day.', 4, 6, 24, 26, 26, ['peace']),
  pr('clean-heart', 'A Clean Heart', 'For coming back after you’ve fallen short.', 19, 51, 10, 12, 10, ['forgiveness'], 'David'),
  pr('meditation', 'Words and Thoughts', 'Before you speak, or when your mind is restless.', 19, 19, 14, 14, 14, ['guidance', 'peace'], 'David'),
  pr('search-me', 'Search Me', 'For honesty with God about what’s inside.', 19, 139, 23, 24, 23, ['guidance', 'forgiveness'], 'David'),
  pr('numbered-days', 'Number Our Days', 'For wisdom in how you spend your time.', 19, 90, 12, 12, 12, ['guidance']),
  pr('gethsemane', 'Not My Will', 'When you have to surrender something hard.', 40, 26, 39, 39, 39, ['trust', 'strength'], 'Jesus'),
  pr('tax-collector', 'Have Mercy', 'The shortest prayer Jesus praised.', 42, 18, 13, 13, 13, ['forgiveness'], 'A tax collector'),
  pr('pauls-prayer', 'Rooted in Love', 'Paul’s prayer for strength and love.', 49, 3, 16, 19, 18, ['love', 'strength'], 'Paul'),
  pr('jabez', 'The Prayer of Jabez', 'For asking boldly for God’s blessing.', 13, 4, 10, 10, 10, ['hope']),
  pr('help-unbelief', 'Help My Unbelief', 'When faith and doubt are both there.', 41, 9, 24, 24, 24, ['trust'], 'A father'),
];

export const NAMES: readonly DivineName[] = [
  { id: 'el-shaddai', name: 'El Shaddai', original: 'אֵל שַׁדַּי', say: 'el shad-DIE', meaning: 'God Almighty', reflection: 'Nothing you carry today is too heavy for him.', ref: 'Genesis 17:1', topics: ['strength', 'trust'] },
  { id: 'jehovah-jireh', name: 'Jehovah Jireh', original: 'יְהוָה יִרְאֶה', say: 'yeh-ho-VAH YEER-eh', meaning: 'The LORD will provide', reflection: 'Abraham named the mountain after what God did there. What has he provided for you?', ref: 'Genesis 22:14', topics: ['trust', 'gratitude'] },
  { id: 'jehovah-rapha', name: 'Jehovah Rapha', original: 'יְהוָה רֹפְאֶךָ', say: 'yeh-ho-VAH rah-FAH', meaning: 'The LORD who heals you', reflection: 'Bring him the wound you haven’t told anyone about.', ref: 'Exodus 15:26', topics: ['hope', 'peace'] },
  { id: 'jehovah-nissi', name: 'Jehovah Nissi', original: 'יְהוָה נִסִּי', say: 'yeh-ho-VAH nis-SEE', meaning: 'The LORD is my banner', reflection: 'The battle was won while Moses’ hands were lifted up.', ref: 'Exodus 17:15', topics: ['strength'] },
  { id: 'jehovah-shalom', name: 'Jehovah Shalom', original: 'יְהוָה שָׁלוֹם', say: 'yeh-ho-VAH shah-LOME', meaning: 'The LORD is peace', reflection: 'Gideon built an altar to peace while he was still afraid.', ref: 'Judges 6:24', topics: ['peace'] },
  { id: 'jehovah-raah', name: 'Jehovah Raah', original: 'יְהוָה רֹעִי', say: 'yeh-ho-VAH rah-AH', meaning: 'The LORD is my shepherd', reflection: 'A shepherd doesn’t lose count of one sheep.', ref: 'Psalm 23:1', topics: ['peace', 'guidance'] },
  { id: 'el-roi', name: 'El Roi', original: 'אֵל רֳאִי', say: 'el ro-EE', meaning: 'The God who sees me', reflection: 'Hagar, alone in the desert, was the one who gave God this name.', ref: 'Genesis 16:13', topics: ['hope', 'love'] },
  { id: 'elohim', name: 'Elohim', original: 'אֱלֹהִים', say: 'el-o-HEEM', meaning: 'God, the Creator', reflection: 'The first name in the Bible belongs to the one who made everything.', ref: 'Genesis 1:1', topics: ['gratitude'] },
  { id: 'el-olam', name: 'El Olam', original: 'אֵל עוֹלָם', say: 'el o-LAHM', meaning: 'The Everlasting God', reflection: 'He was there before your worry began, and will be there after it ends.', ref: 'Genesis 21:33', topics: ['trust', 'hope'] },
  { id: 'jehovah-tsidkenu', name: 'Jehovah Tsidkenu', original: 'יְהוָה צִדְקֵנוּ', say: 'yeh-ho-VAH tsid-KAY-noo', meaning: 'The LORD our righteousness', reflection: 'What you couldn’t earn, he gives.', ref: 'Jeremiah 23:6', topics: ['forgiveness'] },
  { id: 'immanuel', name: 'Immanuel', original: 'עִמָּנוּאֵל', say: 'im-MAN-u-el', meaning: 'God with us', reflection: 'Not God watching from far away. God with you, here.', ref: 'Isaiah 7:14', topics: ['love', 'peace'] },
  { id: 'abba', name: 'Abba', original: 'Ἀββᾶ', say: 'AB-bah', meaning: 'Father', reflection: 'The word a child uses. You can speak to him like that.', ref: 'Romans 8:15', topics: ['love'] },
  { id: 'alpha-omega', name: 'Alpha and Omega', original: 'Α · Ω', say: 'AL-fah, o-MAY-gah', meaning: 'The Beginning and the End', reflection: 'Your story is held from its first page to its last.', ref: 'Revelation 22:13', topics: ['hope', 'trust'] },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

export type ContentKind = 'verse' | 'prayer' | 'name' | 'story';

export const contentKey = (kind: ContentKind, id: string) => `${kind}:${id}`;

export function passageRef(x: Pick<Passage, 'book' | 'chapter' | 'from' | 'to'>) {
  const name = BOOKS[x.book - 1]?.name ?? '';
  return `${name} ${x.chapter}:${x.from}${x.to !== x.from ? `–${x.to}` : ''}`;
}

export type Verse = { n: number; text: string };

export function passageVerses(x: Passage, t: Translation): Verse[] {
  const ch = getChapter(t, x.book, x.chapter);
  const out: Verse[] = [];
  for (let n = x.from; n <= x.to; n++) out.push({ n, text: ch[n - 1] ?? '' });
  return out;
}

export const passageText = (x: Passage, t: Translation) => passageVerses(x, t).map((v) => v.text).join(' ');
export const keyText = (x: Passage, t: Translation) => getChapter(t, x.book, x.chapter)[x.key - 1] ?? '';

/** Finds the content for a saved "<kind>:<id>" key. */
export function lookup(key: string) {
  const i = key.indexOf(':');
  const kind = key.slice(0, i) as ContentKind;
  const id = key.slice(i + 1);
  if (kind === 'verse') return { kind, item: PASSAGES.find((x) => x.id === id) } as const;
  if (kind === 'prayer') return { kind, item: PRAYERS.find((x) => x.id === id) } as const;
  if (kind === 'name') return { kind, item: NAMES.find((x) => x.id === id) } as const;
  return { kind: 'story', id } as const;
}
