# Turning on accounts, sync and Read Together

The app works without any of this: everything is kept on the phone and Read Together shows "coming soon". These steps take about 15 minutes.

## 1. Create the Supabase project (free)

1. Go to <https://supabase.com>, sign up, and click **New project**.
2. Give it a name such as `scroll-bible`, choose a strong database password (save it in your password manager), and pick the region closest to your users (for India, **Mumbai**).
3. Wait about 2 minutes for it to finish setting up.

## 2. Connect the app

1. In the project, open **Project Settings → API Keys** and copy the **Publishable key**.
2. Open **Project Settings → Data API** (or the **Connect** button) and copy the **Project URL**.
3. In the app folder, copy `.env.example` to `.env.local` and fill in both values:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…
   ```

   Never put the **secret** (service role) key in the app.
4. Restart `npx expo start`.

## 3. Create the tables

Open **SQL Editor → New query**, then paste and run each file in order:

1. `supabase/migrations/20261114000000_init.sql`: reels, profiles, likes, saves and account deletion.
2. `supabase/migrations/20261116000000_sync_and_rooms.sql`: notes, highlights, prayer journal, progress sync and Read Together rooms.

Each should say "Success. No rows returned". If you use the Supabase CLI, `supabase link` then `supabase db push` does the same thing.

## 4. Email sign-in and links

**Authentication → Sign In / Providers → Email**: keep **Confirm email** on.

**Authentication → URL Configuration → Redirect URLs**: add all three of these:

```
scarletthread://**
exp://**
http://localhost:8081/**
```

- The first is for the real app.
- The second is for testing in Expo Go.
- The third is for testing in the browser.

These are where "confirm your email" and "reset your password" links send people back into the app.

**Optional but recommended:** under **Authentication → Emails → SMTP Settings**, connect an email service such as Resend or Postmark. Supabase's built-in email only sends a few messages an hour, which is fine for testing but not for launch.

## 5. Sign in with Google (the main way to sign in)

**A. In Google Cloud** (<https://console.cloud.google.com>), using any project:
1. **APIs & Services → OAuth consent screen** (called **Google Auth Platform → Branding** in newer consoles).
   - App name: `Scroll Bible`, plus your support email.
   - Audience: **External**.
   - Publish the app when you're ready for real users. While it's in "Testing", only test users you add can sign in.
2. **APIs & Services → Credentials → Create credentials → OAuth client ID**.
   - Type: **Web application**.
   - Under **Authorized redirect URIs**, add:
     ```
     https://echsueaxubmuvipjwwjo.supabase.co/auth/v1/callback
     ```
   - Click Create, then copy the **Client ID** and **Client secret**.

   Note: this is an OAuth client, not an API key, so your organisation's "API keys are disallowed" rule shouldn't block it. If the organisation blocks *External* consent screens, create the project under a personal Google account instead.

**B. In Supabase**
1. Go to **Authentication → Sign In / Providers → Google** and enable it.
2. Paste in the Client ID and Client secret, then save.

**Why the redirect URLs from step 4 matter:** after Google says "yes", Supabase sends the person back to the app at `scarletthread://auth-callback`. That address, and the Expo Go and browser ones used while testing, must be in the Redirect URLs list.

## 6. Sign in with Apple (Apple requires it alongside Google)

Apple requires this whenever an app offers other sign-in options.

1. **Apple Developer → Certificates, IDs & Profiles → Identifiers**: open your app ID (the `bundleIdentifier` in `app.json`) and enable **Sign in with Apple**.
2. **Supabase → Authentication → Sign In / Providers → Apple**: enable it, and under **Client IDs** add your bundle identifier.

   Native sign-in doesn't need the Services ID or secret key. Those are only for web sign-in.

## 7. Read Together

**Realtime:** go to **Realtime → Settings** and turn **off** "Allow public access". Rooms then use private channels that only members can join; the migration adds the rule for that.

**Voice (optional; rooms work without it):**

1. Create a free project at <https://cloud.livekit.io>. Copy the **WebSocket URL**, **API Key** and **API Secret**.
2. Deploy the token function with the Supabase CLI. Replace the three values with your own:

   ```
   supabase functions deploy livekit-token
   supabase secrets set LIVEKIT_URL=wss://xxxx.livekit.cloud LIVEKIT_API_KEY=… LIVEKIT_API_SECRET=…
   ```

3. Voice needs a development build because Expo Go doesn't include WebRTC:

   ```
   npx eas-cli@latest build --profile development-device --platform ios
   ```

   Install it on your iPhone, then run `npx expo start --dev-client`.

LiveKit Cloud's free tier is plenty for testing and early users. Check their pricing page for current limits as usage grows.

## 8. Check it works

In the app:

1. **You → Sign in → Continue with Google**, pick your account, and you're back in the app signed in.
2. Like a card, save a verse, highlight one (press and hold a verse in the reader), write a note and a prayer.
3. Sign in on a second device or browser. Everything from step 2 should appear there.
4. Turn on airplane mode, save something, then turn it off. It syncs within a few seconds.
5. **Bible → Read together → Start**. Join the code from the second device. The leader taps a verse and the other device follows; send reactions and chat.
6. **You → Delete account**. In Supabase **Table Editor**, the user's rows are gone.

Moderation reports from Read Together appear in the `reports` table. Check it regularly; App Store guideline 1.2 expects you to act on reports within 24 hours.
