// Scarica una volta il modello MediaPipe della mano in .cache/ (usato dai test della webcam).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
const URL_MODELLO = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const dest = new URL('../.cache/hand_landmarker.task', import.meta.url);
if (existsSync(dest)) { console.log('Modello già presente'); process.exit(0); }
mkdirSync(new URL('../.cache/', import.meta.url), { recursive: true });
const r = await fetch(URL_MODELLO);
if (!r.ok) { console.error('Download del modello fallito: ' + r.status); process.exit(1); }
writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
console.log('Modello scaricato');
