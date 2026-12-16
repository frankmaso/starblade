import { readFileSync } from 'node:fs';
import { test, expect, apriConMouse, pannelli, cliccaPannello, stato } from './fixtures.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('si apre, mostra il menu e la versione @telefono', async ({ page }) => {
  await apriConMouse(page);
  expect(await pannelli(page)).toBe(4);
  await expect(page.locator('#ver')).toHaveText('v' + pkg.version);
  await expect(page.locator('#ver')).toBeVisible();
});

test('cliccare il pannello Addestramento avvia la partita @telefono', async ({ page }) => {
  await apriConMouse(page);
  await cliccaPannello(page, 0);
  expect(await page.evaluate(() => window.__LS.G.mode.key)).toBe('training');
  await expect(page.locator('#ver')).toBeHidden();
});

test('cambiare arena ricostruisce la scena senza errori', async ({ page }) => {
  await apriConMouse(page);
  for (const env of ['desert', 'volcano', 'space']) {
    await page.evaluate((e) => window.__LS.setEnv(e), env);
    await page.waitForTimeout(400);
  }
  expect(await stato(page)).toBe('menu');
});
