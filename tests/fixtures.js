// Base comune dei test: dipendenze servite da node_modules (niente CDN),
// raccolta degli errori della pagina e scorciatoie per avviare il gioco.
import { test as base, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const NM = fileURLToPath(new URL('../node_modules/', import.meta.url));
const TYPES = { js: 'text/javascript', mjs: 'text/javascript', wasm: 'application/wasm', task: 'application/octet-stream' };
// Il modello della mano viene scaricato una volta (scripts/scarica-modello.mjs) e servito da qui
export const MODELLO = fileURLToPath(new URL('../.cache/hand_landmarker.task', import.meta.url));

function local(url) {
  if (url.includes('three@0.187.0/')) return NM + 'three/' + url.split('three@0.187.0/')[1];
  if (url.includes('tasks-vision@1.2.3/')) return NM + '@mediapipe/tasks-vision/' + url.split('tasks-vision@1.2.3/')[1];
  if (url.includes('hand_landmarker.task') && existsSync(MODELLO)) return MODELLO;
  return null;
}

/** Prepara una pagina: dipendenze locali, statistiche spente, errori raccolti in `errori`. */
export async function prepara(page, errori) {
  page.on('pageerror', (e) => errori.push(e.message));
  await page.route(/^https:\/\/(cdn\.jsdelivr\.net|storage\.googleapis\.com)\//, async (r) => {
    const f = local(r.request().url());
    if (!f || !existsSync(f)) return r.fulfill({ status: 404 });
    const ext = f.split('.').pop();
    return r.fulfill({ body: readFileSync(f), headers: { 'content-type': TYPES[ext] || 'application/octet-stream', 'access-control-allow-origin': '*' } });
  });
  // Statistiche disattivate nei test
  await page.route(/gc\.zgo\.at|goatcounter\.com/, (r) => r.fulfill({ status: 204 }));
}

export const test = base.extend({
  errori: async ({}, use) => { await use([]); },
  page: async ({ page, errori }, use) => {
    await prepara(page, errori);
    await use(page);
    expect(errori, 'errori JavaScript nella pagina').toEqual([]);
  },
});
export { expect };

/** Apre il gioco e lo avvia in modalità mouse, fino al menu. */
export async function apriConMouse(page) {
  await page.goto('./');
  await page.locator('#bMouse').click();
  await expect.poll(() => page.evaluate(() => window.__LS && window.__LS.G.state)).toBe('menu');
}

/** Pannelli 3D del menu presenti in scena. */
export function pannelli(page) {
  return page.evaluate(() => window.__LS.scene.children.filter((m) => m.geometry?.parameters && Math.abs(m.geometry.parameters.width - 0.56) < 1e-6).length);
}

/** Coordinate a schermo del pannello n-esimo (per cliccarlo). */
export function puntoPannello(page, n) {
  return page.evaluate((n) => {
    const L = window.__LS;
    const ps = L.scene.children.filter((m) => m.geometry?.parameters && Math.abs(m.geometry.parameters.width - 0.56) < 1e-6);
    const v = ps[n].position.clone().project(L.camera);
    return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  }, n);
}

/** Clicca il pannello n-esimo finché la partita parte (i pannelli appena nati ignorano i clic per un attimo). */
export async function cliccaPannello(page, n) {
  await expect(async () => {
    if ((await stato(page)) !== 'play') {
      const [x, y] = await puntoPannello(page, n);
      await page.mouse.click(x, y);
    }
    await expect.poll(() => stato(page), { timeout: 4000 }).toBe('play');
  }).toPass({ timeout: 60_000 });
}

export const stato = (page) => page.evaluate(() => window.__LS.G.state);
export const inPausa = (page) => page.evaluate(() => !!window.__LS.G.paused);
