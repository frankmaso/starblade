// Gesti della mano libera con mani sintetiche 3D: girate in tutte le direzioni, dita verso lo schermo
// e profondità stimata male (come fa MediaPipe). Pugno solo se chiuso bene; il resto è presa.
import { createRequire } from 'node:module';
import { test, expect } from './fixtures.js';

const mano3d = createRequire(import.meta.url)('./mano3d.cjs');
const POSIZIONI = [];
for (const roll of [0, 45, 90, 135, 180, -60]) for (const pitch of [0, 30, 60, 75]) for (const prof of [1, 0.6, 0.4]) POSIZIONI.push({ roll, pitch, prof });

test('pugno solo se chiuso bene, pinza e mano chiusa male sono presa, anche girate', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__LS);
  const casi = [];
  for (const posa of ['pugno', 'lego', 'pinza', 'chiusa-male', 'aperta']) for (const r of POSIZIONI) casi.push({ posa, r, h: mano3d(posa, r) });
  const esiti = await page.evaluate((casi) => {
    const L = window.__LS;
    return casi.map(({ h }) => { const a = L.analyze(h.lm, h.wl, 4 / 3); return { nuovo: L.freeState(a, 'none'), daPresa: L.freeState(a, 'grip'), daPugno: L.freeState(a, 'fist') }; });
  }, casi);
  const sbagli = [];
  casi.forEach(({ posa, r }, i) => {
    const e = esiti[i], dove = `${posa} roll ${r.roll} pitch ${r.pitch} profondità ${r.prof}`;
    if (posa === 'pugno') { if (e.nuovo !== 'fist' || e.daPugno !== 'fist') sbagli.push(`${dove}: ${e.nuovo}`); }
    else if (posa === 'aperta') { if (r.pitch < 60 && e.nuovo !== 'open') sbagli.push(`${dove}: ${e.nuovo}`); if (e.nuovo === 'fist') sbagli.push(`${dove}: fist`); }
    else if (e.nuovo === 'fist' || e.daPresa === 'fist') sbagli.push(`${dove}: ${e.nuovo}/${e.daPresa}`);
  });
  expect(sbagli).toEqual([]);
});

test('il pugno scatta solo dopo 0,25 s fermo', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__LS);
  const h = mano3d('pugno', { roll: 90 });
  const st = await page.evaluate((h) => {
    const L = window.__LS, a = L.analyze(h.lm, h.wl, 4 / 3), out = [];
    for (const t of [10, 10.1, 10.2, 10.3]) { L.updFree(a, t); out.push(L.F.st); }
    return out;
  }, h);
  expect(st).toEqual(['mid', 'mid', 'mid', 'fist']);
});

// Mani vere (foto di prova di MediaPipe, ruotate): vedi tests/dati/LEGGIMI.md
const VERE = createRequire(import.meta.url)('./dati/mani-vere.json');

test('mani vere: pugno solo se chiuso col pollice sulle dita', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__LS);
  const st = await page.evaluate((mani) => mani.map(h => { const L = window.__LS, a = L.analyze(h.lm, h.wl, 1); return L.freeState(a, 'none'); }), VERE);
  const atteso = { pugno: 'fist', 'pollice-aperto': 'grip', 'indice-su': 'grip', vittoria: 'grip', aperta: 'open' };
  const sbagli = VERE.map((h, i) => [h, st[i]]).filter(([h, s]) => s !== atteso[h.gesto]).map(([h, s]) => `${h.gesto} ${h.rot}°: ${s}`);
  expect(sbagli).toEqual([]);
});

test('mano della spada: pollice aperto non accende la lama, una mano sola in pinza fa la presa', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__LS);
  const prova = (gesto) => page.evaluate(async ([mani]) => {
    const L = window.__LS;
    for (let i = 0; i < 12; i++) { const h = mani[i % mani.length]; L.processHands({ landmarks: [h.lm], worldLandmarks: [h.wl] }); await new Promise(r => setTimeout(r, 40)); }
    return { spada: L.H.stable, libera: L.F.st };
  }, [VERE.filter(h => h.gesto === gesto && h.rot === 0)]);
  expect(await prova('pugno')).toMatchObject({ spada: 'fist' });
  expect(await prova('pollice-aperto')).toEqual({ spada: 'mid', libera: 'grip' });
  expect(await prova('pugno')).toMatchObject({ spada: 'fist' });
});
