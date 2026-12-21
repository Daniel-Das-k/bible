# Scarlet Thread Plus

Free forever: the feed, the day card and verse of the day, the reader with both translations, read-aloud, feelings decks, saving, highlights, the prayer journal, the first 3 episodes of every season, and the home screen widget.

Plus (`plus` entitlement): every episode and every new season. Priced like the category: $4.99 a month or $29.99 a year with a 7-day free trial on yearly. Change the numbers in `lib/plus.ts` (`PLANS`) when you change them in the stores.

The paywall (`app/plus.tsx`) opens only from a locked episode or from the You tab. It never appears on launch.

## Set up once
1. Create a RevenueCat project. Add the iOS app (bundle id `com.scarletthread.app`) and the Android app.
2. In App Store Connect and Google Play, create an auto-renewing subscription group with two products: `plus_monthly` ($4.99) and `plus_yearly` ($29.99, 7-day free introductory offer).
3. In RevenueCat: entitlement `plus`, attach both products; offering `default` with a monthly and an annual package.
4. Put the public SDK keys in `.env.local` as `EXPO_PUBLIC_REVENUECAT_IOS_KEY` and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`.
5. Fill in `TERMS_URL` and `PRIVACY_URL` in `app/plus.tsx`. Both stores require them on the subscription screen.
6. Build with EAS (`development` to test with a sandbox Apple ID, then `production`). Purchases do not run in Expo Go or on the web.

## Testing without a store
In a debug build, Expo Go or the web, tapping Subscribe grants Plus locally so the whole flow can be checked. Release builds without a key refuse politely.

## What is gated
`FREE_EPISODES_PER_SEASON` in `data/reels.ts`. Locked episodes show their poster, a lock and the Plus button in Stories; the feed still offers them as the next episode so the paywall arrives after the free ones were watched, never before.
