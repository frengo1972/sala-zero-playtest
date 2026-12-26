// Fili di slime tra ciò che si tira e la massa. La maglia della simulazione (3 mm) non può seguire un filo sottile:
// qui ogni filo è un tratto viscoelastico con volume costante, che si assottiglia, si allenta e si spezza.
import { legge } from './materia.js';
export const MAX_FILI = 10;
const RITIRO = 0.22;

export class Fili {
  constructor() { this.v = []; }
  vuota() { this.v = []; }
  // Al momento della presa: un filo grosso e alcuni sottili attorno. base e capo sono punti {x,y,z} vivi.
  nasci(id, punto, r, col) {
    const n = 5;
    for (let i = 0; i < n; i++) {
      if (this.v.length >= MAX_FILI) break;
      const a = Math.random() * 6.283, q = i ? r * (0.45 + 0.4 * Math.random()) : 0;
      this.v.push({ id, dx: Math.cos(a) * q, dz: Math.sin(a) * q, base: { ...punto }, capo: { ...punto }, r: i ? 0.0011 + 0.0012 * Math.random() : r * 0.62, r0: 0, b: 1, L: 0.012, col, forza: i ? 0.35 + 0.5 * Math.random() : 1, rotto: 0, principale: !i });
      const f = this.v.at(-1); f.r0 = f.r;
    }
  }
  lascia(id) { for (const f of this.v) if (f.id === id) f.libero = true; }
  // capi: Map id -> {x,y,z}; suolo(x,z,y): quota della massa sotto quel punto. Restituisce gli strappi {x, forza, r}.
  passo(dt, capi, suolo, dose, carica) {
    const rotti = [], l = legge(dose), limite = (4 + l.limite * 0.55) * (1 - Math.min(0.9, 2 * carica)), k = Math.exp(-dt / l.tau);
    for (const f of this.v) {
      if (f.rotto) { f.rotto += dt; continue; }
      const c = capi.get(f.id);
      if (c) { f.capo.x = c.x + f.dx * 0.5; f.capo.y = c.y - (c.r || 0) * 0.55; f.capo.z = c.z + f.dz * 0.5; }
      const y = suolo(f.base.x + f.dx, f.base.z + f.dz, f.capo.y); f.base.y += (y - f.base.y) * Math.min(1, dt * 12);
      // Il piede segue di poco la mano: la massa si lascia trascinare.
      f.base.x += (f.capo.x - f.base.x) * Math.min(1, dt * 0.5); f.base.z += (f.capo.z - f.base.z) * Math.min(1, dt * 0.5);
      const d = Math.max(0.012, Math.hypot(f.capo.x - f.base.x - f.dx, f.capo.y - f.base.y, f.capo.z - f.base.z - f.dz)), e = (d - f.L) / (f.L * dt);
      if (d > f.L) { f.r *= Math.sqrt(f.L / d); f.b = 1 + (f.b * (d / f.L) ** 2 - 1) * k; } else { f.r = Math.min(f.r0, f.r * Math.sqrt(f.L / d)); f.b = 1 + (f.b - 1) * k; }
      f.L = d; f.vel = Math.max(0, e);
      // Il liquido scende verso le estremità: tanto più in fretta quanto meno legami ci sono.
      if (d > 0.02) f.r *= Math.exp(-dt * (0.16 + 0.35 * Math.max(0, 1 - dose)) * (1.2 / (0.4 + f.r * 400)));
      if (f.libero && d <= 0.016) f.via = true;
      if (f.b > limite * f.forza || f.r < 0.00022) { f.rotto = 1e-3; rotti.push({ x: f.capo.x, forza: Math.min(1, f.b / 25) * (f.principale ? 1 : 0.35), r: f.r, principale: f.principale }); }
    }
    this.v = this.v.filter(f => !f.via && f.rotto < RITIRO);
    return rotti;
  }
  // Numeri per lo shader: base+raggio, capo+ritiro.
  dati(A, B, C) {
    A.fill(0); B.fill(0); C.fill(0); let n = 0;
    for (const f of this.v) { if (f.L < 0.0145 && !f.rotto) continue; A.set([f.base.x + f.dx, f.base.y - 0.002, f.base.z + f.dz, f.r], n * 4); B.set([f.capo.x, f.capo.y, f.capo.z, f.rotto ? Math.min(1, (f.rotto / RITIRO) ** 0.6) : 0], n * 4); C.set(f.col || [0, 0, 0, 0.3], n * 4); n++; }
    return n;
  }
}
