// Cuts pieces out of the robot's Onshape export for render.py: one .glb per shot, meshes named by material, in the robot's own coordinates (metres; y up, z to the front).
//   node tools/shots/pick.mjs ../brick-web <output folder> [only these shots]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [web, out, ...only] = process.argv.slice(2), site = resolve(web, 'apps/website'), load = createRequire(resolve(site, 'package.json'));
const { open, walk } = await import(pathToFileURL(resolve(site, 'scripts/cad.mjs'))), { Document, NodeIO } = load('@gltf-transform/core');
const shots = JSON.parse(readFileSync(new URL('shots.json', import.meta.url), 'utf8')), wanted = Object.entries(shots).filter(([n]) => !only.length || only.includes(n));
mkdirSync(out, { recursive: true });
const files = new Map();
function cad(file) {
  if (files.has(file)) return files.get(file);
  const { g, meshOf } = open(pathToFileURL(resolve(web, 'assets/cad', file))), list = [], seen = new Map();
  walk(g, meshOf, (path, node, parts, lo, hi) => {
    const name = path.join(' / '), n = seen.get(name) ?? 0; seen.set(name, n + 1);
    for (const p of parts) list.push({ key: `${name} #${n}`, lo: lo.map((v) => v * 1000), hi: hi.map((v) => v * 1000), look: look(path, p, (g.materials[p.mat]?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1]).map((c) => Math.round(c * 255))), pos: p.world, idx: p.idx });
  });
  files.set(file, list); return list;
}
const hex = (...c) => `plastic-${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
/** What a piece is made of. The colours in the export are the only clue, so this follows robot-model.mjs in brick-web. */
function look(path, p, [r, g, b, a]) {
  const name = path.at(-1) ?? '', spread = Math.max(r, g, b) - Math.min(r, g, b);
  if (a < 255) return 'poly';
  if (r === 178 && g === 110) return 'silicone';
  if (/Artifact/.test(name) || spread > 40 || r > 215) return hex(r, g, b);
  if (r < 90 && (/Roller$|Rhino|Gecko|^Belt/.test(name))) return 'rubber';
  if (/spring|race|bearing|screw|washer|nut|pin|clip|collar|M4 x|LUOSI|Shaft|Pinion/i.test(name)) return 'steel';
  if (r > 90) return 'aluminium';
  return p.plate > 1.5 && p.plate < 4.3 ? 'carbon' : 'printed';
}
const inside = (it, box) => !box || [0, 1, 2].every((i) => { const c = (it.lo[i] + it.hi[i]) / 2; return c >= box[i][0] && c <= box[i][1]; });
for (const [name, s] of wanted) {
  const yes = new RegExp(s.take ?? '.'), no = s.drop && new RegExp(s.drop), found = cad(s.file ?? 'Robot.gltf').filter((i) => yes.test(i.key) && !no?.test(i.key) && inside(i, s.box) && !(s.without && inside(i, s.without)));
  if (!found.length) { console.error(`${name}: nothing matches`); process.exitCode = 1; continue; }
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), by = new Map();
  for (const it of found) { if (!by.has(it.look)) by.set(it.look, []); by.get(it.look).push(it); }
  for (const [mat, items] of by) {
    const pos = new Float32Array(items.reduce((n, i) => n + i.pos.length, 0)), idx = new Uint32Array(items.reduce((n, i) => n + i.idx.length, 0)); let a = 0, b = 0;
    for (const i of items) { pos.set(i.pos, a); for (let k = 0; k < i.idx.length; k++) idx[b + k] = i.idx[k] + a / 3; a += i.pos.length; b += i.idx.length; }
    const prim = doc.createPrimitive().setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf)).setIndices(doc.createAccessor().setArray(idx).setBuffer(buf));
    scene.addChild(doc.createNode(mat).setMesh(doc.createMesh(mat).addPrimitive(prim)));
  }
  writeFileSync(`${out}/${name}.glb`, await new NodeIO().writeBinary(doc));
  console.log(`${name}: ${found.length} pieces`);
}
