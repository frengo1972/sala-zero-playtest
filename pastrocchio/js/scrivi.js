// Scrivere sullo slime: il cordone del beccuccio, il foglio liscio. Conti puri; dita e simulazione restano nel gioco.
import { PIANO } from './materia.js';
export const CORDONE = 0.0043;
// Tinte del cordone: ciano, magenta e giallo assorbiti. Il bianco non assorbe nulla.
export const INCHIOSTRI = { Bianco: [0.02, 0.02, 0.03], Rosa: [0.03, 0.72, 0.32], Giallo: [0.01, 0.16, 0.92], Turchese: [0.82, 0.14, 0.12], Viola: [0.48, 0.78, 0.08], Verde: [0.62, 0.06, 0.78], Blu: [0.95, 0.6, 0.05] };
// Particelle nuove tra il punto già scritto t = {x, z} e (x, z), a quota alt. Il primo tocco lascia un punto tondo.
export function cordone(t, x, z, alt, P, r = CORDONE, su = 0.8) {
  const l = [], y0 = alt + r * su, n = Math.ceil(r / P), m = () => (Math.random() - 0.5) * P * 0.4;
  if (!t.avviato) { t.avviato = 1; t.x = x; t.z = z; t.resto = r; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) if (Math.hypot(i, j, k) * P <= r) l.push([x + i * P + m(), y0 + j * P + m(), z + k * P + m()]); return l; }
  const dx = x - t.x, dz = z - t.z, L = Math.hypot(dx, dz); if (L < 1e-6) return l; const a = dx / L, b = dz / L; let d = t.resto;
  for (; d <= L; d += P) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) if (Math.hypot(j, k) * P <= r) l.push([t.x + a * d - b * k * P + m(), y0 + j * P + m(), t.z + b * d + a * k * P + m()]);
  t.resto = d - L; t.x = x; t.z = z; return l;
}
// Foglio con gli angoli tondi, spesso poco più di un centimetro. Forme: 1 piano, 2 vaschetta, 4 muro.
export function foglio(forma, P) {
  const l = [], [mx, mz, cz, alto] = forma === 2 ? [0.066, 0.046, 0, 0.0115] : forma === 4 ? [0.074, 0.050, -0.018, 0.0085] : [0.062, 0.043, 0, 0.0115], R = 0.014;
  for (let x = -mx; x <= mx; x += P) for (let z = -mz; z <= mz; z += P) { if (Math.hypot(Math.max(0, Math.abs(x) - mx + R), Math.max(0, Math.abs(z) - mz + R)) > R) continue; for (let y = P / 2; y < alto; y += P) l.push([x, PIANO.y + y, cz + z]); }
  return l;
}
