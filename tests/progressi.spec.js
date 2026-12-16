// Checkpoint salvati nel browser e ripresa da dove si era arrivati.
import { test, expect, apriConMouse, pannelli, cliccaPannello, stato } from './fixtures.js';

test('i checkpoint si salvano e restano dopo la ricarica', async ({ page }) => {
  await apriConMouse(page);
  await page.evaluate(() => { const L = window.__LS; L.startMode('waves'); L.Waves.newWave(); L.Waves.newWave(); });
  expect(await page.evaluate(() => window.__LS.CP.get('waves'))).toBe(3);
  await page.evaluate(() => { const L = window.__LS; L.startMode('duel'); const D = L.Duel; D.hp = 5; D.state = 'hit'; D.st = 0.01; });
  await expect.poll(() => page.evaluate(() => window.__LS.CP.get('duel'))).toBe(2);
  await page.reload();
  await page.locator('#bMouse').click();
  await expect.poll(() => stato(page)).toBe('menu');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('lamaStellare.cp')))).toMatchObject({ waves: 3, duel: 2 });
});

test('Riprendi riparte dal checkpoint', async ({ page }) => {
  await apriConMouse(page);
  await page.evaluate(() => { window.__LS.CP.set('waves', 3); window.__LS.chooseStart('waves'); });
  await page.waitForTimeout(500);
  expect(await pannelli(page)).toBe(3);
  await cliccaPannello(page, 0);
  expect(await page.evaluate(() => [window.__LS.G.mode.key, window.__LS.Waves.wave])).toEqual(['waves', 3]);
});

test('ripresa di duello e addestramento, vittoria azzera il checkpoint', async ({ page }) => {
  await apriConMouse(page);
  await page.evaluate(() => window.__LS.startMode('duel', 2));
  expect(await page.evaluate(() => [window.__LS.Duel.hp, window.__LS.Duel.p2])).toEqual([5, true]);
  await page.evaluate(() => window.__LS.startMode('training', 3));
  await expect.poll(() => page.evaluate(() => window.__LS.Training.lvl)).toBe(3);
  await page.evaluate(() => { window.__LS.CP.set('training', 4); window.__LS.Training.dur = window.__LS.Training.t + 0.2; });
  await expect.poll(() => page.evaluate(() => window.__LS.CP.get('training'))).toBe(1);
});

test('fine partita: Riprova riparte, Menu torna al menu', async ({ page }) => {
  await apriConMouse(page);
  const vinci = () => page.evaluate(() => { const L = window.__LS; L.startMode('training'); L.Training.dur = L.Training.t + 0.2; });
  await vinci();
  await expect(page.locator('#over')).toBeVisible({ timeout: 60_000 });
  await page.locator('#bRetry').click();
  await expect.poll(() => stato(page)).toBe('play');
  await vinci();
  await expect(page.locator('#over')).toBeVisible({ timeout: 60_000 });
  await page.locator('#bMenu').click();
  await expect.poll(() => stato(page)).toBe('menu');
});
