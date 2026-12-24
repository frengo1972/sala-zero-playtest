// Vettori come array [x,y,z]. Convenzione: destra = avanti × alto, y in alto.
export const { sin, cos, min, max, abs, hypot, PI, sqrt, exp, floor, sign, atan2, tan } = Math, TAU = PI * 2;
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export const liscio = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const verso = (v, t, k) => t + (v - t) * exp(-k); // avvicinamento esponenziale: k = velocità × dt
export const caso = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), segno = () => Math.random() < 0.5 ? -1 : 1;
export function seme(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const V = {
  piu: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  meno: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  per: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  croce: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  lun: a => hypot(a[0], a[1], a[2]),
  dist: (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  norm: a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  gira: (v, k, a) => { const c = cos(a), s = sin(a), d = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) * (1 - c); return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d]; },
  caso: (k = 1) => { const z = caso(-1, 1), a = caso(TAU), r = sqrt(1 - z * z) * k; return [r * cos(a), r * sin(a), z * k]; }
};
// Terna {r,u,f}: destra, alto, avanti
export const terna = (f, su = [0, 1, 0]) => { f = V.norm(f); let r = V.croce(f, su); if (V.lun(r) < 1e-4) r = V.croce(f, abs(f[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1]); r = V.norm(r); return { r, u: V.croce(r, f), f }; };
export const rolla = (b, a) => ({ r: V.gira(b.r, b.f, a), u: V.gira(b.u, b.f, a), f: b.f });
export const giraTerna = (b, k, a) => ({ r: V.gira(b.r, k, a), u: V.gira(b.u, k, a), f: V.gira(b.f, k, a) });
// Coordinate locali dei modelli: x a sinistra, y in alto, z in avanti (terna destrorsa)
export const inLocale = (b, pos, p, s = 1) => { const d = V.meno(p, pos); return [-V.dot(d, b.r) / s, V.dot(d, b.u) / s, V.dot(d, b.f) / s]; };
export const inMondo = (b, pos, l, s = 1) => [0, 1, 2].map(i => pos[i] + s * (-l[0] * b.r[i] + l[1] * b.u[i] + l[2] * b.f[i]));
// Matrice vista × prospettiva per colonne
export function prospettiva(cam, asp) {
  const { pos, r, u, f, fov, vicino = 0.8, lontano = 24000 } = cam, k = 1 / tan(fov / 2), A = (lontano + vicino) / (vicino - lontano), B = 2 * lontano * vicino / (vicino - lontano);
  const x = -V.dot(r, pos), y = -V.dot(u, pos), z = V.dot(f, pos), kx = k / asp;
  return new Float32Array([r[0] * kx, u[0] * k, -f[0] * A, f[0], r[1] * kx, u[1] * k, -f[1] * A, f[1], r[2] * kx, u[2] * k, -f[2] * A, f[2], x * kx, y * k, z * A + B, -z]);
}
// Distanza minima tra il segmento a-b e il punto p: [distanza, t]
export function segPunto(a, b, p) {
  const d = V.meno(b, a), q = V.meno(p, a), l = V.dot(d, d), t = l ? cl(V.dot(q, d) / l) : 0;
  return [hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t), t];
}
