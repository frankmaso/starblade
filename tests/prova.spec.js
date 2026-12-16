// La copia di prova (/starblade/prova/) non deve toccare i progressi veri.
import { test, expect } from './fixtures.js';

test('la copia di prova ha salvataggi separati e la scritta PROVA', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('lamaStellare.cp', JSON.stringify({ waves: 4 })));
  await page.goto('/starblade/prova/');
  await page.locator('#bMouse').click();
  await expect(page.locator('#ver')).toContainText('PROVA');
  expect(await page.evaluate(() => window.__LS.CP.get('waves')), 'la prova non vede i progressi veri').toBe(1);
  await page.evaluate(() => window.__LS.CP.set('waves', 2));
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('lamaStellare.cp')))).toEqual({ waves: 4 });
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('lamaStellare.prova.cp')))).toEqual({ waves: 2 });
});
