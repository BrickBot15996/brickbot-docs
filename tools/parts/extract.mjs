// Takes single parts out of an Onshape .gltf, for render.py.
//   node tools/parts/extract.mjs <file.gltf> <output folder> [name=pattern ...]     no patterns: list the parts in the file
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const [file, out, ...wanted] = process.argv.slice(2);
const g = JSON.parse(readFileSync(file, 'utf8')), uri = g.buffers[0].uri, bin = Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');
const TYPES = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const read = (i, n) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = TYPES[a.componentType], at = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new T(bin.buffer.slice(at, at + a.count * n * T.BYTES_PER_ELEMENT)); };
if (!wanted.length) { const n = new Map(); for (const x of g.nodes) if (x.mesh !== undefined) n.set(x.name, (n.get(x.name) ?? 0) + 1); for (const [k, c] of n) console.log(`${c}× ${k}`); process.exit(); }
mkdirSync(out, { recursive: true });
for (const w of wanted) {
  const at = w.indexOf('='), name = w.slice(0, at), re = new RegExp(w.slice(at + 1)), node = g.nodes.find((n) => n.mesh !== undefined && re.test(n.name));
  if (!node) { console.error(`nothing matches ${re}`); process.exitCode = 1; continue; }
  const pos = [], faces = [], seen = new Map();
  for (const p of g.meshes[node.mesh].primitives) {
    const v = read(p.attributes.POSITION, 3), idx = read(p.indices, 1), map = [];
    for (let k = 0; k < v.length; k += 3) { const mm = [v[k], v[k + 1], v[k + 2]].map((x) => Math.round(x * 1e6) / 1e3), key = mm.join(); let i = seen.get(key); if (i === undefined) { i = pos.length; seen.set(key, i); pos.push(mm); } map.push(i); }
    for (let k = 0; k < idx.length; k += 3) { const f = [map[idx[k]], map[idx[k + 1]], map[idx[k + 2]]]; if (new Set(f).size === 3) faces.push(f); }
  }
  writeFileSync(`${out}/${name}.ply`, `ply\nformat ascii 1.0\nelement vertex ${pos.length}\nproperty float x\nproperty float y\nproperty float z\nelement face ${faces.length}\nproperty list uchar int vertex_indices\nend_header\n${pos.map((p) => p.join(' ')).join('\n')}\n${faces.map((f) => `3 ${f.join(' ')}`).join('\n')}\n`);
  console.log(`${name}: ${node.name}, ${faces.length} triangles`);
}
