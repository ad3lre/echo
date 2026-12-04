#!/usr/bin/env bash
# Generate display-sized WebP derivatives under public/img/{size}/…
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PUBLIC="$ROOT/public"
OUT="$PUBLIC/img"

if ! command -v convert >/dev/null 2>&1; then
  echo "ImageMagick convert is required" >&2
  exit 1
fi

rm -rf "$OUT"
mkdir -p "$OUT"

# Args: width quality relative-path (from public/)
optimize_one() {
  local width="$1"
  local quality="$2"
  local rel="$3"
  local src="$PUBLIC/$rel"
  [[ -f "$src" ]] || return 0

  local stem="${rel%.*}"
  local dest="$OUT/$width/${stem}.webp"
  mkdir -p "$(dirname "$dest")"

  # [0] = first frame for GIFs → static thumbs
  convert "$src[0]" -auto-orient -strip \
    -resize "${width}x${width}>" \
    -quality "$quality" \
    "$dest"
}

echo "Optimizing attachments…"
while IFS= read -r -d '' file; do
  rel="${file#"$PUBLIC/"}"
  case "$rel" in
    *.mp4|*.md) continue ;;
  esac
  optimize_one 520 80 "$rel"
  optimize_one 960 84 "$rel"
done < <(find "$PUBLIC/attachments" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.gif' -o -iname '*.webp' \) -print0)

echo "Optimizing banners / events / resources / servers / profile…"
for pattern in \
  banner-*.jpg banner-*.png \
  event-*.jpg \
  resource-*.jpg \
  server-*.jpg server-*.png \
  profile-self.jpg echo-mark.png
do
  for file in "$PUBLIC"/$pattern; do
    [[ -e "$file" ]] || continue
    rel="${file#"$PUBLIC/"}"
    case "$rel" in
      banner-*|event-*)
        optimize_one 640 82 "$rel"
        optimize_one 1280 85 "$rel"
        ;;
      resource-*)
        optimize_one 280 80 "$rel"
        optimize_one 640 82 "$rel"
        ;;
      server-*|echo-mark.png)
        optimize_one 96 82 "$rel"
        optimize_one 192 84 "$rel"
        ;;
      profile-self.jpg)
        optimize_one 128 82 "$rel"
        optimize_one 256 84 "$rel"
        ;;
    esac
  done
done

echo "Optimizing soft avatars…"
if [[ -d "$PUBLIC/avatars/soft" ]]; then
  while IFS= read -r -d '' file; do
    rel="${file#"$PUBLIC/"}"
    optimize_one 64 82 "$rel"
    optimize_one 128 84 "$rel"
  done < <(find "$PUBLIC/avatars/soft" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' \) -print0)
fi

count="$(find "$OUT" -type f -name '*.webp' | wc -l | tr -d ' ')"
bytes="$(du -sh "$OUT" | cut -f1)"
echo "Wrote $count WebP derivatives ($bytes) → public/img/"
