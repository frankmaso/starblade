// Copia dentro il sito (web/vendor/) le librerie che prima arrivavano da servizi esterni:
// Three.js e gli addon usati, MediaPipe (bundle + wasm), il modello della mano, il font Oxanium.
// Versioni bloccate da package.json. I file risultanti sono nel repository.
//   node scripts/vendor.mjs           → aggiorna web/vendor/
//   node scripts/vendor.mjs --check   → errore se web/vendor/ non corrisponde (controllo su GitHub)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const NM = join(ROOT, 'node_modules');
const OUT = join(ROOT, 'web/vendor');
const CACHE = join(ROOT, '.cache');
const CHECK = process.argv.includes('--check');

// Da scaricare (non sono pacchetti npm). Cambiare URL = cambiare versione.
const DOWNLOAD = {
  'mediapipe/hand_landmarker.task': 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  'fonts/oxanium-latin.woff2': 'https://fonts.gstatic.com/s/oxanium/v21/RrQQboN_4yJ0JmiMe2LE0Q.woff2',
};
// Addon di Three.js importati dal gioco: le loro dipendenze relative vengono seguite da sole
const THREE_ADDONS = ['postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/UnrealBloomPass.js', 'postprocessing/OutputPass.js'];

const files = new Map(); // percorso in vendor/ → Buffer

function threeFile(rel, base) {
  if (files.has(`three/${base}/${rel}`)) return;
  const src = readFileSync(join(NM, 'three', base, rel));
  files.set(`three/${base}/${rel}`, src);
  // segue gli import relativi ('./x.js', '../y.js'); quelli verso 'three' passano dall'import map
  for (const m of src.toString().matchAll(/(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
    threeFile(posix.normalize(posix.join(posix.dirname(rel), m[1])), base);
  }
}
threeFile('three.module.js', 'build');
for (const a of THREE_ADDONS) threeFile(a, 'examples/jsm');
files.set('three/LICENSE', readFileSync(join(NM, 'three/LICENSE')));

const MP = join(NM, '@mediapipe/tasks-vision');
files.set('mediapipe/vision_bundle.mjs', readFileSync(join(MP, 'vision_bundle.mjs')));
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) files.set('mediapipe/wasm/' + f, readFileSync(join(MP, 'wasm', f)));
files.set('mediapipe/LICENSE', Buffer.from('Apache License 2.0 - MediaPipe (Google). https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE\n'));

for (const [rel, url] of Object.entries(DOWNLOAD)) {
  const cached = join(CACHE, rel.replace(/\//g, '_'));
  if (!existsSync(cached)) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Download fallito ${url}: ${r.status}`);
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(cached, Buffer.from(await r.arrayBuffer()));
  }
  files.set(rel, readFileSync(cached));
}
files.set('fonts/LICENSE', Buffer.from('Oxanium - SIL Open Font License 1.1. https://openfontlicense.org\n'));

// Elenco con impronte: dice cosa c'è in vendor/ e permette il controllo
const sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 16);
const manifest = [...files.keys()].sort().map((k) => `${sha(files.get(k))}  ${k}`).join('\n') + '\n';

if (CHECK) {
  const have = existsSync(join(OUT, 'ELENCO.txt')) ? readFileSync(join(OUT, 'ELENCO.txt'), 'utf8') : '';
  const diff = [];
  for (const k of files.keys()) {
    const p = join(OUT, k);
    if (!existsSync(p) || sha(readFileSync(p)) !== sha(files.get(k))) diff.push(k);
  }
  if (have !== manifest || diff.length) {
    console.error('web/vendor/ non è aggiornato: lancia node scripts/vendor.mjs e fai commit.\n' + diff.map((d) => '- ' + d).join('\n'));
    process.exit(1);
  }
  console.log(`web/vendor/ allineato (${files.size} file)`);
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [k, b] of files) { mkdirSync(dirname(join(OUT, k)), { recursive: true }); writeFileSync(join(OUT, k), b); }
  writeFileSync(join(OUT, 'ELENCO.txt'), manifest);
  console.log(`web/vendor/ aggiornato: ${files.size} file`);
}
