// Server locale minimo: serve web/ all'indirizzo http://localhost:8123/starblade/ (e /starblade/prova/)
// (stesso percorso di GitHub Pages). Uso: npm run serve  [PORT=xxxx per cambiare porta]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../web/', import.meta.url));
const PORT = Number(process.env.PORT || 8123);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
};

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/' || url.pathname === '/starblade') {
    res.writeHead(302, { location: '/starblade/' }).end();
    return;
  }
  if (!url.pathname.startsWith('/starblade/')) { res.writeHead(404).end(); return; }
  // /starblade/prova/ serve gli stessi file: in locale la copia di prova è il lavoro corrente
  let rel = decodeURIComponent(url.pathname.slice('/starblade/'.length)).replace(/^prova(\/|$)/, '') || 'index.html';
  const file = normalize(join(ROOT, rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try {
    const s = await stat(file);
    const target = s.isDirectory() ? join(file, 'index.html') : file;
    const body = await readFile(target);
    res.writeHead(200, { 'content-type': TYPES[extname(target)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(PORT, () => console.log(`Starblade su http://localhost:${PORT}/starblade/`));
