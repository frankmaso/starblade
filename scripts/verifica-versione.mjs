// Controlla che la versione sia la stessa in package.json, nel gioco e nel registro modifiche.
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
const log = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
const game = (html.match(/const VERSIONE='([^']+)'/) || [])[1];
const errori = [];
if (game !== pkg) errori.push(`web/index.html dice ${game}, package.json dice ${pkg}`);
if (!log.includes(`## ${pkg}`)) errori.push(`CHANGELOG.md non ha la sezione "## ${pkg}"`);
if (errori.length) {
  console.error('Versione non allineata:\n- ' + errori.join('\n- '));
  process.exit(1);
}
console.log(`Versione ${pkg} allineata`);
