// Makes the light models for the Into The Deep films out of the exports in assets/cad: robot.glb and field.glb, with every mesh named "<what it moves with>|<material>", and tag-11.png to tag-16.png.
//   node tools/deep/model.mjs ../brick-web <output folder>
// The field export has the AprilTag sheets as blank panels. FIRST's own sheets go on them; save them first as <output folder>/apriltags.pdf:
//   https://ftc-resources.firstinspires.org/ftc/archive/2025/game/apriltag-us
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [web, out] = process.argv.slice(2), site = resolve(web, 'apps/website'), load = createRequire(resolve(site, 'package.json')), cad = resolve(import.meta.dirname, '../../assets/cad');
const { open, walk } = await import(pathToFileURL(resolve(site, 'scripts/cad.mjs'))), { Document, NodeIO } = load('@gltf-transform/core'), { MeshoptSimplifier } = load('meshoptimizer');
mkdirSync(out, { recursive: true });
const hex = (...c) => `plastic-${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`, vivid = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) > 40;
// Each rail pair is one step of the slides: its inner rail belongs to the stage before, its outer rail to the next one. Per side of the robot (right, left).
const RAILS = { 5: 0, 8: 1, 1: 2, 7: 3, 6: 0, 2: 1, 3: 2, 4: 3 }, INSERTS = { 4: [1, 3], 1: [2, 1], 2: [3, 2] };
export function mover(name, x) {
  let m;
  if (/^Simon/.test(name)) return /Part 1 #[13]$/.test(name) ? 'hook' : 'hang';
  if ((m = /^(Left|Right) Wheel <([12])>/.exec(name))) return `wheel-${m[1][0].toLowerCase()}${m[2]}`;
  if (/^(4103|Part 16 #[02]|Part 4[23] #|Part 19 #[24]|Part 1 #(35|26|33|70|86|55|57) ?$)/.test(name)) return 'crank';
  if (/^(Part 17 #[02]|Part 19 #[13])/.test(name)) return 'link';
  if (!name.startsWith('Pivot')) return 'base';
  if (/Spur gear/.test(name)) return x > 100 ? 'finger-l' : 'finger-r';
  if (/Claw Final|1910 Series/.test(name)) return 'claw';
  if (/Claw <2>/.test(name)) return 'wrist';
  if (/Arm <1>/.test(name)) return 'arm';
  if ((m = /SAR2XX <(\d)> \/ (in|out)/.exec(name))) return `stage${RAILS[m[1]] + (m[2] === 'out')}`;
  if ((m = /Inserts Assembly <(\d)>/.exec(name))) return `stage${INSERTS[m[1]][+(x > 100)]}`;
  return /Servo Mount|Counter Springing|Extension Spring|1309|Socket Head|Part 1 #[13]$/.test(name) ? 'stage4' : 'stage0';
}
const ROBOT = {
  skip: /^$/, mover,
  look(name, r, g, b, a) { if (a < 255) return 'poly'; if (r === 240 && g === 223) return 'band'; if (vivid(r, g, b) || r > 215) return hex(r, g, b); if (r < 90 && /Rhino|Gecko|Mecanum|Belt/.test(name)) return 'rubber'; return r > 90 ? 'aluminium' : 'printed'; },
};
const FIELD = {
  skip: /Driver Box|Under Tile|Strap/,
  mover: (name, x, i) => /Tag|ID:1/.test(name) && /ID:(1\d)/.test(name) ? `tag-${/ID:(1\d)/.exec(name)[1]}` : /Reef Game Pieces/.test(name) ? `sample-${i}` : 'field',
  look(name, r, g, b, a) { if (/ID:1\d/.test(name)) return 'tag'; if (/Soft Tile/.test(name)) return 'foam'; if (a < 255) return 'poly'; if (/GPA|Line|Corner \d|Beach|Submersible Tape/.test(name) && !/Assembly|Bracket/.test(name)) return vivid(r, g, b) ? (r > b ? 'tape-red' : 'tape-blue') : 'tape-white'; if (/Panel/.test(name) && r > 215) return 'poly'; if (vivid(r, g, b)) return r > 200 && g > 200 ? 'sample-yellow' : r > b ? 'sample-red' : 'sample-blue'; return r > 140 ? 'aluminium' : 'plastic-1c1c1e'; },
};
if (process.argv[1] === import.meta.filename) {
  const files = readdirSync(cad), field = files.find((f) => /^INTO THE DEEP.*Full Field/.test(f));
  for (const [name, file, kind, error, small] of [['robot', 'Into The Deep robot.gltf', ROBOT, .0002, .005], ['field', field, FIELD, .0006, .012]]) {
    const { g, meshOf } = open(pathToFileURL(resolve(cad, file))), simple = new Map(), groups = new Map(), seen = new Map(); let n = 0, pieces = 0;
    walk(g, meshOf, (path, node, parts, lo, hi) => {
      const full = path.join(' / '), k = seen.get(full) ?? 0, key = `${full} #${k}`; seen.set(full, k + 1); if (/Reef Game Pieces/.test(full)) pieces++;
      if (kind.skip.test(full) || Math.max(...hi.map((h, i) => h - lo[i])) < small) return;
      for (const p of parts) {
        if (!simple.has(p.idx)) simple.set(p.idx, MeshoptSimplifier.simplify(p.idx, p.pos, 3, 0, error, ['ErrorAbsolute', 'Prune'])[0]);
        const idx = simple.get(p.idx); if (!idx.length) continue;
        const c = (g.materials[p.mat]?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1]).map((v) => Math.round(v * 255)), to = `${kind.mover(key, (lo[0] + hi[0]) * 500, pieces)}|${kind.look(key, ...c)}`;
        if (!groups.has(to)) groups.set(to, []); groups.get(to).push({ pos: p.world, idx }); n += idx.length / 3;
      }
    });
    const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
    for (const [key, items] of groups) {
      const P = [], I = []; for (const i of items) { const at = new Map(); for (const v of i.idx) { if (!at.has(v)) { at.set(v, P.length / 3); P.push(i.pos[v * 3], i.pos[v * 3 + 1], i.pos[v * 3 + 2]); } I.push(at.get(v)); } }
      scene.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(doc.createPrimitive().setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(P)).setBuffer(buf)).setIndices(doc.createAccessor().setArray(new Uint32Array(I)).setBuffer(buf)))));
    }
    writeFileSync(`${out}/${name}.glb`, await new NodeIO().writeBinary(doc)); console.log(name, Math.round(n), 'triangles', [...new Set([...groups.keys()].filter((x) => !x.startsWith('sample-')))].join(' '));
  }
  // the page with each tag, found by its own words
  const pages = execFileSync('pdftotext', ['-layout', `${out}/apriltags.pdf`, '-'], { encoding: 'utf8' }).split('\f');
  for (let id = 11; id <= 16; id++) { const p = pages.findIndex((t) => t.includes(`AprilTag ID: ${id}`)) + 1; if (!p) throw new Error(`No sheet for AprilTag ${id}`); execFileSync('pdftoppm', ['-r', '110', '-png', '-singlefile', '-f', p, '-l', p, `${out}/apriltags.pdf`, `${out}/tag-${id}`].map(String)); }
}
