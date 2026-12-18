// Livelli del Cavaliere: ogni vittoria lo rende più veloce e più forte.
import { test, expect, apriConMouse } from './fixtures.js';

test('regia del duello: ingresso, ridimensionamento e ritorno al menu @telefono', async ({ page }) => {
  const errori = [];
  page.on('console', m => {
    if (/Shader Error|INVALID_FRAMEBUFFER|GL_INVALID_OPERATION/.test(m.text())) errori.push(m.text());
  });
  await page.setViewportSize({ width: 540, height: 320 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await apriConMouse(page);
  await page.evaluate(() => window.__LS.startMode('duel'));
  const zoom = () => page.evaluate(() => window.__LS.camera.zoom);
  await expect.poll(zoom).toBeGreaterThan(1);
  await page.setViewportSize({ width: 610, height: 340 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(zoom).toBe(1);
  await page.evaluate(() => window.__LS.goMenu());
  await expect.poll(() => page.evaluate(async () => {
    const { composer, bloom, camera } = await import('./js/motore.js');
    return [composer.passes[1].enabled, bloom.strength, camera.zoom];
  })).toEqual([false, .85, 1]);
  expect(errori).toEqual([]);
});

test('la tabella dei livelli cresce in modo regolare', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__LS);
  const D = await page.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8, 12].map((l) => window.__LS.diffDuello(l)));
  for (let i = 1; i < D.length; i++) {
    expect(D[i].tempo).toBeLessThanOrEqual(D[i - 1].tempo);
    expect(D[i].colpo).toBeLessThanOrEqual(D[i - 1].colpo);
    expect(D[i].apertura).toBeLessThanOrEqual(D[i - 1].apertura);
    expect(D[i].hp).toBeGreaterThanOrEqual(D[i - 1].hp);
  }
  expect(D[0]).toMatchObject({ tempo: 1, colpo: 1, apertura: 1, hp: 8, danno: 1, diagonali: false });
  expect(D[8]).toEqual(D[7]); // oltre il livello 8 non cresce più
  expect(D[7].tempo).toBeGreaterThan(0.5);
});

test('vincere fa salire di livello; al livello 5 ci sono gli attacchi nuovi', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 480, height: 270 });
  await apriConMouse(page);
  // vittoria al livello 1 → livello 2
  await page.evaluate(() => { const L = window.__LS; L.startMode('duel'); L.Duel.hp = 1; L.Duel.damage(new L.THREE.Vector3(0, 1.4, -1.5), 'x'); });
  expect(await page.evaluate(() => window.__LS.livelloDuello())).toBe(2);
  // livello 5: più vita, attacchi diagonali, ritardati e doppie finte nei piani
  const r = await page.evaluate(() => {
    const L = window.__LS; localStorage.setItem('lamaStellare.duelLv', '5'); L.goMenu(); L.startMode('duel');
    const D = L.Duel, visti = new Set();
    D.phase = () => 3;
    for (let i = 0; i < 400; i++) { D.makePlan(); for (const s of D.plan) { visti.add(s.sp); visti.add(s.k); if (s.fk && s.fk.length > 1) visti.add('doppia'); } }
    return { L: D.L, max: D.max, visti: [...visti] };
  });
  expect(r.L).toBe(5);
  expect(r.max).toBe(12);
  expect(r.visti).toEqual(expect.arrayContaining(['diag-destra', 'diag-sinistra', 'ritardato', 'doppia', 'chain', 'feint']));
});
