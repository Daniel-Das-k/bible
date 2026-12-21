import type { Topic } from './content';

export type Mood =
  | 'anxious'
  | 'sad'
  | 'lonely'
  | 'afraid'
  | 'angry'
  | 'tired'
  | 'lost'
  | 'guilty'
  | 'grateful'
  | 'joyful';

/** A verse for a feeling: a run of verses, the key verse set brighter, and one line of encouragement. */
export type MoodVerse = { book: number; chapter: number; from: number; to: number; key: number; lift: string };

export type MoodInfo = {
  id: Mood;
  label: string;
  /** "r,g,b": the feeling's colour, for its card, glow and accents. */
  rgb: string;
  /** Two or three words under the label on its card. */
  hint: string;
  /** The check-in's answer once it's picked. */
  reply: string;
  /** Opening card of the feeling's verses. */
  headline: string;
  welcome: string;
  verses: MoodVerse[];
  prayer: string;
  /** Topics the "For you" feed leans towards for the rest of the day. */
  topics: Topic[];
};

const v = (book: number, chapter: number, from: number, to: number, key: number, lift: string): MoodVerse => ({ book, chapter, from, to, key, lift });

/** Answers to "How is your heart today?": each with its own colour, verses, and a prayer. */
export const MOODS: readonly MoodInfo[] = [
  {
    id: 'anxious',
    label: 'Anxious',
    rgb: '106,154,204',
    hint: 'Find peace',
    reply: 'Here is something for an anxious heart.',
    headline: 'You don’t have to carry tomorrow today.',
    welcome: 'Take a slow breath. God already knows what’s weighing on you, and he isn’t worried about it.',
    verses: [
      v(50, 4, 6, 7, 7, 'Name each worry to him. Peace doesn’t wait for the problem to be solved.'),
      v(60, 5, 7, 7, 7, 'Give it to him: he wants it, because he cares about you.'),
      v(40, 6, 34, 34, 34, 'Today has enough. Let tomorrow wait its turn.'),
      v(23, 26, 3, 3, 3, 'Fix your mind on him, and peace follows.'),
      v(43, 14, 27, 27, 27, 'Jesus didn’t promise a calm world. He gave you his own calm.'),
    ],
    prayer: 'Lord, my thoughts are running ahead of me. I give you what I can’t control. Guard my heart and mind with your peace, and help me trust you with today. Amen.',
    topics: ['peace', 'trust'],
  },
  {
    id: 'sad',
    label: 'Sad',
    rgb: '128,128,206',
    hint: 'Be comforted',
    reply: 'Here is something for when you feel low.',
    headline: 'Your tears are not too much for God.',
    welcome: 'You don’t have to pretend to be fine here. He comes close to people who are hurting.',
    verses: [
      v(19, 34, 18, 18, 18, 'He doesn’t keep his distance from your pain. He moves toward it.'),
      v(19, 30, 5, 5, 5, 'This night is real, but it isn’t the end of the story.'),
      v(40, 5, 4, 4, 4, 'Grief isn’t weakness. Jesus calls the grieving blessed.'),
      v(19, 42, 11, 11, 11, 'It’s okay to ask your soul why it hurts, and still choose hope.'),
      v(66, 21, 4, 4, 4, 'One day every tear will be wiped away, by his own hand.'),
    ],
    prayer: 'Father, I feel heavy today. Thank you that I can bring you my sadness without hiding it. Hold me close, and let me feel your comfort. Amen.',
    topics: ['hope', 'love'],
  },
  {
    id: 'lonely',
    label: 'Lonely',
    rgb: '162,124,206',
    hint: 'You’re not alone',
    reply: 'Here is something for when you feel alone.',
    headline: 'You are seen, known, and never alone.',
    welcome: 'Even when no one else notices, God does. He has promised to stay.',
    verses: [
      v(5, 31, 6, 6, 6, 'He will not leave. Not when it’s quiet, not when it’s hard.'),
      v(40, 28, 20, 20, 20, 'Always means always, including right now.'),
      v(19, 68, 5, 6, 6, 'God makes a home for the lonely. You have a place.'),
      v(58, 13, 5, 5, 5, 'Never, and never again: that’s his promise to you.'),
      v(19, 27, 10, 10, 10, 'Even if everyone else let go, he would still hold on.'),
    ],
    prayer: 'Lord, I feel alone. Thank you that you see me and stay with me. Fill the empty places, and lead me to people who will love me well. Amen.',
    topics: ['love', 'peace'],
  },
  {
    id: 'afraid',
    label: 'Afraid',
    rgb: '78,170,160',
    hint: 'Be brave',
    reply: 'Here is something for a fearful heart.',
    headline: 'Courage isn’t the absence of fear.',
    welcome: 'Courage is knowing who walks with you. You don’t face this by yourself.',
    verses: [
      v(23, 41, 10, 10, 10, 'He holds you up. You can stand because he’s holding on.'),
      v(6, 1, 9, 9, 9, 'Wherever you’re going, he is already going with you.'),
      v(19, 56, 3, 3, 3, 'You can be afraid and trust him at the same time.'),
      v(55, 1, 7, 7, 7, 'Fear isn’t from him. Power, love, and a sound mind are.'),
      v(19, 23, 4, 4, 4, 'Even the darkest valley has a way through, with him beside you.'),
    ],
    prayer: 'God, I’m afraid. Be my light and my strength. Help me take the next step, knowing you’re with me wherever I go. Amen.',
    topics: ['strength', 'trust'],
  },
  {
    id: 'angry',
    label: 'Angry',
    rgb: '214,112,92',
    hint: 'Find calm',
    reply: 'Here is something for when you’re angry.',
    headline: 'Your feelings are real. So is his calm.',
    welcome: 'Anger tells you something matters. Bring it to God before you let it decide for you.',
    verses: [
      v(49, 4, 26, 27, 26, 'Feel it, but don’t let it take the wheel. Settle it before the day ends.'),
      v(59, 1, 19, 20, 19, 'Listen first. Speak slowly. It’s strength, not weakness.'),
      v(20, 15, 1, 1, 1, 'A gentle word can end a fight that a sharp one would start.'),
      v(19, 37, 8, 8, 8, 'Let it go: holding on to it hurts you more than them.'),
      v(51, 3, 13, 13, 13, 'Forgive the way you’ve been forgiven. It sets you free too.'),
    ],
    prayer: 'Lord, I’m angry. Help me be honest with you about it, slow to speak, and quick to listen. Calm my heart, and show me what to do next. Amen.',
    topics: ['forgiveness', 'peace'],
  },
  {
    id: 'tired',
    label: 'Tired',
    rgb: '138,160,184',
    hint: 'Find rest',
    reply: 'Here is something for carrying on.',
    headline: 'It’s okay to rest.',
    welcome: 'You don’t have to earn a break from God. He invites the weary to come as they are.',
    verses: [
      v(40, 11, 28, 30, 28, 'Come as you are. Rest is his gift, not your reward.'),
      v(23, 40, 29, 31, 31, 'When your strength runs out, his doesn’t.'),
      v(48, 6, 9, 9, 9, 'What you’re doing matters. Don’t give up. The harvest is coming.'),
      v(19, 23, 2, 3, 3, 'He leads you to still water. Let him restore you.'),
      v(47, 4, 16, 16, 16, 'You may feel worn out, but inside you’re being made new every day.'),
    ],
    prayer: 'Jesus, I’m tired. I come to you for rest. Carry what I can’t, renew my strength, and help me take one step at a time. Amen.',
    topics: ['strength', 'hope'],
  },
  {
    id: 'lost',
    label: 'Lost',
    rgb: '206,150,80',
    hint: 'Find your way',
    reply: 'Here is something for finding the way.',
    headline: 'Not knowing the way isn’t the same as being lost.',
    welcome: 'You don’t need the whole map. You only need to know who’s guiding you.',
    verses: [
      v(20, 3, 5, 6, 6, 'Trust him with the path, and he’ll make it straight.'),
      v(19, 32, 8, 8, 8, 'He hasn’t only promised directions. He’s promised to watch over you as you go.'),
      v(23, 30, 21, 21, 21, 'Keep listening. He’ll tell you where to step next.'),
      v(24, 29, 11, 11, 11, 'He has plans for you, and they’re good ones.'),
      v(19, 119, 105, 105, 105, 'You only need enough light for the next step.'),
    ],
    prayer: 'Lord, I don’t know which way to go. I trust you to guide me. Light up my next step, and give me peace about the ones I can’t see yet. Amen.',
    topics: ['guidance', 'trust'],
  },
  {
    id: 'guilty',
    label: 'Guilty',
    rgb: '200,112,140',
    hint: 'Be forgiven',
    reply: 'Here is something for coming home.',
    headline: 'There’s no shame here, only grace.',
    welcome: 'Whatever you’ve done, his arms are open. Coming back is always the right direction.',
    verses: [
      v(62, 1, 9, 9, 9, 'Say it to him honestly. He’s faithful to forgive, every time.'),
      v(45, 8, 1, 1, 1, 'No condemnation. Not less of it. None.'),
      v(19, 103, 12, 12, 12, 'East never meets west. That’s how far he’s put it from you.'),
      v(23, 1, 18, 18, 18, 'Deep stains, made white as snow. Nothing is beyond his washing.'),
      v(47, 5, 17, 17, 17, 'You’re not who you were. In him, you get to start new.'),
    ],
    prayer: 'Father, I’m sorry. Thank you that you forgive me and make me clean. Help me receive your grace, and walk forward in your love. Amen.',
    topics: ['forgiveness', 'love'],
  },
  {
    id: 'grateful',
    label: 'Grateful',
    rgb: '110,180,120',
    hint: 'Give thanks',
    reply: 'Here is something to give that gratitude words.',
    headline: 'What a good place to be.',
    welcome: 'Gratitude turns what you have into enough. Let’s thank him together.',
    verses: [
      v(19, 107, 1, 1, 1, 'His goodness isn’t a season. It lasts forever.'),
      v(52, 5, 16, 18, 18, 'In every situation, there’s something to thank him for.'),
      v(19, 100, 4, 4, 4, 'Thankfulness is the door into his presence.'),
      v(59, 1, 17, 17, 17, 'Every good thing in your life came from him.'),
      v(19, 118, 24, 24, 24, 'Today is a gift he made. Enjoy it.'),
    ],
    prayer: 'Lord, thank you. For your goodness, your love, and everything you’ve given me. Help me notice your gifts every day. Amen.',
    topics: ['gratitude'],
  },
  {
    id: 'joyful',
    label: 'Joyful',
    rgb: '222,180,72',
    hint: 'Celebrate',
    reply: 'Here is something to celebrate with.',
    headline: 'Joy is meant to be shared with him.',
    welcome: 'The joy you feel today is a glimpse of his heart. Celebrate it with him.',
    verses: [
      v(16, 8, 10, 10, 10, 'His joy isn’t only happiness. It’s strength that lasts.'),
      v(19, 16, 11, 11, 11, 'The fullest joy is found close to him.'),
      v(50, 4, 4, 4, 4, 'Rejoice, and then rejoice again.'),
      v(45, 15, 13, 13, 13, 'May this joy overflow into hope for everyone around you.'),
      v(43, 15, 11, 11, 11, 'Jesus wants your joy to be full, not half.'),
    ],
    prayer: 'God, my heart is full today. Thank you for this joy. Let it overflow into kindness toward others, and keep me close to you always. Amen.',
    topics: ['gratitude', 'love'],
  },
];

export const moodInfo = (m: Mood) => MOODS.find((x) => x.id === m);

/** The feeling's colour at a given strength, for fills and borders. */
export const moodColor = (m: MoodInfo, alpha = 1) => `rgba(${m.rgb},${alpha})`;

/** A darker shade of the feeling's colour, so text reads on the light page. */
export function moodInk(m: MoodInfo, scheme: 'light' | 'dark') {
  if (scheme === 'dark') return moodColor(m);
  const [r, g, b] = m.rgb.split(',').map((n) => Math.round(Number(n) * 0.62));
  return `rgb(${r},${g},${b})`;
}
