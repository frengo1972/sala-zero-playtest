// Decalcomanie e occlusione della motovedetta, calcolate all'avvio.
import { SCAFO } from './modelli.js';

// Riquadri in coordinate del modello: [x0, x1, y0, y1]. Lo shader usa gli stessi numeri.
export const RIQ_SCAFO = [-8, 8, -1, 3], RIQ_ALTO = [-4, 4, 1, 3];

// Quattro fasce sovrapposte: scafo a dritta, scafo a sinistra, tuga a dritta, tuga a sinistra.
// Alfa premoltiplicato: vernice, scritte, colature di ruggine e di sale, giunti e bulloni.
export function decalcomanie(lato) {
  const c = document.createElement('canvas'); c.width = c.height = lato; const x = c.getContext('2d'), H = lato / 4, W = lato; let seme = 7;
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647, tra = (a, b) => a + (b - a) * caso();
  const scritta = (t, px, py, h, col, stretta = 0.82, peso = 800, al = 'center') => { x.save(); x.translate(px, py); x.scale(stretta, 1); x.font = `${peso} ${h}px "Avenir Next Condensed","Roboto Condensed","Arial Narrow",Arial,sans-serif`; x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(t, 0, 0); x.restore(); };
  const cola = (px, py, l, w, col, a) => { const g = x.createLinearGradient(0, py, 0, py + l); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.25, `rgba(${col},${a * 0.6})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.moveTo(px - w / 2, py); x.lineTo(px + w / 2, py); const s = tra(-0.4, 0.4) * w; x.lineTo(px + w * 0.22 + s, py + l); x.lineTo(px - w * 0.18 + s, py + l); x.fill(); };
  const RUGG = '92,44,16', SALE = '196,200,196', SPORCO = '22,20,16';
  for (let f = 0; f < 4; f++) {
    const dr = f % 2 === 0, R = f < 2 ? RIQ_SCAFO : RIQ_ALTO, U = X => { const u = (X - R[0]) / (R[1] - R[0]) * W; return dr ? u : W - u; }, V = Y => (R[3] - Y) / (R[3] - R[2]) * H, m = W / (R[1] - R[0]), my = H / (R[3] - R[2]);
    x.save(); x.beginPath(); x.rect(0, f * H, W, H); x.clip(); x.translate(0, f * H);
    if (f < 2) {
      // fascia obliqua, sigla, nome, marche d'immersione
      const obl = (a, b, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(U(a), V(0.02)); x.lineTo(U(b), V(0.02)); x.lineTo(U(b + 0.75), V(2.6)); x.lineTo(U(a + 0.75), V(2.6)); x.fill(); };
      obl(1.55, 1.78, '#c9ccc7'); obl(1.86, 2.75, '#c2481a'); obl(2.83, 2.95, '#c9ccc7');
      scritta('SZ 24', U(4.55), V(1.13), 0.62 * my, '#d2d4cf'); scritta('SOCCORSO', U(-1.55), V(0.60), 0.52 * my, '#d2d4cf', 0.95);
      scritta('BURRASCA', U(-5.9), V(0.62), 0.24 * my, '#c9ccc7', 0.95, 700);
      for (const X of [-6.9, 5.35]) for (let k = 0; k < 6; k++) scritta(String(6 + k), U(X), V(-0.42 + k * 0.2), 0.10 * my, '#d2d4cf', 1, 700);
      // ombrinali con colature
      for (const X of [-6.4, -5.1, -3.8, -2.4, -0.6, 0.9, 3.2]) { const s = (X + 7.5) / 14.4, y = SCAFO.bordo(s) + 0.05; x.fillStyle = '#050607'; x.beginPath(); x.roundRect(U(X) - 0.13 * m, V(y + 0.035), 0.26 * m, 0.07 * my, 0.03 * my); x.fill(); for (let k = 0; k < 9; k++) cola(U(X) + tra(-0.12, 0.12) * m, V(y - 0.03), tra(0.3, 1.0) * my, tra(0.01, 0.045) * m, caso() < 0.45 ? RUGG : caso() < 0.5 ? SALE : SPORCO, tra(0.08, 0.32)); }
      // bulloni del parabordo e strisciate
      for (let X = -7.3; X < 6.2; X += 0.33) { const s = (X + 7.5) / 14.4, y = SCAFO.bordo(s) - 0.25; if (caso() < 0.6) cola(U(X), V(y), tra(0.08, 0.5) * my, tra(0.008, 0.02) * m, RUGG, tra(0.15, 0.42)); }
      for (let k = 0; k < 70; k++) { const X = tra(-7.3, 5.5), y = tra(0.15, 0.95), l = tra(0.05, 0.6) * m; x.strokeStyle = `rgba(${caso() < 0.5 ? SALE : '8,9,11'},${tra(0.08, 0.35)})`; x.lineWidth = tra(0.5, 2.2) * W / 2048; x.beginPath(); x.moveTo(U(X), V(y)); x.quadraticCurveTo(U(X) + l * 0.5, V(y) + tra(-4, 4), U(X) + l, V(y) + tra(-8, 8)); x.stroke(); }
      for (let k = 0; k < 6; k++) cola(U(6.35 + tra(-0.15, 0.1)), V(1.75), tra(0.5, 1.3) * my, tra(0.015, 0.05) * m, RUGG, tra(0.2, 0.5));
      // giunti delle lamiere
      for (const X of [-5.3, -2.9, -0.4, 3.4, 5.2]) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(U(X), V(2.4), 1.6 * W / 2048, 2.2 * my); x.fillStyle = 'rgba(190,200,210,.10)'; x.fillRect(U(X) + 2 * W / 2048, V(2.4), 1.2 * W / 2048, 2.2 * my); }
    } else {
      scritta('SOCCORSO IN MARE', U(0.72), V(1.795), 0.155 * my, '#e2e3de', 0.95, 700);
      // sportelli, giunti, viti
      const port = (a, b, y0, y1) => { x.strokeStyle = 'rgba(20,6,2,.75)'; x.lineWidth = 3 * W / 2048; x.beginPath(); x.roundRect(Math.min(U(a), U(b)), V(y1), Math.abs(b - a) * m, (y1 - y0) * my, 0.05 * m); x.stroke(); x.strokeStyle = 'rgba(255,190,150,.28)'; x.lineWidth = 1.2 * W / 2048; x.beginPath(); x.roundRect(Math.min(U(a), U(b)) + 3, V(y1) + 3, Math.abs(b - a) * m, (y1 - y0) * my, 0.05 * m); x.stroke(); for (const X of [a + 0.05, b - 0.05]) for (const Y of [y0 + 0.05, y1 - 0.05]) { x.fillStyle = 'rgba(30,12,6,.8)'; x.beginPath(); x.arc(U(X), V(Y), 0.012 * m, 0, 7); x.fill(); cola(U(X), V(Y), tra(0.05, 0.25) * my, 0.018 * m, RUGG, tra(0.1, 0.5)); } };
      port(0.25, 1.3, 1.16, 1.66); port(-2.72, -2.12, 1.2, 1.72); x.fillStyle = 'rgba(12,8,6,.85)'; for (let k = 0; k < 6; k++) x.fillRect(Math.min(U(0.42), U(1.12)), V(1.58 - k * 0.055), 0.70 * m, 0.024 * my);
      x.fillStyle = '#c9b21c'; x.beginPath(); x.moveTo(U(2.35), V(1.72)); x.lineTo(U(2.26), V(1.57)); x.lineTo(U(2.44), V(1.57)); x.fill(); x.fillStyle = '#111'; x.fillRect(U(2.35) - 2, V(1.68), 4 * W / 2048, 0.05 * my);
      for (let k = 0; k < 46; k++) cola(U(tra(-2.6, 1.6)), V(tra(2.34, 2.40)), tra(0.08, 0.4) * my, tra(0.006, 0.03) * m, caso() < 0.7 ? SPORCO : SALE, tra(0.06, 0.26)); for (let k = 0; k < 60; k++) cola(U(tra(-2.9, 2.9)), V(tra(1.88, 1.96)), tra(0.1, 0.7) * my, tra(0.006, 0.035) * m, caso() < 0.55 ? SPORCO : caso() < 0.5 ? RUGG : SALE, tra(0.05, 0.25));
    }
    x.restore();
  }
  // Graffi e scrostature che interrompono le scritte
  x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 2600; k++) { x.fillStyle = `rgba(0,0,0,${tra(0.2, 0.9)})`; const r = tra(0.3, 2.2) * W / 2048; x.beginPath(); x.ellipse(caso() * W, caso() * lato, r * tra(0.6, 5), r * 0.7, tra(-0.3, 0.3), 0, 7); x.fill(); }
  return c;
}

// Visibilità del cielo attorno al modello, in quattro direzioni tetraedriche (RGBA).
// Le superfici diventano voxel, poi da ogni cella partono raggi corti in tutte le direzioni.
export const VOL = { o: [-8.6, -1.2, -2.8], d: [17.2, 6.4, 5.6], n: [86, 32, 28] };
export function occlusione(dati, passo = 14) {
  const { o, d, n } = VOL, F = 2, N = n.map(x => x * F), v = new Uint8Array(N[0] * N[1] * N[2]), h = d.map((x, i) => x / N[i]), id = (x, y, z) => x + N[0] * (y + N[1] * z);
  for (let t = 0; t < dati.length; t += passo * 3) {
    const a = [dati[t], dati[t + 1], dati[t + 2]], b = [0, 1, 2].map(i => dati[t + passo + i] - a[i]), c = [0, 1, 2].map(i => dati[t + 2 * passo + i] - a[i]), nb = Math.max(1, Math.ceil(Math.hypot(...b) / 0.08)), nc = Math.max(1, Math.ceil(Math.hypot(...c) / 0.08));
    for (let i = 0; i <= nb; i++) for (let j = 0; j <= nc; j++) { const u = i / nb, w = j / nc; if (u + w > 1.0001) continue; const q = [0, 1, 2].map(k => Math.floor((a[k] + b[k] * u + c[k] * w - o[k]) / h[k])); if (q.every((x, k) => x >= 0 && x < N[k])) v[id(...q)] = 1; }
  }
  const T = [[1, 1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, 1]].map(p => p.map(x => x / Math.sqrt(3))), R = [], ND = 40; for (let i = 0; i < ND; i++) { const y = 1 - (i + 0.5) / ND * 2, r = Math.sqrt(1 - y * y), f = i * 2.39996; R.push([Math.cos(f) * r, y, Math.sin(f) * r]); }
  const P = R.map(r => T.map(t => Math.max(0, r[0] * t[0] + r[1] * t[1] + r[2] * t[2]) ** 1.5)), S = [0, 1, 2, 3].map(k => P.reduce((a, p) => a + p[k], 0)), out = new Uint8Array(n[0] * n[1] * n[2] * 4), pieni = new Uint8Array(n[0] * n[1] * n[2]);
  let w = 0; for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, w++) {
    const p = [(x + 0.5) * F, (y + 0.5) * F, (z + 0.5) * F], q = [0, 0, 0, 0]; let qui = 0; for (let k = 0; k < 8; k++) qui += v[id(x * F + (k & 1), y * F + (k >> 1 & 1), z * F + (k >> 2))]; pieni[w] = qui > 4 ? 1 : 0;
    R.forEach((r, i) => { let vis = 1; for (let s = 1.6; s < 20; s += 1 + s * 0.12) { const X = Math.floor(p[0] + r[0] * s), Y = Math.floor(p[1] + r[1] * s), Z = Math.floor(p[2] + r[2] * s); if (X < 0 || Y < 0 || Z < 0 || X >= N[0] || Y >= N[1] || Z >= N[2]) break; if (v[id(X, Y, Z)]) { vis = Math.min(1, s / 20) ** 1.2 * 0.8; break; } } for (let k = 0; k < 4; k++) q[k] += vis * P[i][k]; });
    for (let k = 0; k < 4; k++) out[w * 4 + k] = Math.round(q[k] / S[k] * 255);
  }
  return { dati: out, n };
}
