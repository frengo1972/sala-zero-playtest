// Frammenti di lava: moto balistico con attrito quadratico dell'aria, rimbalzi e braci dove cadono.
export class Bombe {
  constructor(max = 7000) { this.max = max; this.n = 0; for (const k of ['x', 'y', 'z', 'u', 'v', 'w', 'd', 't', 'r', 'px', 'py', 'pz']) this[k] = new Float32Array(max); this.out = new Float32Array(max * 8); this.impatti = 0; }
  azzera() { this.n = 0; this.impatti = 0; this.scelta = -1; }
  lancia(quanti, o, vel, apertura, raggio) {
    for (let k = 0; k < quanti && this.n < this.max; k++) {
      const i = this.n++, a = Math.random() * 6.283, q = Math.random(), th = apertura * (0.12 + Math.abs(Math.random() + Math.random() + Math.random() - 1.5) * 0.95), s = vel * (0.38 + 0.72 * Math.sqrt(q)), rr = Math.sqrt(Math.random()) * raggio;
      this.x[i] = this.px[i] = o[0] + Math.cos(a) * rr; this.y[i] = this.py[i] = o[1] + 4; this.z[i] = this.pz[i] = o[2] + Math.sin(a) * rr;
      this.u[i] = Math.cos(a) * Math.sin(th) * s; this.v[i] = Math.cos(th) * s; this.w[i] = Math.sin(a) * Math.sin(th) * s;
      this.d[i] = 0.12 + Math.random() ** 5 * 1.9; this.t[i] = 0; this.r[i] = 0;
    }
  }
  passo(dt, vento, ril, nuove) {
    const m = Math.max(1, Math.ceil(dt / 0.05)), h = dt / m, cima = ril.fondo + 260;
    for (let i = 0; i < this.n; i++) {
      this.px[i] = this.x[i]; this.py[i] = this.y[i]; this.pz[i] = this.z[i]; let via = false;
      for (let s = 0; s < m; s++) {
        // attrito: ½·ρ·Cd·A/m con roccia vescicolare a 1500 kg/m³
        const au = this.u[i] - vento, vv = Math.hypot(au, this.v[i], this.w[i]), k = 0.00055 / this.d[i] * vv;
        this.u[i] -= au * k * h; this.w[i] -= this.w[i] * k * h; this.v[i] -= (9.81 + this.v[i] * k) * h;
        this.x[i] += this.u[i] * h; this.y[i] += this.v[i] * h; this.z[i] += this.w[i] * h; this.t[i] += h;
        if (this.y[i] < cima && this.v[i] < 0) {
          const g = ril.altezza(this.x[i], this.z[i]);
          if (this.y[i] <= Math.max(0, g)) {
            const [gx, gz] = ril.pendenza(this.x[i], this.z[i]), n = 1 / Math.hypot(gx, 1, gz), vn = (-this.u[i] * gx + this.v[i] - this.w[i] * gz) * n, sp = Math.hypot(this.u[i], this.v[i], this.w[i]);
            if (!this.r[i]) this.impatti++;
            if (g > 0) nuove.push(this.x[i], this.z[i], 5 + this.d[i] * 9, Math.min(1, this.calore(i) * (0.45 + this.d[i] * 0.4)));
            if (g > 0 && this.r[i] < 3 && sp > 9 && this.i !== i) { const e = 1.32 + Math.random() * 0.12; this.u[i] = (this.u[i] + gx * n * vn * e) * 0.62; this.v[i] = (this.v[i] - n * vn * e) * 0.62; this.w[i] = (this.w[i] + gz * n * vn * e) * 0.62; this.y[i] = g + 0.5; this.r[i]++; } else { via = true; break; }
          }
        }
      }
      if (this.t[i] > 70) via = true;
      if (via) { if (this.scelta === i) this.scelta = -1; const j = --this.n; if (i !== j) { for (const k of ['x', 'y', 'z', 'u', 'v', 'w', 'd', 't', 'r', 'px', 'py', 'pz']) this[k][i] = this[k][j]; if (this.scelta === j) this.scelta = i; i--; } }
    }
  }
  calore(i) { return 1.06 * Math.exp(-this.t[i] / (3.4 + this.d[i] * 10)); }
  riempi() { const o = this.out; for (let i = 0, k = 0; i < this.n; i++) { o[k++] = this.x[i]; o[k++] = this.y[i]; o[k++] = this.z[i]; o[k++] = this.px[i]; o[k++] = this.py[i]; o[k++] = this.pz[i]; o[k++] = i === this.scelta ? 0 : this.calore(i); o[k++] = this.d[i]; } return o; }
  scegli() { let m = -1, s = 0; for (let i = 0; i < this.n; i++) { const q = this.v[i] + Math.hypot(this.u[i], this.w[i]) * 1.6 + this.d[i] * 14; if (this.v[i] > 15 && q > s) { s = q; m = i; } } return this.scelta = m; }
}
