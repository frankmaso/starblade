// Base comune dei test: il gioco deve funzionare solo con i suoi file (web/, compreso web/vendor/).
// Qualunque richiesta verso l'esterno, a parte le statistiche (spente), fa fallire il test.
import { test as base, expect } from '@playwright/test';

/** Prepara una pagina: statistiche spente, richieste esterne bloccate, errori raccolti in `errori`. */
export async function prepara(page, errori) {
  page.on('pageerror', (e) => errori.push(e.message));
  await page.route(/^https?:\/\/(?!localhost[:/])/, (r) => {
    errori.push('richiesta esterna: ' + r.request().url());
    return r.abort();
  });
  // Registrata dopo, quindi controllata prima (Playwright prova le regole dall'ultima)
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
