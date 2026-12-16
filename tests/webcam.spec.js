// Controllo con la mano: riconoscimento MediaPipe vero su una webcam finta di Chromium,
// più mani sintetiche (tests/mano.cjs). Verifica il recupero della webcam nei casi difficili.
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test, expect, MODELLO } from './fixtures.js';

const mano = createRequire(import.meta.url)('./mano.cjs');
const cam = (page) => page.evaluate(() => ({ viva: window.__LS.camAge() < 1000, riavvii: window.__LS.G.camRestarts || 0 }));

test('la webcam si riprende da pausa, stop, blocco e errori del riconoscimento @lento', async ({ page }) => {
  test.skip(!existsSync(MODELLO), 'Modello assente: esegui node scripts/scarica-modello.mjs');
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 960, height: 540 });
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('lamaStellare.calib', JSON.stringify({ cf: 0.95, cg: 1.45, co: 1.95, gf: 0.35, gg: 0.75 })));
  await page.reload();
  await page.locator('#bHand').click();
  await expect.poll(() => page.evaluate(() => window.__LS.G.input), { timeout: 60_000 }).toBe('hand');
  await page.evaluate(() => window.__LS.startMode('training'));
  await expect.poll(() => cam(page), { timeout: 60_000 }).toEqual({ viva: true, riavvii: 0 });

  // A: il browser mette in pausa il video → riparte senza riavviare la webcam
  await page.evaluate(() => window.__LS.video.pause());
  await page.waitForTimeout(3000);
  await expect.poll(() => cam(page), { timeout: 60_000 }).toEqual({ viva: true, riavvii: 0 });

  // B: la traccia della fotocamera termina → la webcam viene riavviata
  await page.evaluate(() => window.__LS.video.srcObject.getVideoTracks()[0].stop());
  await expect.poll(() => cam(page), { timeout: 90_000 }).toEqual({ viva: true, riavvii: 1 });

  // C: flusso congelato (nessun fotogramma nuovo) → riavvio
  await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; c.getContext('2d').fillRect(0, 0, 64, 48); const v = window.__LS.video; v.srcObject = c.captureStream(0); v.play(); });
  await expect.poll(() => cam(page), { timeout: 90_000 }).toEqual({ viva: true, riavvii: 2 });

  // D: app in background con video in pausa → pausa automatica e webcam viva al ritorno
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); window.__LS.video.pause(); });
  expect(await page.evaluate(() => window.__LS.G.paused)).toBe(true);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(() => cam(page).then((c) => c.viva)).toBe(true);

  // E: il riconoscimento va in errore di continuo → viene ricreato
  await page.evaluate(() => { const lm = window.__LS.lmRef(); window.__lm1 = lm; lm.detectForVideo = () => { throw new Error('context lost'); }; });
  await expect.poll(() => page.evaluate(() => window.__LS.lmRef() !== window.__lm1), { timeout: 60_000 }).toBe(true);

  // F: pugno già chiuso quando si mette in pausa → resta in pausa; aprire e richiudere → riprende
  await page.evaluate(() => { const lm = window.__LS.lmRef(); lm.detectForVideo = () => window.__fake || { landmarks: [], worldLandmarks: [] }; window.__LS.setPause(false); });
  const mani = (a) => page.evaluate((a) => { window.__fake = { landmarks: a.map((h) => h.lm), worldLandmarks: a.map((h) => h.wl) }; }, a);
  await mani([mano('fist', 0.5, 0.5, 10)]);
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.__LS.setPause(true));
  await page.waitForTimeout(4000);
  expect(await page.evaluate(() => window.__LS.G.paused)).toBe(true);
  await mani([mano('open', 0.5, 0.5, 10)]);
  await page.waitForTimeout(1500);
  await mani([mano('fist', 0.5, 0.5, 10)]);
  await expect.poll(() => page.evaluate(() => window.__LS.G.paused), { timeout: 20_000 }).toBe(false);
});
