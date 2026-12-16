// Poteri da tastiera: spinta della Forza (spazio), presa della Forza (G), doppia lama (E).
import { test, expect, apriConMouse } from './fixtures.js';

test('spinta, presa e lancio, doppia lama', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await apriConMouse(page);
  // Ondate con una sola monoruota ferma davanti al giocatore
  await page.evaluate(() => {
    const L = window.__LS; L.startMode('waves'); L.G.hp = 1e6; L.Waves.q = []; L.Waves.spawn('wheel');
    const e = L.Waves.en[0]; e.m.g.position.set(1, 0, -6); e.tgt.set(1, 0, -6);
  });
  await page.waitForTimeout(1500);

  // Spinta della Forza: consuma Forza
  await page.evaluate(() => { window.__LS.G.force = 100; });
  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => window.__LS.G.force)).toBeLessThan(100);

  // Presa: tenendo G il nemico viene afferrato, al rilascio viene lanciato
  await page.mouse.move(150, 450);
  await page.keyboard.down('KeyG');
  await expect.poll(() => page.evaluate(() => !!window.__LS.Grip.held)).toBe(true);
  await page.keyboard.up('KeyG');
  await expect.poll(() => page.evaluate(() => !window.__LS.Grip.held)).toBe(true);

  // Doppia lama: sbloccata e carica, E la attiva
  await page.evaluate(() => { const L = window.__LS; L.Dual.unlocked = true; L.Dual.add(100); });
  await page.keyboard.press('KeyE');
  await expect.poll(() => page.evaluate(() => window.__LS.Dual.on)).toBe(true);
});
