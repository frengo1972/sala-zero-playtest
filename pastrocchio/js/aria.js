// Aria intrappolata: si allaga d'aria il volume partendo dall'alto; ciò che resta asciutto è una tasca chiusa.
import { CIOTOLA, LATO, ALTO, CY } from './materia.js';
let S, solido, dim = '';
export function tasche(dens, vx, vy, vz, sogliaHalf, piatto) {
  const k = vx > 80 ? 2 : 1, X = vx / k | 0, Y = vy / k | 0, Z = vz / k | 0, N = X * Y * Z, h = LATO / X;
  if (dim !== N + '/' + piatto) {
    dim = N + '/' + piatto; S = new Uint8Array(N); solido = new Uint8Array(N);
    for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const a = (x + 0.5) * h - LATO / 2, b = (y + 0.5) * ALTO / Y, c = (z + 0.5) * h - LATO / 2; if (!piatto && b < CIOTOLA.orlo && Math.hypot(a, b - CY, c) > CIOTOLA.R - 0.007 || b < CIOTOLA.fondo + 0.005) solido[(z * Y + y) * X + x] = 1; }
  }
  // 1 aria non ancora raggiunta, 0 il resto
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const n = (z * Y + y) * X + x; S[n] = solido[n] ? 0 : dens[(z * k * vy + y * k) * vx + x * k] < sogliaHalf ? 1 : 0; }
  const pila = [], onda = (seme, raccogli) => { pila.push(seme); S[seme] = 0; let n = 0, sx = 0, sy = 0, sz = 0; while (pila.length) { const c = pila.pop(), x = c % X, y = (c / X | 0) % Y, z = c / (X * Y) | 0; n++; if (raccogli) { sx += x; sy += y; sz += z; } if (x && S[c - 1]) { S[c - 1] = 0; pila.push(c - 1); } if (x < X - 1 && S[c + 1]) { S[c + 1] = 0; pila.push(c + 1); } if (y && S[c - X]) { S[c - X] = 0; pila.push(c - X); } if (y < Y - 1 && S[c + X]) { S[c + X] = 0; pila.push(c + X); } if (z && S[c - X * Y]) { S[c - X * Y] = 0; pila.push(c - X * Y); } if (z < Z - 1 && S[c + X * Y]) { S[c + X * Y] = 0; pila.push(c + X * Y); } } return { n, x: (sx / n + 0.5) * h - LATO / 2, y: (sy / n + 0.5) * ALTO / Y, z: (sz / n + 0.5) * h - LATO / 2 }; };
  const cima = (Y - 1) * X + (X >> 1) + (Z >> 1) * X * Y; if (S[cima]) onda(cima);
  const esito = []; for (let n = 0; n < N; n++) if (S[n]) { const t = onda(n, true); if (t.y > CIOTOLA.fondo + 0.006) esito.push({ x: t.x, y: t.y, z: t.z, r: Math.cbrt(t.n * h * h * h * 0.75 / Math.PI) }); }
  return esito;
}
