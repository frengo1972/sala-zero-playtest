// Quadro di volo disegnato su una tela 2D: mirino, agganci, anticipo, frecce, allarmi.
import { V, cl, tan, min, max, abs, sin, cos, atan2, PI, TAU } from './mat.js';
export class Quadro {
  constructor(tela) { this.tela = tela; this.c = tela.getContext('2d'); }
  dimensiona(w, h) { const d = min(devicePixelRatio || 1, 2); this.w = w; this.h = h; this.tela.width = w * d; this.tela.height = h * d; this.c.setTransform(d, 0, 0, d, 0, 0); this.u = min(w, h) / 100; }
  proietta(cam, p) { const d = V.meno(p, cam.pos), z = V.dot(d, cam.f), k = this.h / 2 / tan(cam.fov / 2) / max(abs(z), 0.1); return { x: this.w / 2 + V.dot(d, cam.r) * k, y: this.h / 2 - V.dot(d, cam.u) * k, z, k }; }
  arco(x, y, r, a, b, k, w = 2) { const { c } = this; c.beginPath(); c.arc(x, y, r, a, b); c.strokeStyle = k; c.lineWidth = w; c.stroke(); }
  linea(x, y, a, b, k, w = 2) { const { c } = this; c.beginPath(); c.moveTo(x, y); c.lineTo(a, b); c.strokeStyle = k; c.lineWidth = w; c.stroke(); }
  testo(t, x, y, k, s = 13, al = 'center') { const { c } = this; c.font = `700 ${s}px ui-monospace,Consolas,monospace`; c.textAlign = al; c.lineWidth = 3; c.strokeStyle = '#020610c0'; c.strokeText(t, x, y); c.fillStyle = k; c.fillText(t, x, y); }
  angoli(x, y, r, k, w = 2) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.linea(x + a * r, y + b * r, x + a * r * 0.5, y + b * r, k, w); this.linea(x + a * r, y + b * r, x + a * r, y + b * r * 0.5, k, w); } }
  // Segnala un punto: a schermo con riquadro, altrimenti freccia sul bordo
  segnale(cam, p, k, etichetta, forte) {
    const { c, w, h, u } = this, q = this.proietta(cam, p), m = 46, dentro = q.z > 0 && q.x > m && q.x < w - m && q.y > m && q.y < h - m;
    if (dentro) { const r = cl(q.k * 5, 9, 60); c.save(); c.translate(q.x, q.y); c.rotate(PI / 4); c.strokeStyle = k; c.lineWidth = 2; c.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); c.restore(); if (etichetta) this.testo(etichetta, q.x, q.y + r + 17, k, 12); return; }
    let x = q.x - w / 2, y = q.y - h / 2; if (q.z < 0) { x = -x; y = -y; if (abs(x) + abs(y) < 1) y = 1; } const a = atan2(y, x), R = min((w / 2 - m) / max(abs(cos(a)), 1e-3), (h / 2 - (y > 0 ? 150 : m + 26)) / max(abs(sin(a)), 1e-3)), X = w / 2 + cos(a) * R, Y = h / 2 + sin(a) * R; c.save(); c.translate(X, Y); c.rotate(a); const s = forte ? 17 : 12; c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.7, -s * 0.75); c.lineTo(-s * 0.3, 0); c.lineTo(-s * 0.7, s * 0.75); c.closePath(); c.fillStyle = k; c.fill(); c.restore(); if (etichetta) this.testo(etichetta, X - cos(a) * 34, Y - sin(a) * 26 + 4, k, 12);
  }
  disegna(g, cam) {
    const { c, w, h } = this, n = g.nave; c.clearRect(0, 0, w, h); if (!g.inVolo) return; const mx = (g.cmd.mira[0] + 1) / 2 * w, my = (1 - g.cmd.mira[1]) / 2 * h, t = g.t;
    for (const o of g.obiettivi()) this.segnale(cam, o.p, o.k || '#ffc04a', o.e, true);
    for (const m of g.missiliN) { const d = V.dist(m.pos, n.pos); this.segnale(cam, m.pos, t * 9 % 2 < 1 ? '#ff4058' : '#ffd0d0', d < 400 ? (d | 0) + ' m' : '', true); }
    for (const e of g.nemici) { if (!e.vivo || e.fisso && e.hp === e.hpMax) continue; const q = this.proietta(cam, e.centro); if (q.z < 5) { if (!e.fisso && V.dist(e.pos, n.pos) < 260 && !g.per) this.segnale(cam, e.pos, '#ff6a50', ''); continue; } if (q.z > 520) continue; const r = cl(q.k * e.r * e.scala * 1.15, 9, 130); if (!e.fisso) this.angoli(q.x, q.y, r, '#ff7a5cb0', 1.5); if (e.hp < e.hpMax) { c.fillStyle = '#0009'; c.fillRect(q.x - 20, q.y - r - 9, 40, 4); c.fillStyle = '#ffb04a'; c.fillRect(q.x - 20, q.y - r - 9, 40 * cl(e.hp / e.hpMax), 4); } }
    if (g.anticipoMira) { const q = this.proietta(cam, g.anticipoMira); if (q.z > 0) { const p = this.proietta(cam, g.anticipoBers); this.linea(p.x, p.y, q.x, q.y, '#ffe08a55', 1); this.arco(q.x, q.y, 8, 0, TAU, '#ffe08a', 2); c.fillStyle = '#ffe08a'; c.fillRect(q.x - 1.5, q.y - 1.5, 3, 3); } }
    for (const [i, e] of g.agganci.entries()) { const q = this.proietta(cam, e.centro); if (q.z < 0) continue; const r = 20 + 4 * sin(t * 12); c.save(); c.translate(q.x, q.y); c.rotate(t * 2); this.angoli(0, 0, r, '#58ffd8', 2.5); c.restore(); this.testo(String(i + 1), q.x + r + 8, q.y - r, '#58ffd8', 13); }
    if (g.quasi) { const q = this.proietta(cam, g.quasi.e.centro); if (q.z > 0) this.arco(q.x, q.y, 26, -PI / 2, -PI / 2 + TAU * g.quasi.t, '#58ffd8', 3); }
    // mirino, calore ad arco, missili
    const k = n.bloccata ? '#ff5040' : g.sottoTiro ? '#ffb04a' : '#c8fbff', r = 19; this.arco(mx, my, 2, 0, TAU, k, 3); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; this.arco(mx, my, r, a - 0.42, a + 0.42, k, 2); } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.linea(mx + a * 8, my + b * 8, mx + a * 13, my + b * 13, k, 2);
    if (n.calore > 0.02 || n.bloccata) { this.arco(mx, my, r + 8, PI * 0.75, PI * 0.75 + PI * 1.5, '#ffffff22', 4); this.arco(mx, my, r + 8, PI * 0.75, PI * 0.75 + PI * 1.5 * cl(n.calore), n.calore > 0.75 || n.bloccata ? '#ff5040' : '#7de8ff', 4); }
    if (n.bloccata) this.testo('SURRISCALDATO', mx, my + 48, '#ff6a50', 12); for (let i = 0; i < 4; i++) { c.fillStyle = i < n.missili ? '#58ffd8' : '#58ffd830'; c.fillRect(mx + r + 16, my - 13 + i * 7, 9, 4); }
    if (g.cmd.tocco) for (const d of g.cmd.dita.values()) if (d.lato === 'sx') { this.arco(d.x, d.y, 46, 0, TAU, '#ffffff44', 2); this.arco(d.x + g.cmd.guida[0] * 40, d.y - g.cmd.guida[1] * 40, 18, 0, TAU, '#c8fbffaa', 3); }
    if (g.missiliN.some(m => V.dist(m.pos, n.pos) < 200)) this.testo('MISSILE  ·  AVVITATI O ABBATTILO', w / 2, h * 0.2, t * 6 % 2 < 1 ? '#ff5068' : '#ffd0d0', 15);
    for (const s of g.scritte) { const e = s.t / s.d; c.globalAlpha = cl(4 * (1 - e)); this.testo(s.x, w / 2, h * (s.y || 0.3) - e * 18, s.k, s.s || 20); c.globalAlpha = 1; }
  }
}
