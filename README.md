# Scarlet Thread

A Bible app for iPhone, made for people who scroll. Verses fill the screen one at a time, chosen for how you feel today, with cartoon stories in between.

![Five screens from the app joined by a red thread: a check-in asking how your heart is today, a calming message for an anxious day, the Creation story, a highlighted chapter of John, and a verse made into an image to share.](docs/cover.jpg)

## What you can do

- **Start with how you feel.** Tell it you're anxious, lonely or joyful, and it finds verses for that.
- **Watch the story.** 40 cartoon episodes follow the Bible in order.
- **Read any chapter.** Switch between the KJV and WEB translations, highlight in four colours, add notes, or have it read aloud.
- **Share a verse.** Turn it into an image in a few taps.
- **Keep a prayer journal.** Write prayers down and mark them when they're answered.
- **Read together.** Open a private room with a code, and everyone follows the same verse. This needs accounts, which you set up with Supabase below.

## Built with

React Native, Expo and TypeScript, with Supabase for accounts and sync, and LiveKit for voice. It also works without a backend: likes and saves stay on the phone.

## Under the hood

**Sync:** when signed in, likes, saves, notes, highlights, prayers and progress sync through an outbox (`lib/store.ts`). Changes made offline are kept and sent when the app is back online.

**Feed content** lives in `data/content.ts`. Each passage names a hand-picked *key verse* (set brighter than the rest), so it works in either translation. Passages of 3+ verses read one verse per page (tap right/left). Every 6th or so verse is a "complete the verse" card.

More screens are in [docs/screenshots](docs/screenshots).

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
