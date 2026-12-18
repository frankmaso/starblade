// Un bot gioca ogni modalità: deve andare avanti senza errori.
import { test, expect, apriConMouse, stato } from './fixtures.js';

/** Bot: in Addestramento/Ondate punta la lama sul colpo più vicino, nel Duello para dal lato dell'attacco. */
async function avviaBot(page, mode) {
  await page.evaluate((m) => {
    const L = window.__LS;
    L.startMode(m);
    const P = { r: [0.55, 0], l: [-0.75, 0], t: [0, 0.9], c: [0, -0.05], b: [-0.75, -0.55] };
    window.__bot = setInterval(() => {
      const D = L.G.mode;
      if (m === 'duel' || m === 'vhaar') {
        if ((D.state === 'windup' || D.state === 'strike') && D.atk) { const p = P[D.atk.ind]; L.ptr.x = p[0]; L.ptr.y = p[1]; }
        else if (D.state === 'open') { L.ptr.x = Math.sin(performance.now() / 90) * 0.5; L.ptr.y = 0; }
        else { L.ptr.x = 0; L.ptr.y = 0; }
      } else {
        const bs = L.bolts.filter((x) => x.alive && x.owner === 'enemy').sort((a, b) => b.pos.z - a.pos.z);
        if (bs[0]) { const q = bs[0].pos; L.ptr.x = Math.max(-1, Math.min(1, q.x / 1.2)); L.ptr.y = Math.max(-1, Math.min(0.25, (q.y - 1.25) / 0.6)); }
      }
      if (L.G.state === 'play') L.G.hp = Math.max(L.G.hp, 30); // il bot non deve perdere: qui si prova che il gioco giri
    }, 16);
  }, mode);
}

for (const mode of ['training', 'waves', 'duel']) {
  test(`${mode}: 10 secondi di gioco con il bot`, async ({ page }) => {
    test.setTimeout(300_000);
    // Finestra piccola: sulle macchine della CI la grafica software è lenta
    await page.setViewportSize({ width: 480, height: 270 });
    await apriConMouse(page);
    await avviaBot(page, mode);
    await expect.poll(() => page.evaluate(() => window.__LS.G.time), { timeout: 240_000, intervals: [2000] }).toBeGreaterThan(10);
    expect(['play', 'over']).toContain(await stato(page));
  });
}

test('duel livello 5: 10 secondi di gioco con il bot, attacchi nuovi compresi', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 480, height: 270 });
  await apriConMouse(page);
  await page.evaluate(() => localStorage.setItem('lamaStellare.duelLv', '5'));
  await avviaBot(page, 'duel');
  await expect.poll(() => page.evaluate(() => window.__LS.G.time), { timeout: 240_000, intervals: [2000] }).toBeGreaterThan(10);
  expect(await page.evaluate(() => window.__LS.Duel.L)).toBe(5);
  expect(['play', 'over']).toContain(await stato(page));
});

for (const mode of ['duel', 'vhaar']) test(`${mode}: il bot arriva a vincere il duello @lento`, async ({ page }) => {
  test.setTimeout(600_000);
  await page.setViewportSize({ width: 480, height: 270 });
  await apriConMouse(page);
  await avviaBot(page, mode);
  await expect.poll(() => page.evaluate(() => window.__LS.G.mode.hp), { timeout: 540_000, intervals: [2000] }).toBeLessThanOrEqual(0);
  if (mode === 'vhaar') {
    expect(await page.evaluate(() => window.__LS.livelloDuello())).toBe(1);
    expect(await page.evaluate(() => window.__LS.livelloDuello('vhaar'))).toBe(2);
  }
});
