# Scarlet Thread episodes

The Stories tab plays **Scarlet Thread**, a cartoon series where each episode links an Old
Testament moment to the New Testament verse that picks it up. The list of episodes lives in
`data/reels.ts` (id, season, episode, title, one-line story, both references, topics, poster).

## Where the video comes from
- `EXPO_PUBLIC_REELS_BASE_URL` set → `<base>/<id>.mp4` (a CDN or Supabase Storage).
- Not set → the original Google Drive uploads (fine for testing, not for the store).
- A `reels` row in Supabase with the same id overrides an episode; new ids are appended.

Posters are bundled in `assets/reels/<id>.jpg` so the first frame is never black.

## Making an episode (for the animator)
- 1080×1920, 30 fps, H.264 + AAC, 40 to 70 s, loudness about −14 LUFS (the current masters are all of this).
- **Safe zones for anything that must be read:** keep text 12% in from the left and right edges,
  below the top 10% (status bar, header) and above the bottom 25% (title, references, buttons).
- Deliver an **in-app master without the top-left watermark and without the end card**: the app shows
  the title, episode number and both references itself, and plays the next episode automatically.
  Keep the branded version for social.
- Name the file by its id: `s1e01-light-before-the-sun.mp4`. Episode number and the "Next" title must
  match the next file.

## Encode, poster, upload
```sh
scripts/encode-reels.sh ~/masters ~/reels-out          # <id>.mp4 (CRF 26, ~40% the size) + <id>.jpg
SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=... scripts/upload-reels.sh ~/reels-out
```
Put the printed base URL in `.env.local` as `EXPO_PUBLIC_REELS_BASE_URL`, copy the posters into
`assets/reels/`, and (optional) run `supabase/seed.sql` with `__REELS_BASE__` replaced by the same URL.

## Adding a new episode to the app
1. Append it to `EPISODES` in `data/reels.ts` with its poster `require`.
2. Add the poster to `assets/reels/`.
3. Encode and upload as above. The feed engine and Saved pick it up automatically.

## Later: scaling video
Move the files to **Mux** or **Cloudflare Stream** for adaptive (HLS) streaming and cheaper
bandwidth, and point `EXPO_PUBLIC_REELS_BASE_URL` (or `video_url`) at the `.m3u8` URLs. expo-video plays HLS natively.
