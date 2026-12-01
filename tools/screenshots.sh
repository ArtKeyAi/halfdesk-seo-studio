#!/usr/bin/env bash
# Every page in light and dark at 1024, 1280 and 1920 px on the demo data, and at 1280 px on empty and worst data.
cd "$(dirname "$0")/.." || exit 1
PAGES="home keywords content links backlinks authority rankings health voice activity settings"
for page in $PAGES; do
  for theme in light dark; do
    for width in 1024 1280 1920; do
      npx dashagent screenshot --page "$page" --width "$width" --height 1080 --theme "$theme" --out "screenshots/$page-demo-$theme-$width.png" --json > /dev/null 2>&1 || echo "failed: $page $theme $width"
    done
  done
  for data in empty worst; do
    npx dashagent screenshot --page "$page" --data "$data" --width 1280 --height 1080 --out "screenshots/$page-$data-light-1280.png" --json > /dev/null 2>&1 || echo "failed: $page $data"
  done
done
echo done
