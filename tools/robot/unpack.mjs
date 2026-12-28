// Turns the website's robot model into a plain .glb that Blender can open, with every part still named "<mover>|<material>".
//   cd ../brick-web/apps/website && node scripts/robot-model.mjs --keep-hidden <folder>
//   node tools/robot/unpack.mjs ../brick-web/apps/website <folder>/robot.bin <out.glb>
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';
const [site, src, out] = process.argv.slice(2), load = createRequire(resolve(site, 'package.json'));
const { NodeIO } = load('@gltf-transform/core'), { EXTMeshoptCompression, KHRMeshQuantization } = load('@gltf-transform/extensions'), { dequantize } = load('@gltf-transform/functions'), { MeshoptDecoder } = load('meshoptimizer');
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.readBinary(new Uint8Array(gunzipSync(readFileSync(src))));
await doc.transform(dequantize());
for (const e of doc.getRoot().listExtensionsUsed()) e.dispose();
await io.write(out, doc);
for (const n of doc.getRoot().listNodes()) console.log(n.getName() || n.getMesh()?.getName(), n.getMesh()?.listPrimitives().reduce((s, p) => s + p.getAttribute('POSITION').getCount() / 3, 0));
