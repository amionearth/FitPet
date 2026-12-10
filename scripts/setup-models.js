import { mkdir, copyFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const packageDir=join(root,'node_modules','@mediapipe','tasks-vision');
const wasmDir=join(root,'public','mediapipe','wasm');
const modelDir=join(root,'public','models');
await mkdir(wasmDir,{recursive:true}); await mkdir(modelDir,{recursive:true});
for(const file of ['vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_module_internal.js','vision_wasm_module_internal.wasm']){
  await copyFile(join(packageDir,'wasm',file),join(wasmDir,file));
}
const modelUrl='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const response=await fetch(modelUrl);
if(!response.ok)throw new Error(`Pose model download failed: HTTP ${response.status}`);
const bytes=new Uint8Array(await response.arrayBuffer());
await writeFile(join(modelDir,'pose_landmarker_lite.task'),bytes);
console.log(`Installed local MediaPipe assets (${(bytes.byteLength/1024/1024).toFixed(1)} MB model).`);
