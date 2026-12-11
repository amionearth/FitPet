import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/models/pets');
const files = (await readdir(directory)).filter(file => file.endsWith('.glb'));
if (files.length < 5) throw new Error(`Expected at least five GLB animals, found ${files.length}.`);

for (const file of files) {
  const bytes = await readFile(path.join(directory, file));
  if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) throw new Error(`${file}: invalid GLB header.`);
  const jsonLength = bytes.readUInt32LE(12), jsonType = bytes.readUInt32LE(16);
  if (jsonType !== 0x4e4f534a) throw new Error(`${file}: JSON chunk missing.`);
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
  const binHeader = 20 + jsonLength;
  const binaryLength = bytes.readUInt32LE(binHeader), binaryType = bytes.readUInt32LE(binHeader + 4);
  if (binaryType !== 0x004e4942 || binaryLength + 8 + binHeader !== bytes.length) throw new Error(`${file}: binary chunk missing.`);
  if (gltf.asset?.version !== '2.0' || !gltf.scenes?.length || !gltf.nodes?.length || !gltf.meshes?.length) throw new Error(`${file}: scene or mesh structure missing.`);
  for (const view of gltf.bufferViews) if (view.byteOffset + view.byteLength > gltf.buffers[0].byteLength) throw new Error(`${file}: buffer view is out of bounds.`);
  const components = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4, MAT2:4, MAT3:9, MAT4:16 };
  const componentBytes = { 5120:1, 5121:1, 5122:2, 5123:2, 5125:4, 5126:4 };
  for (const accessor of gltf.accessors) {
    if (!Number.isInteger(accessor.count) || accessor.count < 1 || accessor.bufferView >= gltf.bufferViews.length) throw new Error(`${file}: invalid accessor.`);
    const elementBytes = components[accessor.type] * componentBytes[accessor.componentType];
    const view = gltf.bufferViews[accessor.bufferView];
    const stride = view.byteStride ?? elementBytes;
    const accessorEnd = accessor.byteOffset + (accessor.count - 1) * stride + elementBytes;
    if (!elementBytes || accessorEnd > view.byteLength) throw new Error(`${file}: accessor exceeds its buffer view (${accessor.type}, ${accessor.count}).`);
    if ((view.byteOffset + accessor.byteOffset) % componentBytes[accessor.componentType] !== 0) throw new Error(`${file}: accessor is not component-aligned.`);
  }
  if (gltf.animations?.length !== 10) throw new Error(`${file}: expected ten named movement and reaction clips.`);
  const names = new Set(gltf.animations.map(animation => animation.name));
  for (const required of ['Idle','Walk','Run','Happy','Sad','Attack','Special','Hit','Victory','Defeat']) if (!names.has(required)) throw new Error(`${file}: missing ${required} animation.`);
  for (const animation of gltf.animations) for (const sampler of animation.samplers) {
    const input = gltf.accessors[sampler.input], output = gltf.accessors[sampler.output];
    if (input?.type !== 'SCALAR' || !['VEC3','VEC4'].includes(output?.type) || input.count !== output.count) throw new Error(`${file}: invalid animation sample data in ${animation.name}.`);
  }
  console.log(`${file}: valid GLB · ${gltf.nodes.length} nodes · ${gltf.animations.length} animation clips · ${bytes.length} bytes`);
}
