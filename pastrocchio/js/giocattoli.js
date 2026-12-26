// Giocattoli da affondare e ripescare. Modelli disegnati dal codice, di nostra invenzione.
// piedi: punti bassi da cui cola lo slime. s: sfere che la simulazione vede (x, y, z, raggio; origine alla base). alto: altezza. peso: densità rispetto allo slime.
import { legge, fisica } from './materia.js';
export const MAX_GIOCHI = 4, SFERE = 3;
export const GIOCHI = {
  Omino: { piedi: [[0.0016, 0, -0.0045], [0.0016, 0, 0.0045]], s: [[0, 0.0080, 0, 0.0085], [0, 0.0185, 0, 0.0100], [0, 0.0335, 0, 0.0098]], alto: 0.043, peso: 1.7, t: 'Affonda piano' },
  Pony: { piedi: [[-0.0092, 0, -0.0046], [0.0078, 0, 0.0046], [-0.0092, 0, 0.0046], [0.0078, 0, -0.0046]], s: [[-0.0070, 0.0145, 0, 0.0105], [0.0060, 0.0155, 0, 0.0100], [0.0150, 0.0300, 0, 0.0085]], alto: 0.040, peso: 1.45, t: 'Affonda piano' },
  Paperella: { piedi: [[0, 0.0002, 0], [0.004, 0.0004, 0.003]], s: [[-0.0030, 0.0110, 0, 0.0120], [0.0050, 0.0110, 0, 0.0110], [0.0070, 0.0265, 0, 0.0090]], alto: 0.036, peso: 0.45, t: 'Leggera: galleggia' },
  Dinosauro: { piedi: [[-0.0075, 0, 0.006], [0.0086, 0, -0.006], [0.0086, 0, 0.006], [-0.0075, 0, -0.006]], s: [[0, 0.0145, 0, 0.0120], [0.0150, 0.0270, 0, 0.0075], [-0.0170, 0.0100, 0, 0.0075]], alto: 0.042, peso: 2.4, t: 'Il più pesante' }
};
const SCALA = 0.8; // i modelli sono disegnati un po' più grandi
for (const g of Object.values(GIOCHI)) { g.alto *= SCALA; for (const k of ['s', 'piedi']) g[k] = g[k].map(q => q.map(v => v * SCALA)); }
const NERO = [0.05, 0.05, 0.07, 1];
const occhi = (m, x, y, z, r) => { for (const k of [-1, 1]) m.uovo([x, y, k * z], [r, r, r * 0.6], NERO, 8); return m; };
const piccolo = m => { for (let i = 0; i < m.v.length; i += 10) for (let k = 0; k < 3; k++) m.v[i + k] *= SCALA; return m; };
export const modelli = Maglia => Object.fromEntries(Object.entries(grandi(Maglia)).map(([k, fai]) => [k, () => piccolo(fai())]));
const grandi = Maglia => ({
  // Omino di blocchi di legno: dadi smussati, mani a pallina, berretto.
  Omino() {
    const m = new Maglia(), blu = [0.16, 0.36, 0.78, 1], giallo = [0.95, 0.68, 0.12, 1], pelle = [0.90, 0.66, 0.44, 1], rosso = [0.84, 0.16, 0.14, 1];
    for (const k of [-1, 1]) { m.scatola([0, 0.0062, k * 0.0045], [0.0040, 0.0062, 0.0038], blu).scatola([0.0016, 0.0014, k * 0.0045], [0.0060, 0.0016, 0.0040], NERO); m.tubo([[0, 0.0235, k * 0.0092], [0.0010, 0.0195, k * 0.0118], [0.0030, 0.0150, k * 0.0128]], [0.0027, 0.0026, 0.0022], giallo, 12).uovo([0.0036, 0.0132, k * 0.0130], [0.0028, 0.0028, 0.0028], pelle, 10); }
    m.scatola([0, 0.0188, 0], [0.0056, 0.0066, 0.0088], giallo).scatola([0, 0.0131, 0], [0.0059, 0.0011, 0.0091], NERO).scatola([0, 0.0322, 0], [0.0074, 0.0066, 0.0078], pelle);
    occhi(m, 0.0074, 0.0334, 0.0033, 0.0011); m.tubo([[0.0075, 0.0299, -0.0030], [0.0077, 0.0289, 0], [0.0075, 0.0299, 0.0030]], 0.0005, NERO, 6);
    return m.scatola([-0.0002, 0.0396, 0], [0.0080, 0.0014, 0.0084], rosso).uovo([-0.0004, 0.0405, 0], [0.0070, 0.0040, 0.0074], rosso, 14).scatola([0.0098, 0.0387, 0], [0.0036, 0.0007, 0.0062], rosso);
  },
  // Pony da fattoria: tozzo, color caramello, criniera panna a ciuffi.
  Pony() {
    const m = new Maglia(), c = [0.66, 0.38, 0.19, 1], p = [0.95, 0.88, 0.72, 1], s = [0.24, 0.15, 0.10, 1];
    m.uovo([-0.001, 0.0165, 0], [0.0145, 0.0088, 0.0082], c, 18);
    for (const x of [-0.0092, 0.0078]) for (const z of [-0.0046, 0.0046]) m.tubo([[x, 0.0140, z], [x, 0.0070, z], [x, 0.0030, z]], [0.0040, 0.0030, 0.0031], c, 12).tubo([[x, 0.0032, z], [x, 0, z]], [0.0034, 0.0036], s, 12);
    m.tubo([[0.0080, 0.0180, 0], [0.0128, 0.0250, 0], [0.0150, 0.0300, 0]], [0.0066, 0.0056, 0.0050], c, 14).uovo([0.0160, 0.0312, 0], [0.0062, 0.0056, 0.0052], c, 14).uovo([0.0215, 0.0284, 0], [0.0052, 0.0040, 0.0040], p, 12);
    for (const k of [-1, 1]) m.tubo([[0.0135, 0.0355, k * 0.0032], [0.0132, 0.0402, k * 0.0040]], [0.0019, 0.0003], c, 8).uovo([0.0262, 0.0288, k * 0.0016], [0.0005, 0.0007, 0.0005], s, 6);
    occhi(m, 0.0188, 0.0330, 0.0044, 0.0011);
    for (const [x, y, r] of [[0.0165, 0.0372, 0.0030], [0.0118, 0.0358, 0.0036], [0.0088, 0.0312, 0.0036], [0.0060, 0.0265, 0.0034]]) m.uovo([x, y, 0], [r, r * 1.1, r * 0.8], p, 10);
    return m.tubo([[-0.0145, 0.0190, 0], [-0.0190, 0.0185, 0], [-0.0208, 0.0120, 0], [-0.0200, 0.0060, 0]], [0.0020, 0.0036, 0.0036, 0.0008], p, 12);
  },
  Paperella() {
    const m = new Maglia(), g = [0.98, 0.76, 0.08, 1], a = [0.95, 0.42, 0.06, 1];
    m.uovo([0, 0.0105, 0], [0.0165, 0.0105, 0.0125], g, 20).tubo([[-0.0110, 0.0130, 0], [-0.0165, 0.0180, 0], [-0.0195, 0.0225, 0]], [0.0070, 0.0042, 0.0006], g, 14).uovo([0.0070, 0.0268, 0], [0.0090, 0.0088, 0.0086], g, 18);
    for (const k of [-1, 1]) m.uovo([-0.0025, 0.0130, k * 0.0112], [0.0088, 0.0052, 0.0030], [0.93, 0.68, 0.05, 1], 14);
    m.uovo([0.0165, 0.0255, 0], [0.0048, 0.0014, 0.0046], a, 12).uovo([0.0158, 0.0238, 0], [0.0036, 0.0011, 0.0036], a, 12);
    return occhi(m, 0.0136, 0.0296, 0.0046, 0.0013);
  },
  Dinosauro() {
    const m = new Maglia(), v = [0.22, 0.56, 0.30, 1], c = [0.72, 0.82, 0.42, 1], r = [0.90, 0.45, 0.18, 1];
    m.uovo([0, 0.0155, 0], [0.0145, 0.0100, 0.0095], v, 18).uovo([0.001, 0.0128, 0], [0.0125, 0.0085, 0.0082], c, 16);
    m.tubo([[0.0085, 0.0190, 0], [0.0140, 0.0255, 0], [0.0160, 0.0330, 0], [0.0180, 0.0375, 0]], [0.0070, 0.0046, 0.0038, 0.0040], v, 14).uovo([0.0205, 0.0380, 0], [0.0062, 0.0042, 0.0044], v, 14);
    m.tubo([[-0.0100, 0.0160, 0], [-0.0175, 0.0120, 0], [-0.0235, 0.0075, 0], [-0.0290, 0.0070, 0]], [0.0074, 0.0050, 0.0030, 0.0005], v, 14);
    for (const x of [-0.0075, 0.0078]) for (const z of [-0.0060, 0.0060]) m.tubo([[x, 0.0130, z], [x, 0.0060, z], [x + 0.0008, 0, z]], [0.0046, 0.0036, 0.0040], v, 12);
    for (const [x, y, h] of [[0.0120, 0.0275, 0.0035], [0.0068, 0.0245, 0.0048], [0.0005, 0.0262, 0.0055], [-0.0062, 0.0245, 0.0050], [-0.0125, 0.0195, 0.0040], [-0.0180, 0.0145, 0.0030]]) m.tubo([[x, y - 0.0025, 0], [x - 0.0008, y + h, 0]], [0.0030, 0.0003], r, 8);
    return occhi(m, 0.0222, 0.0395, 0.0036, 0.0010);
  }
});
export const punto = (M, q) => [M[0] * q[0] + M[4] * q[1] + M[8] * q[2] + M[12], M[1] * q[0] + M[5] * q[1] + M[9] * q[2] + M[13], M[2] * q[0] + M[6] * q[1] + M[10] * q[2] + M[14]];

// Un passo per tutti. a: ambiente del gioco. Ogni giocattolo cade, urta, affonda con il peso e la viscosità del punto in cui sta.
export function passo(l, dt, a) {
  for (const g of l) {
    const G = GIOCHI[g.nome]; let s = 0; for (let i = 0; i < 6; i++) s += a.superficie(g.x + 0.019 * Math.cos(i * 1.047), g.z + 0.019 * Math.sin(i * 1.047)) / 6;
    const base = g.y - G.alto / 2, f = Math.min(1, Math.max(0, (s - base) / G.alto)), m = a.impasto(g.x, Math.min(s, g.y) - 0.004, g.z), F = fisica(m[0], m[1]), L = legge(a.dose), cede = F[4] > 6;
    const eta = Math.max(0.02, L.G * F[0] * a.imp[0] * L.tau * Math.min(6, F[1]) * a.imp[1]); g.prima = g.f || 0; g.f = f; g.s = s;
    if (g.preso) { const p = g.preso, max = f > 0.05 ? 0.10 + 0.30 / (1 + 2 * eta) : 0.6; a.verso(g, p.X, p.Y, p.Z, dt, max); g.tilt += (0.12 - g.tilt) * Math.min(1, dt * 4); }
    else if (f < 0.04) { g.vy -= 9.81 * dt; g.vx *= 0.98; g.vz *= 0.98; }
    else { // Stokes, accelerato sei volte. L'argilla ha una soglia: sotto il peso di un giocattolo quasi non cede.
      const v = Math.max(-0.22, Math.min(0.12, -0.0075 * (G.peso - f) / eta * (cede ? 0.04 : 1))), k = 1 - Math.exp(-dt * (cede ? 60 : 14 + 110 * Math.min(1, eta))); g.vy += (v - g.vy) * k; g.vx *= 1 - k; g.vz *= 1 - k;
      if (Math.abs(g.vy) > 0.0008) g.tilt += (g.cade * Math.min(1, f * 1.3) - g.tilt) * Math.min(1, dt * Math.min(2.5, 0.25 / eta));
    }
    let x = g.x + g.vx * dt, y = g.y + g.vy * dt, z = g.z + g.vz * dt;
    for (const d of a.dita) { if (!d || d.modo < 0.5 || d.modo >= 2) continue; const X = x - d.x, Z = z - d.z, D = Math.hypot(X, Z), R = 0.010 + d.r; if (d.y > y + G.alto * 0.7 || D > R + 0.012) continue; const k = 1 - Math.min(1, Math.max(0, (D - R) / 0.012)); x += d.vx * dt * 0.7 * k; z += d.vz * dt * 0.7 * k; if (D < R) { const q = Math.min(R - D, 0.25 * dt) / Math.max(D, 1e-5); x += X * q; z += Z * q; } }
    for (const o of l) if (o !== g) { const X = x - o.x, Y = y - o.y, Z = z - o.z, D = Math.hypot(X, Y, Z), R = 0.022; if (D < R && D > 1e-5) { const q = Math.min(R - D, 0.3 * dt) / D; x += X * q; y += Math.max(0, Y * q); z += Z * q; } }
    // Pareti e fondo: conta la sfera che tocca di più.
    g.M = a.posa(g, G.alto); let su = 0; for (const q of G.s) { const w = punto(g.M, q), X = w[0] + x - g.x, Y = w[1] + y - g.y, Z = w[2] + z - g.z, c = a.dentro({ x: X, z: Z }, q[3], Y); x += c.x - X; z += c.z - Z; su = Math.max(su, a.fondo(c.x, c.z, q[3]) - Y); }
    g.urto = su > 0 && g.vy < -0.12 ? -g.vy : 0; if (su > 0) { y += su; }
    const n = [(x - g.x) / dt, (y - g.y) / dt, (z - g.z) / dt].map(v => Math.max(-0.8, Math.min(0.8, v))); g.corsa = n; g.sf = G.s.map(q => [...punto(g.M, q), q[3]]); if (su > 0 && !g.preso) g.vy = Math.max(0, n[1] > 0 ? 0 : n[1]);
  }
  return l.map(g => ({ s: g.sf, v: g.corsa }));
}
export function avanza(l, dt) { for (const g of l) if (g.corsa) { g.x += g.corsa[0] * dt; g.y += g.corsa[1] * dt; g.z += g.corsa[2] * dt; } }
