#!/bin/zsh
# Re-encodes Scarlet Thread masters for the app and cuts a poster for each.
#   scripts/encode-reels.sh <source-dir> <out-dir>
# Sources are named like s1e01-light-before-the-sun.mp4 (the episode id). Output:
#   <out-dir>/<id>.mp4   H.264 CRF 26, AAC 96k, faststart (about 40% of the master size)
#   <out-dir>/<id>.jpg   720x1280 poster from the first bright second (the masters open on black)
set -e
src="${1:?source dir}"; out="${2:?out dir}"
mkdir -p "$out"
for f in "$src"/*.mp4; do
  id="$(basename "${f%.mp4}" | tr 'A-Z' 'a-z' | tr ' _' '--')"
  ffmpeg -v error -y -i "$f" -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "$out/$id.mp4"
  t=2
  while [ $t -lt 20 ]; do
    l=$(ffmpeg -v error -ss $t -i "$f" -frames:v 1 -vf "scale=1:1" -f rawvideo -pix_fmt gray - | od -An -tu1 | tr -d ' ')
    [ "${l:-0}" -gt 40 ] && break
    t=$((t+1))
  done
  ffmpeg -v error -y -ss $t -i "$f" -frames:v 1 -vf "scale=720:1280" -q:v 4 "$out/$id.jpg"
  echo "$id (poster at ${t}s)"
done
