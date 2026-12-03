// Copies MediaPipe's WebAssembly runtime next to the app so nothing is ever loaded from a CDN
// (no third-party request, strict CSP). Runs automatically before `dev` and `build`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const from = path.join(root, "node_modules/@mediapipe/tasks-vision/wasm");
const to = path.join(root, "public/mediapipe/wasm");

if (!fs.existsSync(from)) {
  console.error("✗ @mediapipe/tasks-vision introuvable : lance `npm install` d'abord.");
  process.exit(1);
}
fs.mkdirSync(to, { recursive: true });
for (const f of fs.readdirSync(from)) fs.copyFileSync(path.join(from, f), path.join(to, f));
console.log(`✓ MediaPipe WASM copié (${fs.readdirSync(to).length} fichiers) → public/mediapipe/wasm`);

if (!fs.existsSync(path.join(root, "public/mediapipe/hand_landmarker.task"))) {
  console.error(
    "✗ Modèle manquant : public/mediapipe/hand_landmarker.task\n  Télécharge-le depuis https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
  );
  process.exit(1);
}
