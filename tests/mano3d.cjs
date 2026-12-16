// Mano sintetica 3D: pose (angoli delle articolazioni) + rotazione nello spazio + errore di profondità.
// Restituisce {lm, wl} come MediaPipe (lm: immagine 0..1, wl: metri). Unità interne: cm.
// Sistema locale: x = di traverso (lato indice +), y = lungo le dita, z = verso il lato del palmo.
const BASE = { 5: [2.2, 8.5], 9: [0.6, 9.0], 13: [-1.0, 8.6], 17: [-2.6, 7.8] };
const OSSA = { 5: [3.8, 2.3, 2.0], 9: [4.1, 2.6, 2.1], 13: [3.8, 2.5, 2.0], 17: [3.0, 1.8, 1.8] };
const POSE = {
  // flessione [MCP, PIP, DIP] in gradi; pollice: punta indicata nel sistema locale
  pugno: { dita: [88, 100, 65], pollice: 'avvolto' },
  lego: { dita: [55, 60, 25], pollice: 'opposto' },
  pinza: { dita: [40, 45, 20], pollice: 'opposto' },
  'chiusa-male': { dita: [70, 85, 40], pollice: 'staccato' },
  aperta: { dita: [2, 4, 4], pollice: 'aperto' },
};
function scheletro(nome) {
  const p = POSE[nome], pt = [];
  pt[0] = [0, 0, 0];
  for (const k of [5, 9, 13, 17]) {
    pt[k] = [...BASE[k], 0]; let th = 0, cur = pt[k];
    OSSA[k].forEach((L, i) => { th += p.dita[i] * Math.PI / 180; cur = [cur[0], cur[1] + L * Math.cos(th), cur[2] + L * Math.sin(th)]; pt[k + 1 + i] = cur; });
  }
  pt[1] = [2.6, 2.6, 0.6];
  const tip = {
    avvolto: [pt[10][0] + 0.6, (pt[6][1] + pt[7][1]) / 2, pt[6][2] + 1.9],   // appoggiato sopra la falange media di indice/medio
    opposto: [pt[8][0] - 0.3, pt[8][1] - 4.0, pt[8][2] + 0.6],             // di fronte alle dita, con apertura
    staccato: [pt[1][0] + 3.0, pt[1][1] + 5.5, 1.5],                        // lontano dall'indice
    aperto: [pt[1][0] + 4.5, pt[1][1] + 4.5, 0.3],
  }[p.pollice];
  // MCP e IP del pollice: lungo una curva dolce dalla base alla punta
  const mix = (a, b, t, bump) => [a[0] + (b[0] - a[0]) * t + bump, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  pt[2] = mix(pt[1], tip, 0.42, 0.9); pt[3] = mix(pt[1], tip, 0.74, 0.6); pt[4] = tip;
  return pt;
}
/** rot: {roll, pitch, yaw} in gradi; prof: fattore di schiacciamento della profondità stimata (1 = esatta). */
function mano3d(nome, { roll = 0, pitch = 0, yaw = 0, prof = 1, cx = 0.5, cy = 0.5 } = {}) {
  const r = d => d * Math.PI / 180, [a, b, c] = [r(roll), r(pitch), r(yaw)];
  const P = scheletro(nome).map(([x, y, z]) => {
    let X = x, Y = -y, Z = -z;                                   // dita in su, palmo verso la webcam
    [X, Z] = [X * Math.cos(a) + Z * Math.sin(a), -X * Math.sin(a) + Z * Math.cos(a)];   // rotazione attorno all'avambraccio
    [Y, Z] = [Y * Math.cos(b) - Z * Math.sin(b), Y * Math.sin(b) + Z * Math.cos(b)];    // punte verso lo schermo
    [X, Y] = [X * Math.cos(c) - Y * Math.sin(c), X * Math.sin(c) + Y * Math.cos(c)];    // inclinazione nel piano
    return [X, Y, Z];
  });
  const zm = P.reduce((s, p) => s + p[2], 0) / P.length;
  const wl = P.map(([X, Y, Z]) => ({ x: -X / 100, y: Y / 100, z: (zm + (Z - zm) * prof) / 100 }));
  const lm = P.map(([X, Y, Z]) => ({ x: 1 - (cx + X * 0.012), y: cy + Y * 0.012, z: (Z - zm) * prof * 0.012 }));
  return { lm, wl };
}
mano3d.POSE = Object.keys(POSE);
module.exports = mano3d;
