#!/bin/bash
# pack.sh <folder with .png and boxes.json from render.py>: makes the small pictures the site loads
cd "$(dirname "$0")/../.." && mkdir -p src/assets/shots
for f in "$1"/*.png; do n=$(basename "$f" .png); grep -q "\"$n\":" tools/shots/shots.json && cwebp -quiet -q 82 -alpha_q 90 -m 6 "$f" -o "src/assets/shots/$n.webp"; done
node -e 'const fs=require("fs"),old="src/assets/shots/boxes.json",b={...JSON.parse(fs.readFileSync(old)),...JSON.parse(fs.readFileSync(process.argv[1]+"/boxes.json"))},s=Object.keys(JSON.parse(fs.readFileSync("tools/shots/shots.json")));fs.writeFileSync("src/assets/shots/boxes.json","{\n"+s.filter(k=>b[k]).map(k=>` "${k}": ${JSON.stringify(b[k])}`).join(",\n")+"\n}\n")' "$1"
