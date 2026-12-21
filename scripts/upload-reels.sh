#!/bin/zsh
# Uploads encoded episodes and posters to the Supabase Storage bucket "reels".
#   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=... scripts/upload-reels.sh <out-dir>
# Then set EXPO_PUBLIC_REELS_BASE_URL to the base URL this prints, and run supabase/seed.sql with
# __REELS_BASE__ replaced by the same value.
set -e
dir="${1:?dir with <id>.mp4 and <id>.jpg}"
: "${SUPABASE_URL:?}" "${SUPABASE_SERVICE_ROLE_KEY:?}"
for f in "$dir"/*.mp4 "$dir"/*.jpg; do
  name="$(basename "$f")"
  case "$name" in *.mp4) type=video/mp4;; *) type=image/jpeg;; esac
  code=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$SUPABASE_URL/storage/v1/object/reels/$name" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" \
    -H "x-upsert: true" -H "Content-Type: $type" -H "Cache-Control: max-age=31536000" --data-binary "@$f")
  echo "$code $name"
done
echo
echo "EXPO_PUBLIC_REELS_BASE_URL=$SUPABASE_URL/storage/v1/object/public/reels"
