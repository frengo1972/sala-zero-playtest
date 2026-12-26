// Sfida tra amici senza server: il link contiene seme, punteggio e traiettoria. Nessun nome e nessun dato personale.
export const FREQ = 3;                 // campioni al secondo
const MAX = 1500, b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''); }, da64 = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
export class Traccia {
  constructor() { this.p = []; this.t = 0; }
  passo(V) { if (V.t >= this.t && this.p.length < MAX) { this.p.push([V.x, V.y, V.s]); this.t += 1 / FREQ; } }
}
export function impacca({ seme, persona, punti, metri, giorno = 0, p }) {
  const n = Math.min(p.length, MAX), u = new Uint8Array(20 + n * 3), d = new DataView(u.buffer); d.setUint8(0, 1); d.setUint8(1, persona); d.setUint32(2, seme); d.setUint32(6, punti); d.setUint32(10, metri); d.setUint32(14, giorno); d.setUint16(18, n); let s = 0;
  for (let i = 0; i < n; i++) { const ds = Math.max(0, Math.min(255, Math.round((p[i][2] - s) * 10))); s += ds / 10; u[20 + i * 3] = Math.max(0, Math.min(255, Math.round(p[i][0] * 8 + 128))); u[21 + i * 3] = Math.max(0, Math.min(255, Math.round(p[i][1] * 3.5))); u[22 + i * 3] = ds; }
  return b64(u);
}
export function spacchetta(str) {
  try { if (!/^[\w-]{20,8000}$/.test(str)) return null; const u = da64(str), d = new DataView(u.buffer), n = d.getUint16(18); if (d.getUint8(0) !== 1 || u.length !== 20 + n * 3 || n > MAX || d.getUint8(1) > 3) return null; const p = []; let s = 0; for (let i = 0; i < n; i++) { s += u[22 + i * 3] / 10; p.push([(u[20 + i * 3] - 128) / 8, u[21 + i * 3] / 3.5, s]); } return { persona: d.getUint8(1), seme: d.getUint32(2), punti: d.getUint32(6), metri: d.getUint32(10), giorno: d.getUint32(14), p }; } catch { return null; }
}
// posizione e velocità del fantasma al tempo t, con curva morbida tra i campioni
export function dove(p, t) { const f = t * FREQ, i = Math.floor(f), k = f - i; if (i < 0 || i >= p.length - 1) return null; const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], o = [], v = []; for (let j = 0; j < 3; j++) { const m = (c[j] - a[j]) / 2, n = (d[j] - b[j]) / 2, A = 2 * b[j] - 2 * c[j] + m + n, B = -3 * b[j] + 3 * c[j] - 2 * m - n; o.push(((A * k + B) * k + m) * k + b[j]); v.push(((3 * A * k + 2 * B) * k + m) * FREQ); } return { x: o[0], y: o[1], s: o[2], vx: v[0], vy: v[1], vs: v[2] }; }
export const oggi = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
