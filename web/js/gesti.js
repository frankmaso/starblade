// Misure dei gesti della mano libera, senza dipendenze (testabili anche fuori dal browser).
// MediaPipe stima male la profondità quando le dita puntano verso la webcam o la mano è girata:
// una pinza "schiacciata" sembra un pugno. Per questo:
//  1. si correggono le dita usando la lunghezza nota delle ossa (se un osso appare troppo corto,
//     la parte mancante è profondità persa);
//  2. il pugno si riconosce dalle punte delle dita appoggiate al palmo (pc) e dal pollice
//     appoggiato sulle dita (tg), non dalla distanza pollice-indice (in un pugno vero è grande).
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function segD(p, a, b) {
  const ab = sub(b, a), ap = sub(p, a), L = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
  const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / L));
  return d3(p, [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]);
}
const CATENE = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
// lunghezza tipica delle ossa rispetto a polso→nocca del medio
const OSSA = [[.36, .3, .25], [.42, .26, .22], [.46, .29, .23], [.42, .28, .22], [.33, .2, .2]];

/** pts: 21 punti 3D [x,y,z]. Restituisce pc (punte↔centro del palmo) e tg (pollice↔dita), in unità di palmo. */
export function misure(pts) {
  const S = Math.max(d3(pts[0], pts[9]), d3(pts[5], pts[17]) * 1.5) || 1;
  const Q = pts.map(p => p.slice());
  CATENE.forEach((c, f) => {
    for (let i = 1; i < c.length; i++) {
      const v = sub(pts[c[i]], pts[c[i - 1]]), L = .9 * OSSA[f][i - 1] * S;
      let w = v;
      if (Math.hypot(...v) < L) { const xy = Math.hypot(v[0], v[1]); w = [v[0], v[1], Math.sign(v[2] || 1) * Math.sqrt(Math.max(0, L * L - xy * xy))]; }
      const b = Q[c[i - 1]]; Q[c[i]] = [b[0] + w[0], b[1] + w[1], b[2] + w[2]];
    }
  });
  const C = [0, 5, 9, 13, 17].reduce((s, i) => [s[0] + Q[i][0] / 5, s[1] + Q[i][1] / 5, s[2] + Q[i][2] / 5], [0, 0, 0]);
  let pc = 0; for (const t of [8, 12, 16, 20]) pc += d3(Q[t], C); pc /= 4 * S;
  const pol = (P) => Math.min(segD(P[4], P[6], P[7]), segD(P[4], P[10], P[11]), segD(P[4], P[7], P[8]), segD(P[4], P[11], P[12])) / S;
  return { pc, tg: Math.min(pol(Q), pol(pts)) };
}

/**
 * Stato della mano libera: 'open' (spinta), 'fist' (seconda lama), 'grip' (presa della Forza).
 * T: soglie {t2: piegatura per mano aperta, pc, tg}. Se la mano è già a pugno le soglie sono più larghe
 * (girandola resta pugno), se è in presa più strette (girandola resta presa).
 */
export function statoLibera(h, prev, T) {
  if (!h) return 'none';
  if (h.cr >= T.t2) return 'open';
  const k = prev === 'fist' ? 1.2 : prev === 'grip' ? .92 : 1;
  return h.pc <= T.pc * k && h.tg <= T.tg * k ? 'fist' : 'grip';
}
