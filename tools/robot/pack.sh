#!/bin/bash
# Turns the renders from render.py into what the site loads.
#   tools/robot/pack.sh <render folder>    packs whatever is in there: covers, hero, top, wire, shell, inside/ and drive/
set -euo pipefail
shopt -s nullglob
in=$1; root=$(cd "$(dirname "$0")/../.." && pwd); out=$root/src/assets/robot; mkdir -p "$out"; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
one() { # file name width height: a picture in two sizes
  cwebp -quiet -q 80 -alpha_q 88 -m 6 -resize "$3" "$4" "$1" -o "$out/$2.webp"
  cwebp -quiet -q 80 -alpha_q 85 -m 6 -resize $(($3 / 2)) $(($4 / 2)) "$1" -o "$out/$2-s.webp"
}
for f in "$in"/cover-*.png "$in"/wire.pn[g]; do one "$f" "$(basename "$f" .png)" 1400 876 & done
[ -f "$in/hero.png" ] && one "$in/hero.png" hero 1920 1200 &
[ -f "$in/top.png" ] && one "$in/top.png" top 640 640 &
if [ -d "$in/build" ]; then
  # a whole picture every 5, so that dragging through the film stays quick
  cp "$in/build.json" "$out/build.json"; cwebp -quiet -q 80 -alpha_q 90 -m 6 -resize 420 420 "$in/detail.png" -o "$out/build-detail.webp" &
  make() { ffmpeg -v error -y -f lavfi -i color=0x000000:s=1280x960:r=30 -framerate 30 -i "$in/build/%04d.png" -filter_complex "[0][1]overlay=shortest=1,scale=$1,format=yuv420p" -c:v libx264 -preset slow -crf "$2" -g 5 -keyint_min 5 -sc_threshold 0 -bf 0 -movflags +faststart -an "$out/$3.mp4"; }
  make 1280:960 22 build & make 800:600 24 build-s &
  last=$(ls "$in/build" | tail -1); cwebp -quiet -q 80 -alpha_q 88 -m 6 "$in/build/$last" -o "$out/build.webp" &
fi
[ -f "$in/shell.png" ] && { one "$in/shell.png" shell 1600 1326; cp "$in/spots.json" "$out/spots.json"; } &
if [ -d "$in/inside" ]; then
  # transparent pictures, laid on black so that the edges stay soft
  peek() { ffmpeg -v error -y -f lavfi -i color=0x000000:s=1600x1326:r=30 -framerate 30 -i "$in/inside/%04d.png" -filter_complex "[0][1]overlay=shortest=1,scale=$1,format=yuv420p" -c:v libx264 -preset slow -crf "$2" -movflags +faststart -an "$out/$3.mp4"; }
  peek 1600:1326 24 inside & peek 840:696 25 inside-s & ffmpeg -v error -y -f lavfi -i color=0x000000:s=1600x1326 -i "$in/inside/0000.png" -filter_complex "[0][1]overlay=shortest=1" -frames:v 1 "$tmp/inside.png" && cwebp -quiet -q 76 -m 6 -resize 1200 995 "$tmp/inside.png" -o "$out/inside.webp" &
fi
if [ -d "$in/drive" ]; then
  cp "$in/drive.json" "$out/drive.json"; cwebp -quiet -q 78 -resize 720 667 "$in/drive/0024.png" -o "$out/drive.webp" &
  # at two thirds of real speed (20 renders a second), with made-up pictures in between for 60 a second. DriveFilm.astro counts on the 20.
  # the first picture comes again at the end, so that the loop's join is smooth too
  ffmpeg -v error -y -framerate 20 -i "$in/drive/%04d.png" -framerate 20 -i "$in/drive/0000.png" -filter_complex "[0][1]concat=n=2:v=1,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none" -c:v libx264 -qp 0 -preset ultrafast "$tmp/drive.mkv"
  film() { ffmpeg -v error -y -i "$tmp/drive.mkv" -vf "scale=$1,format=yuv420p" -c:v libx264 -preset slow -crf "$2" -movflags +faststart -an "$out/$3.mp4"; }
  film 1080:1000 23 drive & film 640:592 25 drive-s &
fi
wait
node -e '
const fs=require("fs"),d=process.argv[1],o={};for(const f of fs.readdirSync(d).sort()){const n=/^(.*)\.webp$/.exec(f)?.[1];if(!n||n.endsWith("-s")||!fs.existsSync(`${d}/${n}-s.webp`))continue;o[n]=n==="hero"?[1920,1200]:n==="top"?[640,640]:n==="shell"?[1600,1326]:[1400,876]}
fs.writeFileSync(d+"/sizes.json",JSON.stringify(o,null,1)+"\n")' "$out"
ls -l "$out" | awk '{s+=$5} END {print s, "bytes in total"}'
