# Scarlet Thread

A React Native (Expo) Bible app for iOS: a vertical-scroll feed of verses, plus cartoon Bible stories. The design and scrolling are the same as Scroll Quran (Night palette, Literata + Inter Tight, floating capsule tab bar, full-screen snapping cards).

**Tabs:** Feed (the day card with verse of the day and heart check-in, then verses, prayers, Names of God, the next Scarlet Thread episode, recall quizzes on what you kept, and a goal card when the day is done) · Stories (Scarlet Thread episodes, in order) · Bible (KJV/WEB reader) · You (streak, library of saved cards, highlights and prayers, collections, settings).

**In the reader:** tap a verse to save it. Press and hold to highlight it (4 colours), copy it, add a note, share it as an image, or pray about it. The headphones button reads the chapter aloud and continues into the next one. In WEB, verses that aren't in the earliest manuscripts (Acts 8:37 and others) show a short note.

**Also:** a prayer journal with answered prayers (Saved → Prayers), a daily verse reminder and an evening streak nudge (You → Reminders), and **Read together**: a private room by code where everyone follows the leader's verse, with reactions, chat, report/block, and voice in the real app build.

**Sync:** when signed in, likes, saves, notes, highlights, prayers and progress sync through an outbox (`lib/store.ts`). Changes made offline are kept and sent when the app is back online.

Screenshots: `docs/screenshots/` (`feed-overview.png` and `screens-overview.png` show everything at a glance).

**Feed content** lives in `data/content.ts`. Each passage names a hand-picked *key verse* (set brighter than the rest), so it works in either translation. Passages of 3+ verses read one verse per page (tap right/left). Every 6th or so verse is a "complete the verse" card.

## Run it

```bash
npm install
npx expo start          # press i for the iOS simulator (needs Xcode) or scan the QR code
```

Some features use native modules that Expo Go may not include (Sign in with Apple, for example). For full testing, make a development build:

```bash
npx eas-cli@latest build --profile development --platform ios
```

The app works **without a backend**: the 40 Scarlet Thread episodes are listed in `data/reels.ts` and stream from the Drive uploads until `EXPO_PUBLIC_REELS_BASE_URL` points at a CDN; likes and saves are stored on the device.

## Connect Supabase (accounts, sync, Read Together)
Follow [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md): create the project, add `.env.local`, run both migrations, set up email redirect URLs, Sign in with Apple, private Realtime and (optionally) LiveKit voice.

Episodes, encoding and hosting: see [docs/ADDING_REELS.md](docs/ADDING_REELS.md). Plus subscription and the paywall: [docs/MONETIZATION.md](docs/MONETIZATION.md).

## Ship to the App Store
1. Join the Apple Developer Program ($99/yr).
2. In `app.json`, set `ios.bundleIdentifier` (and `android.package`) to your own reverse domain, e.g. `com.yourname.scarletthread`. Replace the icon and splash in `assets/images/`.
3. Run these:
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest build --platform ios --profile production
   npx eas-cli@latest submit --platform ios
   ```
4. In App Store Connect, add screenshots, a privacy policy URL, and the privacy labels (email for accounts). Then send it to TestFlight and on to review.

App Store requirements already handled: Sign in with Apple offered alongside email, in-app **Delete account**, and the encryption export flag set.

## Project layout
```
app/(tabs)/index.tsx            Feed (snapping full-screen cards)
app/(tabs)/stories.tsx          Scarlet Thread episodes (one active video player, auto-advances)
app/(tabs)/bible.tsx            Book list, verse of the day, continue reading
app/book/[book].tsx             Chapter grid
app/read/[book]/[chapter].tsx   Chapter reader (tap a verse to save it)
app/(tabs)/saved.tsx, you.tsx   Saved cards and reflections; streak, stats, settings
app/card/[key].tsx              A saved card full screen
components/                     Card frame, card types, footer actions, tab bar, header
feed/                           Feed generator (card rhythm, topic weighting) and session
data/content.ts, moods.ts       Passages, prayers, Names of God, check-in moods
theme/                          Night / Parchment palettes, fonts, layout
lib/store.ts                    Zustand store: likes, saves, notes, streak, settings (synced when signed in)
lib/auth.tsx                    Supabase auth provider
supabase/                       SQL schema, RLS, delete_user(), storage bucket
```
