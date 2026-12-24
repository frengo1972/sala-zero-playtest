// Quadro di volo disegnato su una tela 2D: mirino, agganci, anticipo, frecce, allarmi.
import { V, cl, tan, min, max, abs, sin, cos, atan2, PI, TAU } from './mat.js';
export class Quadro {
  constructor(tela) { this.tela = tela; this.c = tela.getContext('2d'); }
  dimensiona(w, h) { const d = min(devicePixelRatio || 1, 2); this.w = w; this.h = h; this.tela.width = w * d; this.tela.height = h * d; this.c.setTransform(d, 0, 0, d, 0, 0); this.u = min(w, h) / 100; this.pic = h < 520 || w < 900; this.giu = this.pic && h > w ? 76 : 0; }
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
    this.vita(g, cam); this.radar(g); this.specchio(g);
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
    if (n.rischio && t * 7 % 2 < 1.3) this.testo(g.reatt ? 'OSTACOLO  ·  VIRA' : 'QUOTA  ·  RISALI', w / 2, h * 0.2 + 22, '#ff8a70', 15);
    for (const s of g.scritte) { const e = s.t / s.d; c.globalAlpha = cl(4 * (1 - e)) * (this.pic ? 0.75 : 1); this.testo(s.x, w / 2, h * (s.y || 0.3) - e * 18, s.k, (s.s || 20) * (this.pic ? 0.7 : 1)); c.globalAlpha = 1; }
  }
  // Scudo a sinistra e scafo a destra, ad arco attorno alla nave: trasparenti se tutto va bene, accesi quando serve
  vita(g, cam) {
    const n = g.nave, q = this.proietta(cam, n.pos); if (q.z < 1) return; const { c, pic } = this, r = max(pic ? 58 : 84, q.k * 6.9), L = pic ? 5 : 7, lampo = cl(1.2 - n.danno), y = q.y + (pic ? 2 : 4); c.lineCap = 'round';
    for (const [v, a, s, k, nome] of [[n.scudo, PI, -1, '#6fdcff', 'SCUDO'], [n.scafo, 0, 1, n.scafo < 35 ? '#ff5a48' : n.scafo < 65 ? '#ffb04a' : '#eef4f7', 'SCAFO']]) {
      const basso = v < 35, al = basso ? 0.65 + 0.3 * sin(g.t * 9) : 0.42 + 0.45 * lampo, da = a + s * -0.62, A = f => a - s * (f - 0.5) * 1.24; c.globalAlpha = 0.34; this.arco(q.x, y, r, min(A(0), A(1)), max(A(0), A(1)), '#02060f', L + 3); c.globalAlpha = 0.25; this.arco(q.x, y, r, min(A(0), A(1)), max(A(0), A(1)), k, L); c.globalAlpha = al; if (v > 1) this.arco(q.x, y, r, min(A(0), A(v / 100)), max(A(0), A(v / 100)), k, L);
      c.globalAlpha = max(0.7, al); this.testo(nome + ' ' + Math.ceil(v), q.x + s * cos(0.62) * r, y + (pic ? -1 : 1) * sin(0.62) * r + (pic ? -9 : 18), k, pic ? 10 : 12); c.globalAlpha = 1;
    } c.lineCap = 'butt';
  }
  // Radar visto dall'alto: la nave è al centro, la prua è in su
  radar(g) {
    const { c, h, pic } = this, n = g.nave, R = pic ? 42 : 76, x = (pic ? 20 : 26) + R, y = pic ? 58 + R + this.giu : h - R - 46, P = 520, t = g.t, V1 = '#5dffa0', dietro = g.dietro(); c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = '#03150dA8'; c.fill(); c.clip();
    if (dietro.length) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, R, PI * 0.22, PI * 0.78); c.closePath(); c.fillStyle = `rgba(255,70,50,${0.16 + 0.12 * sin(t * 10)})`; c.fill(); }
    for (let i = 0; i < 14; i++) { const a = t * 2.2 - i * 0.045; this.linea(x, y, x + cos(a) * R, y + sin(a) * R, `rgba(93,255,160,${0.4 * (1 - i / 14) ** 2})`, 2); } c.globalAlpha = 0.35; for (const k of [0.33, 0.66]) this.arco(x, y, R * k, 0, TAU, V1, 1); this.linea(x - R, y, x + R, y, V1, 1); this.linea(x, y - R, x, y + R, V1, 1); c.globalAlpha = 1;
    const su = (p, bordo) => { const d = V.meno(p, n.pos); let a = V.dot(d, n.b.r) / P, b = V.dot(d, n.b.f) / P; const l = Math.hypot(a, b); if (l > 0.93) { if (!bordo) return null; a *= 0.93 / l; b *= 0.93 / l; } return [x + a * R, y - b * R, V.dot(d, n.b.u)]; }, s = pic ? 3 : 4.5;
    for (const o of g.obiettivi().slice(0, 5)) { const q = su(o.p, true); if (!q) continue; c.save(); c.translate(q[0], q[1]); c.rotate(PI / 4); c.fillStyle = o.k || '#ffc04a'; c.fillRect(-s * 0.8, -s * 0.8, s * 1.6, s * 1.6); c.restore(); }
    for (const e of g.nemici) { if (!e.vivo) continue; const q = su(e.centro); if (!q) continue; if (e.fisso) { c.fillStyle = '#ff9a6a90'; c.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); continue; } const a = atan2(-V.dot(e.b.f, n.b.f), V.dot(e.b.f, n.b.r)); c.save(); c.translate(q[0], q[1]); c.rotate(a); c.beginPath(); c.moveTo(s * 1.3, 0); c.lineTo(-s, -s * 0.9); c.lineTo(-s, s * 0.9); c.closePath(); c.fillStyle = '#ff6a50'; c.fill(); c.restore(); if (abs(q[2]) > 70) this.linea(q[0] + s * 1.8, q[1] - 3, q[0] + s * 1.8, q[1] + 3 , '#ff6a50', 1.5); }
    for (const m of g.missiliN) { const q = su(m.pos, true); if (q && t * 9 % 2 < 1.3) { c.beginPath(); c.arc(q[0], q[1], s * 0.75, 0, TAU); c.fillStyle = '#ffffff'; c.fill(); } }
    c.beginPath(); c.moveTo(x, y - s * 1.5); c.lineTo(x - s, y + s); c.lineTo(x + s, y + s); c.closePath(); c.fillStyle = '#d9ffe8'; c.fill(); c.restore(); this.arco(x, y, R, 0, TAU, '#5dffa0b0', 1.5);
    if (!g.atto?.turboFisso) { const m = n.marcia, Y = y + R + (pic ? 14 : 20); this.testo(['LENTA', 'CROCIERA', 'VELOCE'][m], x + (pic ? 14 : 18), Y, '#c8fbff', pic ? 10 : 12); for (let i = 0; i < 3; i++) { c.fillStyle = i <= m ? '#c8fbff' : '#c8fbff38'; c.fillRect(x - (pic ? 40 : 58) + i * (pic ? 7 : 9), Y - (pic ? 3 : 4) - i * 2.5, pic ? 5 : 6, 4 + i * 2.5); } }
  }
  // Specchio: compare solo quando qualcuno è alle spalle. Sagome semplici, leggibili anche su un telefono
  specchio(g) {
    const L = g.dietro(), { c, w, pic } = this, n = g.nave; this.sp = cl((this.sp || 0) + (L.length ? 0.12 : -0.06)); if (this.sp < 0.02) return; const W = pic ? 150 : 230, H = pic ? 50 : 72, x = pic ? w - W - 20 : (w - W) / 2, y = pic ? 66 + this.giu : 92, cx = x + W / 2, cy = y + H * 0.45; c.save(); c.globalAlpha = this.sp; c.beginPath(); c.roundRect(x, y, W, H, 9); c.fillStyle = '#050b16c8'; c.fill(); c.save(); c.clip();
    this.linea(x, cy + H * 0.2, x + W, cy + H * 0.2, '#6fdcff30', 1); const vis = p => { const d = V.meno(p, n.pos), z = -V.dot(d, n.b.f); return z < 4 ? null : [cx + V.dot(d, n.b.r) / z * W * 0.75, cy - V.dot(d, n.b.u) / z * W * 0.75, z]; };
    for (const e of L) { const q = vis(e.pos); if (!q) continue; const s = cl(900 / q[2], 5, H * 0.4), X = cl(q[0], x + s, x + W - s), Y = cl(q[1], y + s, y + H - s), k = q[2] < 120 ? '#ff6a50' : '#ffb08a'; c.beginPath(); c.arc(X, Y, s * 0.36, 0, TAU); c.fillStyle = k; c.fill(); this.linea(X - s * 0.8, Y, X + s * 0.8, Y, k, max(1.5, s * 0.13)); for (const v of [1, -1]) { c.beginPath(); c.moveTo(X + v * s * 0.7, Y - s); c.lineTo(X + v * s * 0.98, Y); c.lineTo(X + v * s * 0.7, Y + s); c.lineWidth = max(2, s * 0.2); c.strokeStyle = k; c.stroke(); } }
    for (const b of g.colpiN) { const q = vis(b.p); if (q && q[2] < 260) { c.beginPath(); c.arc(q[0], q[1], cl(160 / q[2], 1.5, 6), 0, TAU); c.fillStyle = '#7dff9a'; c.fill(); } }
    c.restore(); c.beginPath(); c.roundRect(x, y, W, H, 9); c.strokeStyle = '#ff8a70'; c.lineWidth = 1.5; c.stroke(); const pronto = n.cdDiv <= 0; this.testo(pronto ? (g.cmd.tocco ? 'ALLE SPALLE · DIVERSIVO' : 'ALLE SPALLE · PREMI C') : 'ALLE SPALLE', cx, y + H + (pic ? 13 : 17), pronto && g.t * 5 % 2 < 1 ? '#ffffff' : '#ff8a70', pic ? 10 : 12); c.restore();
  }
}
