// Cuts pieces out of the robot's Onshape export for render.py: one .glb per shot, meshes named by material, in the robot's own coordinates (metres; y up, z to the front).
//   node tools/shots/pick.mjs ../brick-web <output folder> [only these shots]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [web, out, ...only] = process.argv.slice(2), site = resolve(web, 'apps/website'), load = createRequire(resolve(site, 'package.json'));
const { open, walk } = await import(pathToFileURL(resolve(site, 'scripts/cad.mjs'))), { Document, NodeIO } = load('@gltf-transform/core');
const shots = JSON.parse(readFileSync(new URL('shots.json', import.meta.url), 'utf8')), wanted = Object.entries(shots).filter(([n]) => !only.length || only.includes(n));
mkdirSync(out, { recursive: true });
// the print on the polycarbonate plate at the back of the new robot
execFileSync('pdftoppm', ['-r', '190', '-png', '-singlefile', resolve(import.meta.dirname, '../../assets/cad/backplate design 1.pdf'), resolve(out, 'decal-back')]);
const files = new Map();
function cad(file) {
  if (files.has(file)) return files.get(file);
  const here = resolve(import.meta.dirname, '../../assets/cad', file), { g, meshOf } = open(pathToFileURL(existsSync(here) ? here : resolve(web, 'assets/cad', file))), list = [], seen = new Map();
  walk(g, meshOf, (path, node, parts, lo, hi) => {
    const name = path.join(' / '), n = seen.get(name) ?? 0; seen.set(name, n + 1);
    if (file === BEE && path.at(-1) === 'Pollen') { for (const p of parts) p.world = seat(p.world, lo, hi); const all = parts.map((p) => p.world); for (const i of [0, 1, 2]) { lo[i] = Infinity; hi[i] = -Infinity; for (const w of all) for (let k = i; k < w.length; k += 3) { lo[i] = Math.min(lo[i], w[k]); hi[i] = Math.max(hi[i], w[k]); } } }
    for (const p of parts) list.push({ key: `${name} #${n}`, lo: lo.map((v) => v * 1000), hi: hi.map((v) => v * 1000), look: look(file, path, p, (g.materials[p.mat]?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1]).map((c) => Math.round(c * 255))), pos: p.world, idx: p.idx });
  });
  files.set(file, list); return list;
}
const BEE = 'BioBuzz robot.gltf';
// The balls in this season's CAD are smaller than the real ones, so they float apart and the top one sits in the stopper.
// Here they have the size the robot was drawn for (their distance in the CAD) and rest against each other, the top one right under the stopper. [y, z] in metres, from the front.
const BALL = .0727, BALLS = [[.0409, .3215], [.0623, .252], [.0838, .1825], [.124, .122]];
function seat(pos, lo, hi) {
  const mid = lo.map((v, i) => (v + hi[i]) / 2), k = BALL / (hi[1] - lo[1]), near = BALLS.map(([, z], i) => [Math.abs([.3039, .2344, .165, .1181][i] - mid[2]), i]).sort((a, b) => a[0] - b[0])[0][1], to = [0, ...BALLS[near]];
  return pos.map((v, i) => (v - mid[i % 3]) * k + to[i % 3]);
}
const hex = (...c) => `plastic-${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
/** What a piece is made of. The colours in the export are the only clue, so this follows robot-model.mjs in brick-web. */
function look(file, path, p, [r, g, b, a]) {
  const name = path.at(-1) ?? '', spread = Math.max(r, g, b) - Math.min(r, g, b);
  if (a < 255) return file === BEE && name === 'Part 20' ? 'poly-back' : 'poly';
  if (r === 241 && g === 198 && b === 136) return 'birch'; // this season's robot: 5 mm plywood, and no carbon fibre
  if (r === 178 && g === 110) return 'silicone';
  if (/Pollen/.test(name)) return 'plastic-ffd51c';
  if (/Artifact|Nectar/.test(name) || spread > 40 || r > 215) return hex(r, g, b);
  if (r < 90 && (/Roller$|Rhino|Gecko|^Belt/.test(name))) return 'rubber';
  if (/spring|race|bearing|screw|washer|nut|pin|clip|collar|M4 x|LUOSI|Shaft|Pinion/i.test(name)) return 'steel';
  if (r > 90) return 'aluminium';
  return p.plate > 1.5 && p.plate < 4.3 && file === 'Robot.gltf' ? 'carbon' : 'printed';
}
const inside = (it, box) => !box || [0, 1, 2].every((i) => { const c = (it.lo[i] + it.hi[i]) / 2; return c >= box[i][0] && c <= box[i][1]; });
for (const [name, s] of wanted) {
  const yes = new RegExp(s.take ?? '.'), no = s.drop && new RegExp(s.drop), found = cad(s.file ?? 'Robot.gltf').filter((i) => yes.test(i.key) && !no?.test(i.key) && inside(i, s.box) && !(s.without && inside(i, s.without)));
  if (!found.length) { console.error(`${name}: nothing matches`); process.exitCode = 1; continue; }
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), by = new Map();
  const lit = s.lit && new RegExp(s.lit); // with `lit`, everything else turns into dark glass
  for (const it of found) { const look = lit && !lit.test(it.key) ? 'glass' : it.look; if (!by.has(look)) by.set(look, []); by.get(look).push(it); }
  for (const [mat, items] of by) {
    const pos = new Float32Array(items.reduce((n, i) => n + i.pos.length, 0)), idx = new Uint32Array(items.reduce((n, i) => n + i.idx.length, 0)); let a = 0, b = 0;
    for (const i of items) { pos.set(i.pos, a); for (let k = 0; k < i.idx.length; k++) idx[b + k] = i.idx[k] + a / 3; a += i.pos.length; b += i.idx.length; }
    const prim = doc.createPrimitive().setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf)).setIndices(doc.createAccessor().setArray(idx).setBuffer(buf));
    scene.addChild(doc.createNode(mat).setMesh(doc.createMesh(mat).addPrimitive(prim)));
  }
  writeFileSync(`${out}/${name}.glb`, await new NodeIO().writeBinary(doc));
  console.log(`${name}: ${found.length} pieces`);
}
