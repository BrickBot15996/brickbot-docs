#!/bin/bash
# Turns the match film from render.py into what the site loads: the film in two sizes, its first picture, and the points with their times.
#   tools/match/pack.sh <folder with the pictures> <frames.json>
#   tools/match/pack.sh floor <picture>    the empty field from above (render.py with the camera at 0,-.06,60 and lens 566), cut to the walls
set -euo pipefail
if [ "$1" = floor ]; then cwebp -quiet -q 80 -m 6 -crop 22 22 956 956 -resize 900 900 "$2" -o "$(dirname "$0")/../../src/assets/match/floor.webp"; exit; fi
in=$1; root=$(cd "$(dirname "$0")/../.." && pwd); out=$root/src/assets/match; mkdir -p "$out"
# a whole picture every second, so that dragging through the film stays quick
film() { ffmpeg -v error -y -framerate 24 -i "$in/%04d.png" -vf "scale=$1,format=yuv420p" -c:v libx264 -preset slow -crf "$2" -g 24 -keyint_min 24 -sc_threshold 0 -bf 0 -movflags +faststart -an "$out/$3.mp4"; }
film 1280:960 31 match & film 720:540 30 match-s &
cwebp -quiet -q 80 -m 6 "$in/0000.png" -o "$out/match.webp" &
python3 - "$2" "$out/match.json" <<'P' &
import json, sys
seen = {}
for at, side, points, what in json.load(open(sys.argv[1]))['scores']: seen[at, side, what] = seen.get((at, side, what), 0) + points  # two robots that park together are one line
json.dump([dict(at=at, side=side, points=p, text=what) for (at, side, what), p in seen.items()], open(sys.argv[2], 'w'), separators=(',', ':'))
P
wait; ls -l "$out"
