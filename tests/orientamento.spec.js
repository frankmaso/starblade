// Su telefono si gioca solo in orizzontale.
import { devices } from '@playwright/test';
import { test, expect, inPausa } from './fixtures.js';

const ruota = (page) => page.locator('#rotate');
// Solo dimensioni e touch del dispositivo: il browser resta Chromium
const disp = (nome) => { const { defaultBrowserType, ...d } = devices[nome]; return d; };

test.describe('iPhone', () => {
  test.use(disp('iPhone 13'));

  test('in verticale chiede di ruotare; girato durante la partita va in pausa', async ({ page }) => {
    await page.goto('./');
    await expect(ruota(page)).toBeVisible();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(ruota(page)).toBeHidden();
    await page.locator('#bMouse').click();
    await page.evaluate(() => window.__LS.startMode('waves'));
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(ruota(page)).toBeVisible();
    await expect.poll(() => inPausa(page)).toBe(true);
    await page.evaluate(() => window.__LS.setPause(false));
    expect(await inPausa(page), 'in verticale non si può riprendere').toBe(true);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(ruota(page)).toBeHidden();
    expect(await inPausa(page), 'torna in orizzontale ma aspetta Riprendi').toBe(true);
    await page.locator('#resumeBtn').click();
    await expect.poll(() => inPausa(page)).toBe(false);
  });
});

test.describe('Android', () => {
  test.use(disp('Pixel 7'));
  test('in verticale mostra anche il pulsante schermo intero', async ({ page }) => {
    await page.goto('./');
    await expect(ruota(page)).toBeVisible();
    await expect(page.locator('#fsBtn')).toBeVisible();
  });
});

test.describe('computer', () => {
  test.use({ viewport: { width: 500, height: 900 } });
  test('una finestra stretta non chiede di ruotare', async ({ page }) => {
    await page.goto('./');
    await expect(ruota(page)).toBeHidden();
  });
});
