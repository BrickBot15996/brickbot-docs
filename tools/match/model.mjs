// Makes the light models for the match film out of the team's Onshape exports in assets/cad: robot.glb and field.glb, with every mesh named "<what it moves with>|<material>".
//   node tools/match/model.mjs ../brick-web <output folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [web, out] = process.argv.slice(2), site = resolve(web, 'apps/website'), load = createRequire(resolve(site, 'package.json')), cad = resolve(import.meta.dirname, '../../assets/cad');
const { open, walk } = await import(pathToFileURL(resolve(site, 'scripts/cad.mjs'))), { Document, NodeIO } = load('@gltf-transform/core'), { MeshoptSimplifier } = load('meshoptimizer');
mkdirSync(out, { recursive: true });
const hex = (...c) => `plastic-${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
const ROBOT = {
  // the parts that stand in for something else, and the balls, which the film moves itself
  skip: /PARTS DO NOT USE|Pollen/,
  mover: (path) => path[0].startsWith('X Contact') ? 'turret' : /^(left|right) wheel <[12]>/.test(path[1] ?? '') ? path[1].replace(/^(\w)\w+ wheel <(\d)>/, 'wheel-$1$2') : /^Part (34|35|50|54)$/.test(path.at(-1)) && path.length === 2 ? 'ramp' : 'body',
  look(name, p, r, g, b, a) { // as in tools/shots/pick.mjs
    if (a < 255) return name === 'Part 20' ? 'poly-back' : 'poly';
    if (r === 241 && g === 198) return 'birch';
    if (Math.max(r, g, b) - Math.min(r, g, b) > 40 || r > 215) return hex(r, g, b);
    if (r < 90 && /Roller$|Rhino|Gecko|^Belt/.test(name)) return 'rubber';
    return r > 90 ? 'aluminium' : 'printed';
  },
};
const FIELD = {
  skip: /Pollen|Nectar|Gaffer Tape, \w+, 1in Wide, (54|94)|Artifact Tray/,
  mover: (path) => { const all = path.join('/'); return /Red Hive/.test(all) ? 'hive-red' : /Blue Hive/.test(all) ? 'hive-blue' : 'field'; },
  look(name, p, r, g, b, a) {
    if (/Soft Tiles/.test(name)) return 'foam';
    if (a < 255) return 'poly';
    if (/Panel Sticker/.test(name)) return 'plastic-ffd51c';
    if (/Tape/.test(name)) return r > b ? 'tape-red' : 'tape-blue';
    if (Math.max(r, g, b) - Math.min(r, g, b) > 40) return hex(r, g, b);
    return r > 140 ? 'aluminium' : 'plastic-1c1c1e';
  },
};
for (const [name, file, kind, error, small] of [['robot', 'BioBuzz robot.gltf', ROBOT, .0005, .005], ['field', 'BioBuzz field.gltf', FIELD, .0008, .01]]) {
  const { g, meshOf } = open(pathToFileURL(resolve(cad, file))), simple = new Map(), groups = new Map(); let n = 0;
  walk(g, meshOf, (path, node, parts, lo, hi) => {
    const ball = name === 'field' && /(Pollen|Nectar)$/.exec(path.at(-1))?.[1].toLowerCase();
    if (ball && !groups.has(`${ball}|ball`)) { // one of each, around zero
      const mid = lo.map((v, i) => (v + hi[i]) / 2); groups.set(`${ball}|ball`, parts.map((p) => ({ pos: p.world.map((v, i) => v - mid[i % 3]), idx: MeshoptSimplifier.simplify(p.idx, p.pos, 3, 0, .0004, ['ErrorAbsolute'])[0] })));
    }
    if (kind.skip.test(path.join('/')) || Math.max(...hi.map((h, i) => h - lo[i])) < small) return;
    for (const p of parts) {
      if (!simple.has(p.idx)) simple.set(p.idx, MeshoptSimplifier.simplify(p.idx, p.pos, 3, 0, error, ['ErrorAbsolute', 'Prune'])[0]);
      const idx = simple.get(p.idx); if (!idx.length) continue;
      const c = (g.materials[p.mat]?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1]).map((v) => Math.round(v * 255)), key = `${kind.mover(path)}|${kind.look(name === 'field' ? path.join('/') : path.at(-1), p, ...c)}`;
      if (!groups.has(key)) groups.set(key, []); groups.get(key).push({ pos: p.world, idx }); n += idx.length / 3;
    }
  });
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
  for (const [key, items] of groups) {
    const P = [], I = []; for (const i of items) { const seen = new Map(); for (const v of i.idx) { if (!seen.has(v)) { seen.set(v, P.length / 3); P.push(i.pos[v * 3], i.pos[v * 3 + 1], i.pos[v * 3 + 2]); } I.push(seen.get(v)); } }
    scene.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(doc.createPrimitive().setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(P)).setBuffer(buf)).setIndices(doc.createAccessor().setArray(new Uint32Array(I)).setBuffer(buf)))));
  }
  writeFileSync(`${out}/${name}.glb`, await new NodeIO().writeBinary(doc)); console.log(name, Math.round(n), 'triangles', [...groups.keys()].join(' '));
}
