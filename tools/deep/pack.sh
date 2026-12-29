#!/bin/bash
# pack.sh <folder with the pictures of one film from film.py> <sample|up|out>: makes the film in two sizes and its first picture
set -euo pipefail
in=$1; out=$(cd "$(dirname "$0")/../.." && pwd)/src/assets/deep; mkdir -p "$out"
# a whole picture every 6, so that dragging through the film stays quick
case $2 in up) big=600; cut=crop=600:960:135:0,;; *) big=1280; cut=;; esac; q=25; [ "$2" = sample ] && q=29  # going up it is tall and narrow
film() { ffmpeg -v error -y -framerate 24 -i "$in/%04d.png" -vf "${cut}scale=$1:-2,format=yuv420p" -c:v libx264 -preset slow -crf "$2" -g 6 -keyint_min 6 -sc_threshold 0 -bf 0 -movflags +faststart -an "$out/$3.mp4"; }
film $big $q "$2" & film $((big > 720 ? 720 : 400)) $((q + 1)) "$2-s" & cwebp -quiet -q 80 -m 6 ${cut:+-crop 135 0 600 960} "$in/0000.png" -o "$out/$2.webp" & wait
ls -l "$out"
