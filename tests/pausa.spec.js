import { test, expect, apriConMouse, inPausa } from './fixtures.js';

const foto = (page) => page.evaluate(() => { const L = window.__LS, D = L.Duel; return JSON.stringify([D.state, D.root.z.toFixed(3), D.hand.x.toFixed(3), L.bolts.length, L.G.hp]); });

test('la pausa ferma il gioco, Riprendi e Esc lo fanno ripartire', async ({ page }) => {
  await apriConMouse(page);
  await page.evaluate(() => window.__LS.startMode('duel'));
  await page.waitForTimeout(3000);
  await page.locator('#pauseBtn').click();
  const prima = await foto(page);
  await page.waitForTimeout(2500);
  expect(await foto(page), 'in pausa nulla deve muoversi').toBe(prima);
  await page.locator('#resumeBtn').click();
  await expect.poll(() => foto(page)).not.toBe(prima);
  expect(await inPausa(page)).toBe(false);

  // App in background: pausa automatica
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  expect(await inPausa(page)).toBe(true);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.keyboard.press('Escape');
  await expect.poll(() => inPausa(page)).toBe(false);
});
