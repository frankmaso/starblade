// Gesti della mano libera: pugno solo se chiuso bene (dita chiuse e pollice accostato all'indice),
// mano aperta = spinta della Forza, tutto il resto = presa della Forza.
import { createRequire } from 'node:module';
import { test, expect } from './fixtures.js';

const mano = createRequire(import.meta.url)('./mano.cjs');

/** Varianti: dita chiuse con pollice staccato (pinza stretta), semi-aperta col pollice vicino. */
function variante(tipo, ang) {
  const base = mano(tipo === 'pollice-fuori' ? 'fist' : tipo === 'semi' ? 'grip' : tipo, 0.5, 0.5, ang);
  const ruota = (x, y) => { const a = (ang * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
  const sposta = (i, lx, ly) => { const [rx, ry] = ruota(lx, ly); base.lm[i] = { x: 1 - (0.5 + rx), y: 0.5 + ry, z: 0 }; base.wl[i] = { x: -rx, y: ry, z: 0 }; };
  if (tipo === 'pollice-fuori') { sposta(3, -0.07, 0.04); sposta(4, -0.06, 0.09); } // pugno col pollice puntato in giù, lontano dall'indice
  if (tipo === 'semi') { sposta(1, -0.07, -0.02); sposta(2, -0.05, -0.03); sposta(3, -0.02, -0.03); sposta(4, 0.04, -0.01); } // pollice vicino all'indice
  return base;
}

test('pugno solo se chiuso bene, il resto è presa', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__LS);
  const classifica = (h, prev) => page.evaluate(([h, prev]) => { const L = window.__LS; return L.freeState(L.analyze(h.lm, h.wl, 4 / 3), prev); }, [h, prev]);
  for (const ang of [0, 35, 70, 110, -45]) {
    expect(await classifica(variante('fist', ang)), `pugno a ${ang}°`).toBe('fist');
    expect(await classifica(variante('open', ang)), `mano aperta a ${ang}°`).toBe('open');
    expect(await classifica(variante('grip', ang)), `pinza a ${ang}°`).toBe('grip');
    expect(await classifica(variante('pollice-fuori', ang)), `dita chiuse ma pollice staccato a ${ang}°`).toBe('grip');
  }
  // Inerzia: una mano quasi chiusa resta presa se lo era già
  const r = await page.evaluate(() => { const L = window.__LS, TH = L.TH(); const h = { cr: TH.t1 - 0.03, gap: TH.g * 0.9 }; return [L.freeState(h, 'none'), L.freeState(h, 'grip')]; });
  expect(r).toEqual(['fist', 'grip']);
});
