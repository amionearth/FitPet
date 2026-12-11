import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'public', 'models', 'pets');
const accessors = [];
const bufferViews = [];
const chunks = [];
let byteLength = 0;

function appendBuffer(data, componentType, type, target, min, max) {
  const bytes = Buffer.from(data);
  const padding = (4 - byteLength % 4) % 4;
  if (padding) { chunks.push(Buffer.alloc(padding)); byteLength += padding; }
  const bufferView = bufferViews.length;
  bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: bytes.length, target });
  chunks.push(bytes); byteLength += bytes.length;
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type];
  const componentBytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[componentType];
  const count = bytes.length / (components * componentBytes);
  if (!Number.isInteger(count)) throw new Error(`Accessor byte length ${bytes.length} is invalid for ${type}/${componentType}.`);
  const accessor = accessors.length;
  const definition = { bufferView, byteOffset: 0, componentType, count, type };
  if (min) definition.min = min;
  if (max) definition.max = max;
  accessors.push(definition);
  return accessor;
}

function floatAccessor(values, type, target, min, max) {
  const buffer = Buffer.alloc(values.length * 4);
  values.forEach((value, index) => buffer.writeFloatLE(value, index * 4));
  return appendBuffer(buffer, 5126, type, target, min, max);
}

function indexAccessor(values) {
  const buffer = Buffer.alloc(values.length * 2);
  values.forEach((value, index) => buffer.writeUInt16LE(value, index * 2));
  return appendBuffer(buffer, 5123, 'SCALAR', 34963);
}

function sphere() {
  const vertices = [], normals = [], indices = [], slices = 8, rings = 6;
  for (let ring = 0; ring <= rings; ring++) {
    const phi = Math.PI * ring / rings;
    for (let slice = 0; slice <= slices; slice++) {
      const theta = 2 * Math.PI * slice / slices;
      const x = Math.sin(phi) * Math.cos(theta), y = Math.cos(phi), z = Math.sin(phi) * Math.sin(theta);
      vertices.push(x, y, z); normals.push(x, y, z);
    }
  }
  for (let ring = 0; ring < rings; ring++) for (let slice = 0; slice < slices; slice++) {
    const a = ring * (slices + 1) + slice, b = a + slices + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return { vertices, normals, indices };
}

function cone() {
  const vertices = [], normals = [], indices = [], sides = 8;
  for (let side = 0; side < sides; side++) {
    const a = side * Math.PI * 2 / sides, b = (side + 1) * Math.PI * 2 / sides;
    const pa = [Math.cos(a), -0.5, Math.sin(a)], pb = [Math.cos(b), -0.5, Math.sin(b)], tip = [0, 0.5, 0];
    const normal = [Math.cos((a + b) / 2), 0.5, Math.sin((a + b) / 2)];
    const length = Math.hypot(...normal);
    for (const point of [pa, pb, tip]) { vertices.push(...point); normals.push(normal[0] / length, normal[1] / length, normal[2] / length); }
    const start = side * 3; indices.push(start, start + 1, start + 2);
  }
  return { vertices, normals, indices };
}

function cylinder() {
  const vertices = [], normals = [], indices = [], sides = 8;
  for (let side = 0; side <= sides; side++) {
    const angle = side * Math.PI * 2 / sides, x = Math.cos(angle), z = Math.sin(angle);
    vertices.push(x, -0.5, z, x, 0.5, z); normals.push(x, 0, z, x, 0, z);
  }
  for (let side = 0; side < sides; side++) {
    const start = side * 2; indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
  }
  return { vertices, normals, indices };
}

function box() {
  const vertices = [], normals = [], indices = [];
  const faces = [
    [[0.5,0,0],[0,-1,0],[[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,-1,-1]]],
    [[0,0.5,0],[0,1,0],[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]]],
    [[0,0,0.5],[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],
    [[0,0,-0.5],[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]],
    [[0.5,0,0],[1,0,0],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],
    [[-0.5,0,0],[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],
  ];
  for (const [, normal, points] of faces) {
    const start = vertices.length / 3;
    for (const point of points) { vertices.push(...point); normals.push(...normal); }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  return { vertices, normals, indices };
}

const geometries = { sphere: sphere(), cone: cone(), cylinder: cylinder(), box: box() };
const animals = [
  { id:'dog', body:[0.70,0.40,0.27,1], light:[0.93,0.78,0.55,1], dark:[0.34,0.20,0.12,1], nose:[0.10,0.08,0.08,1], ear:'floppy', bodyScale:[0.57,0.50,0.78], tailScale:[0.16,0.32,0.17] },
  { id:'cat', body:[0.46,0.49,0.54,1], light:[0.80,0.82,0.83,1], dark:[0.28,0.30,0.34,1], nose:[0.87,0.49,0.56,1], ear:'pointed', bodyScale:[0.48,0.52,0.62], tailScale:[0.13,0.46,0.13] },
  { id:'fox', body:[0.91,0.36,0.12,1], light:[0.98,0.83,0.62,1], dark:[0.34,0.20,0.13,1], nose:[0.13,0.10,0.08,1], ear:'pointed', bodyScale:[0.52,0.48,0.70], tailScale:[0.27,0.38,0.36] },
  { id:'rabbit', body:[0.86,0.78,0.65,1], light:[0.98,0.91,0.82,1], dark:[0.58,0.48,0.40,1], nose:[0.91,0.53,0.61,1], ear:'long', bodyScale:[0.49,0.53,0.57], tailScale:[0.16,0.16,0.16] },
  { id:'bear', body:[0.47,0.29,0.17,1], light:[0.77,0.56,0.37,1], dark:[0.25,0.15,0.10,1], nose:[0.09,0.07,0.06,1], ear:'round', bodyScale:[0.65,0.59,0.66], tailScale:[0.15,0.15,0.15] },
  { id:'bird', body:[0.26,0.58,0.72,1], light:[0.91,0.78,0.42,1], dark:[0.11,0.23,0.32,1], nose:[0.98,0.56,0.14,1], ear:'wing', bodyScale:[0.53,0.60,0.56], tailScale:[0.16,0.24,0.22] },
];

function quaternionZ(angle) { return [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)]; }
function addPet(pet) {
  bufferViews.length = 0; accessors.length = 0; chunks.length = 0;
  byteLength = 0;
  const materials = [pet.body, pet.light, pet.dark, pet.nose].map(color => ({ pbrMetallicRoughness: { baseColorFactor: color, metallicFactor: 0.02, roughnessFactor: 0.78 }, doubleSided: false }));
  const meshCache = new Map(), nodes = [{ name:`${pet.id} rig`, children:[] }], nodeIndex = {};
  const makeMesh = (shape, material) => {
    const key = `${shape}-${material}`;
    if (meshCache.has(key)) return meshCache.get(key);
    const geo = geometries[shape], pos = floatAccessor(geo.vertices, 'VEC3', 34962, [-1,-1,-1], [1,1,1]);
    const norm = floatAccessor(geo.normals, 'VEC3', 34962);
    const ind = indexAccessor(geo.indices);
    const index = meshCache.size;
    gltfMeshes.push({ name:`${pet.id}-${shape}-${material}`, primitives:[{ attributes:{ POSITION:pos,NORMAL:norm }, indices:ind, material }] });
    meshCache.set(key,index);
    return index;
  };
  const gltfMeshes = [];
  const part = (name, shape, material, translation, scale, rotation) => {
    const node = { name, mesh:makeMesh(shape,material), translation, scale, ...(rotation ? { rotation } : {}) };
    const index = nodes.length; nodes.push(node); nodes[0].children.push(index); nodeIndex[name]=index; return index;
  };
  const coat=0, light=1, dark=2, nose=3;
  const bodyNode=part('body','sphere',coat,[0,0.80,0],[...pet.bodyScale]);
  part('chest','sphere',light,[0,0.78,0.39],[0.32,0.38,0.20]);
  const headNode=part('head','sphere',coat,[0,1.47,0.31],[0.40,0.40,0.38]);
  part('muzzle','sphere',light,[0,1.33,0.65],[0.23,0.17,0.18]);
  part('nose','sphere',nose,[0,1.39,0.81],[0.075,0.06,0.055]);
  part('eye-left','sphere',dark,[-0.16,1.54,0.63],[0.055,0.065,0.035]);
  part('eye-right','sphere',dark,[0.16,1.54,0.63],[0.055,0.065,0.035]);
  let tailNode;
  if (pet.id==='bird') {
    part('beak','cone',nose,[0,1.34,0.70],[0.18,0.24,0.18],[0.7071,0,0,0.7071]);
    part('wing-left','sphere',light,[-0.41,0.89,0.02],[0.22,0.36,0.45]);
    part('wing-right','sphere',light,[0.41,0.89,0.02],[0.22,0.36,0.45]);
  } else {
    if (pet.ear==='floppy') {
      part('ear-left','sphere',dark,[-0.34,1.48,0.24],[0.13,0.26,0.12],quaternionZ(-0.55));
      part('ear-right','sphere',dark,[0.34,1.48,0.24],[0.13,0.26,0.12],quaternionZ(0.55));
    } else if (pet.ear==='pointed') {
      part('ear-left','cone',coat,[-0.23,1.82,0.23],[0.23,0.36,0.20]);
      part('ear-right','cone',coat,[0.23,1.82,0.23],[0.23,0.36,0.20]);
      part('ear-inner-left','cone',light,[-0.23,1.83,0.34],[0.12,0.21,0.08]);
      part('ear-inner-right','cone',light,[0.23,1.83,0.34],[0.12,0.21,0.08]);
    } else if (pet.ear==='long') {
      part('ear-left','sphere',coat,[-0.20,1.98,0.18],[0.12,0.42,0.12],quaternionZ(-0.12));
      part('ear-right','sphere',coat,[0.20,1.98,0.18],[0.12,0.42,0.12],quaternionZ(0.12));
      part('ear-inner-left','sphere',light,[-0.20,1.98,0.285],[0.055,0.31,0.04],quaternionZ(-0.12));
      part('ear-inner-right','sphere',light,[0.20,1.98,0.285],[0.055,0.31,0.04],quaternionZ(0.12));
    } else {
      part('ear-left','sphere',coat,[-0.30,1.72,0.20],[0.16,0.17,0.13]);
      part('ear-right','sphere',coat,[0.30,1.72,0.20],[0.16,0.17,0.13]);
    }
  }
  const tailPosition=pet.id==='fox'?[-0.05,0.94,-0.73]:pet.id==='cat'?[0,1.10,-0.57]:pet.id==='dog'?[-0.05,0.95,-0.73]:pet.id==='bird'?[0,0.87,-0.53]:pet.id==='rabbit'?[0,0.82,-0.55]:[0,0.79,-0.58];
  tailNode=part('tail','sphere',pet.id==='fox'?light:coat,tailPosition,pet.tailScale,quaternionZ(-0.4));
  if (pet.id==='fox') part('tail-tip','sphere',light,[-0.05,0.96,-0.94],[0.17,0.23,0.15]);
  const legScale=pet.id==='bird'?[0.08,0.25,0.08]:[0.15,0.34,0.15];
  const legNodes=[];
  for (const [name,x,z] of [['leg-front-left',-0.27,0.39],['leg-front-right',0.27,0.39],['leg-back-left',-0.27,-0.42],['leg-back-right',0.27,-0.42]]) {
    const index=part(name,pet.id==='bird'?'cylinder':'cylinder',pet.id==='bird'?nose:coat,[x,0.39,z],legScale);
    legNodes.push(index);
    if(pet.id!=='bird')part(`${name}-paw`,'sphere',light,[x,0.20,z+0.03],[0.17,0.10,0.20]);
  }
  const times=floatAccessor([0,0.4,0.8,1.2],'SCALAR',34962,[0],[1.2]);
  const animationList=[];
  const clips=[
    {name:'Idle',bob:0.025,tail:0.12,head:0.02,legs:0.02}, {name:'Walk',bob:0.07,tail:0.22,head:0.05,legs:0.38},
    {name:'Run',bob:0.14,tail:0.30,head:0.08,legs:0.72}, {name:'Happy',bob:0.12,tail:0.44,head:0.12,legs:0.12},
    {name:'Sad',bob:-0.04,tail:0.03,head:-0.18,legs:0.04}, {name:'Attack',bob:0.09,tail:0.36,head:0.22,legs:0.24},
    {name:'Special',bob:0.18,tail:0.55,head:0.16,legs:0.45}, {name:'Hit',bob:-0.16,tail:-0.32,head:-0.24,legs:-0.18},
    {name:'Victory',bob:0.16,tail:0.50,head:0.18,legs:0.34}, {name:'Defeat',bob:-0.18,tail:-0.18,head:-0.28,legs:-0.12},
  ];
  for (const clip of clips) {
    const channels=[], samplers=[];
    const addTrack=(node,pathName,values,type)=>{
      const outputAccessor=floatAccessor(values,type,34962);
      const sampler=samplers.length; samplers.push({input:times,output:outputAccessor,interpolation:'LINEAR'});
      channels.push({sampler,target:{node,path:pathName}});
    };
    const bodyY=0.80;
    addTrack(bodyNode,'translation',[0,bodyY,0,0,bodyY+clip.bob,0,0,bodyY,0,0,bodyY+clip.bob*0.5,0],'VEC3');
    addTrack(tailNode,'rotation',[...quaternionZ(-0.4),...quaternionZ(-0.4+clip.tail),...quaternionZ(-0.4),...quaternionZ(-0.4-clip.tail)],'VEC4');
    addTrack(headNode,'rotation',[...quaternionZ(0),...quaternionZ(clip.head),...quaternionZ(0),...quaternionZ(-clip.head)],'VEC4');
    for (let i=0;i<legNodes.length;i++) {
      const phase=i%2?Math.PI:0, base=phase+clip.legs;
      addTrack(legNodes[i],'rotation',[...quaternionZ(0),...quaternionZ(base),...quaternionZ(0),...quaternionZ(-base)],'VEC4');
    }
    animationList.push({name:clip.name,samplers,channels});
  }
  const binary=Buffer.concat(chunks);
  const gltf={asset:{version:'2.0',generator:'FitPet procedural low-poly pet builder'},scene:0,scenes:[{nodes:[0]}],nodes,meshes:gltfMeshes,materials,accessors,bufferViews,buffers:[{byteLength:binary.length}],animations:animationList};
  const json=Buffer.from(JSON.stringify(gltf));
  const jsonPadding=(4-json.length%4)%4,binPadding=(4-binary.length%4)%4;
  const paddedJson=Buffer.concat([json,Buffer.alloc(jsonPadding,0x20)]),paddedBinary=Buffer.concat([binary,Buffer.alloc(binPadding)]);
  const total=12+8+paddedJson.length+8+paddedBinary.length;
  const header=Buffer.alloc(12); header.write('glTF',0); header.writeUInt32LE(2,4); header.writeUInt32LE(total,8);
  const jsonHeader=Buffer.alloc(8);jsonHeader.writeUInt32LE(paddedJson.length,0);jsonHeader.writeUInt32LE(0x4e4f534a,4);
  const binaryHeader=Buffer.alloc(8);binaryHeader.writeUInt32LE(paddedBinary.length,0);binaryHeader.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([header,jsonHeader,paddedJson,binaryHeader,paddedBinary]);
}

await mkdir(output,{recursive:true});
for (const pet of animals) {
  const bytes=addPet(pet);
  await writeFile(path.join(output,`${pet.id}.glb`),bytes);
  console.log(`${pet.id}: ${bytes.length} bytes`);
}
