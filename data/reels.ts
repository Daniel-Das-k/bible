import type { Topic } from '@/data/content';
import type { VerseRef } from '@/lib/bible';

/**
 * Scarlet Thread: one story, Genesis to Revelation. Each episode is a short cartoon that
 * links an Old Testament moment (`ref`) to where the New Testament picks it up (`echo`).
 *
 * Videos stream from EXPO_PUBLIC_REELS_BASE_URL (`<base>/<id>.mp4`) when it is set, and
 * from the original Google Drive uploads otherwise. Posters ship inside the app.
 * Pipeline: scripts/encode-reels.sh, scripts/upload-reels.sh, docs/ADDING_REELS.md.
 */
export type Episode = {
  id: string;
  season: number;
  episode: number;
  title: string;
  /** One line shown under the title. */
  story: string;
  /** Old Testament moment the episode starts from. */
  ref: VerseRef;
  /** Where the New Testament picks the thread up. */
  echo: VerseRef;
  topics: readonly Topic[];
  /** Card colour behind the poster. */
  color: string;
  /** Google Drive file id of the source upload. */
  source: string;
  /** Bundled poster frame (9:16). */
  poster: number;
};

const v = (book: number, chapter: number, verseStart: number, verseEnd?: number): VerseRef => ({ book, chapter, verseStart, verseEnd });

export const SEASONS: readonly { season: number; title: string }[] = [
  { season: 1, title: 'Genesis' },
  { season: 2, title: 'Exodus' },
  { season: 3, title: 'Leviticus to Deuteronomy' },
];

export const EPISODES: readonly Episode[] = [
  // ── Season 1 · Genesis ──────────────────────────────────────────────────────
  { id: 's1e01-light-before-the-sun', season: 1, episode: 1, title: 'Light Before the Sun', story: 'There was light on day one, but no sun until day four. John says the Word was the light all along.', ref: v(1, 1, 3), echo: v(43, 1, 5), topics: ['hope', 'guidance'], color: '#1F3A5F', source: '1x4WgWRRGWbd6Ov49kagEFSBjxE-xLDg8', poster: require('@/assets/reels/s1e01-light-before-the-sun.jpg') },
  { id: 's1e02-the-breath', season: 1, episode: 2, title: 'The Breath', story: 'God breathed into dust and Adam lived. Paul calls Jesus the last Adam, a life-giving spirit.', ref: v(1, 2, 7), echo: v(46, 15, 45), topics: ['hope', 'strength'], color: '#2F6B5E', source: '1J32iz3hbzlUhCiyGThnWYBrLxznqekvw', poster: require('@/assets/reels/s1e02-the-breath.jpg') },
  { id: 's1e03-one-flesh', season: 1, episode: 3, title: 'One Flesh', story: 'The first wedding had no guests. Jesus quotes it, and Paul says it was about Christ and the church.', ref: v(1, 2, 24), echo: v(49, 5, 31), topics: ['love'], color: '#3E7A4A', source: '1oKhd37ARmEDFuUqj0qMEXHfWgmMmESlv', poster: require('@/assets/reels/s1e03-one-flesh.jpg') },
  { id: 's1e04-the-first-promise', season: 1, episode: 4, title: 'The First Promise', story: 'In the garden God promised a serpent-crusher. Hebrews says Jesus broke the power of death by dying.', ref: v(1, 3, 15), echo: v(58, 2, 14), topics: ['hope', 'strength'], color: '#4A5A2E', source: '1cEqlFo4h1IfJZyhB2fK2SwR0_Iw33-ax', poster: require('@/assets/reels/s1e04-the-first-promise.jpg') },
  { id: 's1e05-the-blood-that-speaks', season: 1, episode: 5, title: 'The Blood That Speaks', story: "Abel's blood cried out from the ground. Hebrews says the blood of Jesus speaks a better word.", ref: v(1, 4, 10), echo: v(58, 12, 24), topics: ['forgiveness'], color: '#6B2F2F', source: '1enF3ZIV7yhovYrb3cIT-tjFwUV8xV1ac', poster: require('@/assets/reels/s1e05-the-blood-that-speaks.jpg') },
  { id: 's1e06-the-man-who-didnt-die', season: 1, episode: 6, title: "The Man Who Didn't Die", story: 'Enoch walked with God and was simply taken. Hebrews names him among the faithful.', ref: v(1, 5, 24), echo: v(58, 11, 5), topics: ['trust', 'hope'], color: '#4B3F7A', source: '1fkTf1x5Ik6lnGrfdRwWal8E16oY4aGFd', poster: require('@/assets/reels/s1e06-the-man-who-didnt-die.jpg') },
  { id: 's1e07-one-door', season: 1, episode: 7, title: 'One Door', story: 'The ark had one door, and God himself shut it. Jesus says, I am the door.', ref: v(1, 7, 16), echo: v(43, 10, 9), topics: ['trust', 'peace'], color: '#2E5E7A', source: '1STfmNdHDJ0JE1-PQcL9eocqYFLBYRbPE', poster: require('@/assets/reels/s1e07-one-door.jpg') },
  { id: 's1e08-babel-to-pentecost', season: 1, episode: 8, title: 'Babel to Pentecost', story: 'At Babel God scattered one language into many. At Pentecost every language heard one message.', ref: v(1, 11, 9), echo: v(44, 2, 6), topics: ['hope', 'guidance'], color: '#8A5A2B', source: '1hvG6Sn5QFCp8FMOL70mUjIAvYMJO8smG', poster: require('@/assets/reels/s1e08-babel-to-pentecost.jpg') },
  { id: 's1e09-every-family', season: 1, episode: 9, title: 'Every Family', story: 'God told Abram every family on earth would be blessed through him. Paul calls that the gospel, preached early.', ref: v(1, 12, 3), echo: v(48, 3, 8), topics: ['hope', 'love'], color: '#7A5C1F', source: '1sFIw49mLMGQck33KwNj22wK0z1cnin9O', poster: require('@/assets/reels/s1e09-every-family.jpg') },
  { id: 's1e10-bread-and-wine', season: 1, episode: 10, title: 'Bread and Wine', story: 'Melchizedek met Abram with bread and wine. Hebrews says Jesus is a priest in his order, forever.', ref: v(1, 14, 18), echo: v(58, 6, 20), topics: ['gratitude', 'trust'], color: '#6E3A5A', source: '1gGFBVnz_pHxiKoSDVW5YSyhwil7f0F12', poster: require('@/assets/reels/s1e10-bread-and-wine.jpg') },
  { id: 's1e11-counted', season: 1, episode: 11, title: 'Counted', story: 'Abram believed, and it was counted to him as righteousness. Paul builds the whole gospel on that line.', ref: v(1, 15, 6), echo: v(45, 4, 3), topics: ['trust', 'forgiveness'], color: '#1F4F6E', source: '1Ywln6is-RqSlj45xTm7Jp7dntdRr3ymX', poster: require('@/assets/reels/s1e11-counted.jpg') },
  { id: 's1e12-god-will-provide-a-lamb', season: 1, episode: 12, title: 'God Will Provide a Lamb', story: 'Isaac asked where the lamb was. Centuries later John pointed and said, Behold the Lamb of God.', ref: v(1, 22, 8), echo: v(43, 1, 29), topics: ['trust', 'hope'], color: '#8F4A3B', source: '1l9ZeGnizT9dyjfiOp7YyYux8baUC-0lE', poster: require('@/assets/reels/s1e12-god-will-provide-a-lamb.jpg') },
  { id: 's1e13-the-stairway', season: 1, episode: 13, title: 'The Stairway', story: 'Jacob dreamed of a stairway between earth and heaven. Jesus told Nathanael that he is the stairway.', ref: v(1, 28, 12), echo: v(43, 1, 51), topics: ['guidance', 'hope'], color: '#2F4E7A', source: '1mqWkKmYqMTN5UgrzD7e5Qrsg8K9pdygp', poster: require('@/assets/reels/s1e13-the-stairway.jpg') },
  { id: 's1e14-meant-for-good', season: 1, episode: 14, title: 'Meant for Good', story: "Joseph's brothers meant evil, God meant it for good. Peter says the same thing about the cross.", ref: v(1, 50, 20), echo: v(44, 2, 23, 24), topics: ['forgiveness', 'trust'], color: '#5A4A2E', source: '1n5B5fvyMu0krKkLaCj3avkmJR9Ag1mAH', poster: require('@/assets/reels/s1e14-meant-for-good.jpg') },
  // ── Season 2 · Exodus ───────────────────────────────────────────────────────
  { id: 's2e01-the-baby-in-the-basket', season: 2, episode: 1, title: 'The Baby in the Basket', story: 'A baby hidden from a king who killed boys. Matthew tells the same story about Jesus.', ref: v(2, 2, 3), echo: v(40, 2, 13), topics: ['trust', 'peace'], color: '#2E6E6E', source: '1EgvtipAEAfwd4ZQg3M4v5DzXILHwee8k', poster: require('@/assets/reels/s2e01-the-baby-in-the-basket.jpg') },
  { id: 's2e02-the-burning-bush', season: 2, episode: 2, title: 'The Burning Bush', story: 'God told Moses his name: I AM. Jesus said, Before Abraham was, I am.', ref: v(2, 3, 14), echo: v(43, 8, 58), topics: ['trust', 'strength'], color: '#9A4A1F', source: '1Ra5eC5meaT2HbEll1PsK_R6qPe6Pxmqh', poster: require('@/assets/reels/s2e02-the-burning-bush.jpg') },
  { id: 's2e03-let-my-people-go', season: 2, episode: 3, title: 'Let My People Go', story: 'God promised to bring Israel out of slavery. Jesus says if the Son sets you free, you are free indeed.', ref: v(2, 6, 6), echo: v(43, 8, 36), topics: ['strength', 'hope'], color: '#7A3A2A', source: '1AOaux6yUBJxF1CbDQpwRBViAYsZVZRtA', poster: require('@/assets/reels/s2e03-let-my-people-go.jpg') },
  { id: 's2e04-the-passover-lamb', season: 2, episode: 4, title: 'The Passover Lamb', story: 'Not one bone of the Passover lamb could be broken. The soldiers broke no bone of Jesus.', ref: v(2, 12, 46), echo: v(43, 19, 36), topics: ['forgiveness', 'trust'], color: '#1F2F5E', source: '19kXSIxOES5rmB12ZColyQHQ2evWU0_9B', poster: require('@/assets/reels/s2e04-the-passover-lamb.jpg') },
  { id: 's2e05-through-the-sea', season: 2, episode: 5, title: 'Through the Sea', story: 'Israel walked through the sea on dry ground. Paul calls it a baptism into Moses.', ref: v(2, 14, 22), echo: v(46, 10, 2), topics: ['strength', 'trust'], color: '#1F5F7A', source: '15hPGA_iLuOdTZNonI8BnP4AAmfxmA723', poster: require('@/assets/reels/s2e05-through-the-sea.jpg') },
  { id: 's2e06-the-first-song', season: 2, episode: 6, title: 'The First Song', story: 'Moses and Israel sang the first song in the Bible. In Revelation the saints sing it again, with the song of the Lamb.', ref: v(2, 15, 2), echo: v(66, 15, 3), topics: ['gratitude'], color: '#8F6A2F', source: '1zVU8HscF-lM7PfMNvau2PzRrnrkJzlx5', poster: require('@/assets/reels/s2e06-the-first-song.jpg') },
  { id: 's2e07-bread-from-heaven', season: 2, episode: 7, title: 'Bread from Heaven', story: 'Manna fell every morning in the desert. Jesus says, I am the bread of life.', ref: v(2, 16, 15), echo: v(43, 6, 35), topics: ['trust', 'gratitude'], color: '#9A7A3A', source: '131dvZNJ_Bws-25ohFZPlW0HpoPxP6ZdR', poster: require('@/assets/reels/s2e07-bread-from-heaven.jpg') },
  { id: 's2e08-water-from-the-rock', season: 2, episode: 8, title: 'Water from the Rock', story: 'Water poured from a struck rock. Paul says that rock was Christ.', ref: v(2, 17, 6), echo: v(46, 10, 4), topics: ['strength', 'trust'], color: '#3B6E8F', source: '17n3YSUCnfKSRSp6ksG4CjZymjYs_JLM-', poster: require('@/assets/reels/s2e08-water-from-the-rock.jpg') },
  { id: 's2e09-the-name-of-joshua', season: 2, episode: 9, title: 'The Name of Joshua', story: "Joshua won the battle while Moses' hands were held up. His name and the name Jesus are the same name.", ref: v(2, 17, 12), echo: v(58, 4, 8), topics: ['strength', 'guidance'], color: '#5E4A1F', source: '1AtP1yHOpPlbO0wXTfV6oiYnpyj4iF3u-', poster: require('@/assets/reels/s2e09-the-name-of-joshua.jpg') },
  { id: 's2e10-fire-on-the-mountain', season: 2, episode: 10, title: 'Fire on the Mountain', story: 'Sinai smoked and the people trembled. Hebrews says you have come to a different mountain.', ref: v(2, 19, 18), echo: v(58, 12, 22), topics: ['peace', 'hope'], color: '#7A2E1F', source: '1tB2y914MnOpOtzqIXDl1ifsllCjiS1M3', poster: require('@/assets/reels/s2e10-fire-on-the-mountain.jpg') },
  { id: 's2e11-written-in-stone', season: 2, episode: 11, title: 'Written in Stone', story: 'God wrote the law with his own finger on stone. Paul says the Spirit now writes on hearts.', ref: v(2, 31, 18), echo: v(47, 3, 3), topics: ['guidance', 'love'], color: '#4A4A5E', source: '1WJAGsFInfR_6ysj6bMO9Zk__j9XdQojy', poster: require('@/assets/reels/s2e11-written-in-stone.jpg') },
  { id: 's2e12-the-golden-calf', season: 2, episode: 12, title: 'The Golden Calf', story: 'Moses offered to be blotted out for his people. Hebrews says Jesus ever lives to intercede.', ref: v(2, 32, 32), echo: v(58, 7, 25), topics: ['forgiveness', 'love'], color: '#8A6A1F', source: '1u8y0ny2mbSwQCzqs1EClx0VxZNxpb7yz', poster: require('@/assets/reels/s2e12-the-golden-calf.jpg') },
  { id: 's2e13-the-shining-face', season: 2, episode: 13, title: 'The Shining Face', story: "Moses' face shone after meeting God. On the mountain, the face of Jesus shone like the sun.", ref: v(2, 34, 29), echo: v(40, 17, 2), topics: ['hope', 'peace'], color: '#6E5A8F', source: '1IFYTXAZEIYde-XM-JTdyucp9U1tvDTXT', poster: require('@/assets/reels/s2e13-the-shining-face.jpg') },
  { id: 's2e14-god-moves-in', season: 2, episode: 14, title: 'God Moves In', story: 'God asked for a tent so he could live among his people. John says the Word became flesh and dwelt among us.', ref: v(2, 25, 8), echo: v(43, 1, 14), topics: ['love', 'peace'], color: '#2F5E4A', source: '1Tpt2CljTf2Tab2zUNx_LJVV2AQI4Cgla', poster: require('@/assets/reels/s2e14-god-moves-in.jpg') },
  // ── Season 3 · Leviticus to Deuteronomy ─────────────────────────────────────
  { id: 's3e01-the-day-of-atonement', season: 3, episode: 1, title: 'The Day of Atonement', story: 'Once a year one man entered the holy place with blood. Hebrews says Jesus entered once, for all.', ref: v(3, 16, 34), echo: v(58, 9, 12), topics: ['forgiveness'], color: '#1F2F4E', source: '1NRec4B_n8JLYP3P5Y08JL0lS-EHJ_66S', poster: require('@/assets/reels/s3e01-the-day-of-atonement.jpg') },
  { id: 's3e02-the-scapegoat', season: 3, episode: 2, title: 'The Scapegoat', story: "A goat carried Israel's sins into the wilderness. Peter says Jesus bore our sins in his own body.", ref: v(3, 16, 22), echo: v(60, 2, 24), topics: ['forgiveness'], color: '#7A5A3A', source: '1bT-_hdRqh9wT_mrhOrTwjYsP2QyNvfQR', poster: require('@/assets/reels/s3e02-the-scapegoat.jpg') },
  { id: 's3e03-love-your-neighbour', season: 3, episode: 3, title: 'Love Your Neighbour', story: 'Buried in Leviticus: love your neighbour as yourself. Jesus called it the second greatest command.', ref: v(3, 19, 18), echo: v(40, 22, 39), topics: ['love'], color: '#9A3A4A', source: '1vxbg0Wsur6dHezqzW_NprzGKow-Zoadm', poster: require('@/assets/reels/s3e03-love-your-neighbour.jpg') },
  { id: 's3e04-the-year-of-jubilee', season: 3, episode: 4, title: 'The Year of Jubilee', story: 'Every fifty years debts were cancelled and slaves went free. Jesus read Isaiah and said, Today this is fulfilled.', ref: v(3, 25, 10), echo: v(42, 4, 21), topics: ['hope', 'forgiveness'], color: '#A0522D', source: '1uMooCW4vZWzHtf21V3YexkqnqcqGbATa', poster: require('@/assets/reels/s3e04-the-year-of-jubilee.jpg') },
  { id: 's3e05-the-priestly-blessing', season: 3, episode: 5, title: 'The Priestly Blessing', story: 'The LORD bless thee and keep thee. Jesus lifted his hands and blessed them as he rose to heaven.', ref: v(4, 6, 24, 26), echo: v(42, 24, 50), topics: ['peace', 'gratitude'], color: '#5B3F8F', source: '1_P_cZgoWZEuUAHCFRHubGkDBh-1GxSH_', poster: require('@/assets/reels/s3e05-the-priestly-blessing.jpg') },
  { id: 's3e06-twelve-spies', season: 3, episode: 6, title: 'Twelve Spies', story: 'Ten spies saw giants, two saw God. Hebrews says they could not enter because of unbelief.', ref: v(4, 14, 9), echo: v(58, 3, 19), topics: ['trust', 'strength'], color: '#4E6E2F', source: '12ualNV7xiepIR8nP3ml57QknUaJG23QC', poster: require('@/assets/reels/s3e06-twelve-spies.jpg') },
  { id: 's3e07-the-bronze-serpent', season: 3, episode: 7, title: 'The Bronze Serpent', story: 'Look at the serpent on the pole and live. Jesus says the Son of Man must be lifted up the same way.', ref: v(4, 21, 8), echo: v(43, 3, 14), topics: ['hope', 'trust'], color: '#8A4A1F', source: '1gIeC6-OZ9slcr1fUBxReuLK-1qT3uehl', poster: require('@/assets/reels/s3e07-the-bronze-serpent.jpg') },
  { id: 's3e08-balaams-star', season: 3, episode: 8, title: "Balaam's Star", story: 'A pagan prophet saw a star rising out of Jacob. Wise men followed a star to Bethlehem.', ref: v(4, 24, 17), echo: v(40, 2, 2), topics: ['guidance', 'hope'], color: '#1F3A6E', source: '1FZnNptaMpEV8Qj02IgNwqQzKehVXCTlq', poster: require('@/assets/reels/s3e08-balaams-star.jpg') },
  { id: 's3e09-cities-of-refuge', season: 3, episode: 9, title: 'Cities of Refuge', story: 'Six cities where the guilty could run and live. Hebrews says we have fled for refuge to the hope set before us.', ref: v(4, 35, 11), echo: v(58, 6, 18), topics: ['peace', 'hope'], color: '#2F6E5E', source: '1hoP3Fo52NpyqVyQyl0hGYXrhaYs1sfov', poster: require('@/assets/reels/s3e09-cities-of-refuge.jpg') },
  { id: 's3e10-hear-o-israel', season: 3, episode: 10, title: 'Hear, O Israel', story: 'Hear, O Israel: the LORD our God is one LORD. Jesus called it the first command of all.', ref: v(5, 6, 4, 5), echo: v(41, 12, 29, 30), topics: ['love', 'guidance'], color: '#6E2F4A', source: '1I49Hf6hxxmVjL0Jbs6w_QXmc4du-7uPO', poster: require('@/assets/reels/s3e10-hear-o-israel.jpg') },
  { id: 's3e11-not-by-bread-alone', season: 3, episode: 11, title: 'Not by Bread Alone', story: "Man lives by every word that comes from God's mouth. Jesus answered the devil with that very line.", ref: v(5, 8, 3), echo: v(40, 4, 4), topics: ['strength', 'guidance'], color: '#7A6A2F', source: '1NkdnYrW9JrWk3Lt5Ren-HOwAVn1fvY_b', poster: require('@/assets/reels/s3e11-not-by-bread-alone.jpg') },
  { id: 's3e12-a-prophet-like-moses', season: 3, episode: 12, title: 'A Prophet Like Moses', story: 'Moses promised a prophet like himself would come. Peter said that prophet has come.', ref: v(5, 18, 15), echo: v(44, 3, 22), topics: ['guidance', 'trust'], color: '#3A4E7A', source: '1sugVIquC1uljwi5XRcUwO2T92XGupz1p', poster: require('@/assets/reels/s3e12-a-prophet-like-moses.jpg') },
];

/** The first episodes of every season are free; the rest are Scarlet Thread Plus (docs/MONETIZATION.md). */
export const FREE_EPISODES_PER_SEASON = 3;
export const isFreeEpisode = (e: Pick<Episode, 'episode'>) => e.episode <= FREE_EPISODES_PER_SEASON;

const BASE = process.env.EXPO_PUBLIC_REELS_BASE_URL?.replace(/\/$/, '');

/** Where an episode streams from: the CDN once EXPO_PUBLIC_REELS_BASE_URL is set, the Drive upload until then. */
export const episodeVideoUrl = (e: Pick<Episode, 'id' | 'source'>) =>
  BASE ? `${BASE}/${e.id}.mp4` : `https://drive.google.com/uc?export=download&id=${e.source}`;
