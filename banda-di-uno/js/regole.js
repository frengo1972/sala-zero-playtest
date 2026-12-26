// Banda di uno: regole del colpo. Passo fisso, nessun caso, nessuna pagina: gira uguale nel browser e in Node.
export const PASSO = 1 / 60, BATTUTA = 120;               // una battuta = 2 secondi = 120 passi
export const PASSI_LADRO = 3.7, PASSI_PESO = 2.1, LANCIO = 3.3, VOLO = 30, FISCHIO = 6.5, RAGGIO = .27;
export const VISTA = 4.3, MEZZO = .5, VISTA_CAM = 5, MEZZO_CAM = .36;
const TAU = Math.PI * 2, giro = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const LEVE = { 1: 'X', 2: 'Y', 3: 'Z' }, PORTE = 'ABCXYZ';

// Pianta: # muro, o vetrina, = balaustra, v condotto, F furgone, S partenza, abc piastre, ABC porte delle piastre,
// 123 leve, XYZ porte delle leve, * refurtiva, @ refurtiva pesante, spazio = fuori
export class Pianta {
  constructor(L) {
    this.L = L; this.r = L.mappa; this.h = this.r.length; this.w = Math.max(...this.r.map(x => x.length)); this.c = [];
    this.piastre = []; this.leve = []; this.porte = []; this.furgone = []; this.cose = []; this.laser = L.laser || [];
    let n = 0;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const k = this.r[y][x] || ' ', p = { x: x + .5, y: y + .5 }; this.c.push(k);
      if (k === 'S') this.via = p; else if (k === 'F') this.furgone.push(p);
      else if ('abc'.includes(k)) this.piastre.push({ ...p, k: k.toUpperCase() });
      else if ('123'.includes(k)) this.leve.push({ ...p, k: LEVE[k] });
      else if (PORTE.includes(k)) this.porte.push({ ...p, k });
      else if (k === '*' || k === '@') { const t = (L.cose || [])[n] || 'radio'; n++; this.cose.push({ ...p, tipo: t, peso: k === '@' }); }
    }
  }
  a(x, y) { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= this.w || y >= this.h ? ' ' : this.c[y * this.w + x]; }
}

export class Colpo {
  // banda: riprese già tenute. attivo: se vero c'è anche un ladro guidato dal giocatore.
  constructor(P, banda = [], attivo = true) {
    this.P = P; this.banda = banda; this.fine = P.L.battute * BATTUTA; this.t = 0; this.eventi = []; this.vinto = false; this.quando = 0;
    this.ladri = banda.map((r, i) => this.nuovo(i, r)); this.io = null;
    if (attivo) { this.io = this.nuovo(banda.length, null); this.io.rec = { x: [], y: [], d: [], az: [] }; this.ladri.push(this.io); }
    this.cose = P.cose.map((c, i) => ({ ...c, i, stato: 'terra', chi: -1, z: 0, v: 0 }));
    this.aperte = {}; for (const k of PORTE) this.aperte[k] = false; this.leve = {}; this.premute = P.piastre.map(() => false);
    this.guardie = (P.L.guardie || []).map((g, i) => ({ i, x: g.giro[0][0] + .5, y: g.giro[0][1] + .5, d: g.dir ?? 0, dir: g.dir ?? 0, giro: g.giro, sosta: g.sosta ?? .8, lenta: g.passo ?? 1.7, n: 0, stato: 'ronda', aspetta: g.sosta ?? .8, via: null, allarme: 0, meta: null, cerca: 0 }));
    this.camere = (P.L.camere || []).map((c, i) => ({ ...c, i, x: c.x + .5, y: c.y + .5, d: c.dir, allarme: 0 }));
    this.aggiornaPorte(); this.aggiornaCamere();
  }
  nuovo(i, r) { return { i, rec: r, x: this.P.via.x, y: this.P.via.y, d: 0, vx: 0, vy: 0, mani: -1, stato: 'via', visto: 0, n: 0, fermo: false }; }
  // --- cosa ferma cosa
  chiusa(k) { return PORTE.includes(k) && !this.aperte[k]; }
  passa(x, y, pieno) { const k = this.P.a(x, y); return !(k === '#' || k === 'o' || k === '=' || k === ' ' || (k === 'v' && pieno) || this.chiusa(k)); }
  vede(x, y) { const k = this.P.a(x, y); return !(k === '#' || k === 'o' || k === ' ' || k === 'v' || this.chiusa(k)); }
  sgombro(x0, y0, x1, y1) { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(l / .08); for (let i = 1; i < n; i++) if (!this.vede(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; }
  libero(x, y, pieno) { const r = RAGGIO; for (const [a, b] of [[-r, -r], [r, -r], [-r, r], [r, r]]) if (!this.passa(x + a, y + b, pieno)) return false; return true; }
  raggioLaser(l) { if (l.piastra) return !this.aperte[l.piastra]; if (!l.acceso) return true; const T = l.acceso + l.spento, s = ((this.t * PASSO + (l.fase || 0)) % T + T) % T; return s < l.acceso; }
  // dove cade un lancio: su un compagno quasi in linea, altrimenti il punto libero più lontano
  mira(L) {
    const c = this.cose[L.mani]; if (!c) return null;
    if (c.peso) { for (let d = .75; d > .1; d -= .1) { const x = L.x + Math.cos(L.d) * d, y = L.y + Math.sin(L.d) * d; if (this.libero(x, y, true)) return { x, y, amico: -1 }; } return { x: L.x, y: L.y, amico: -1 }; }
    let am = null, mg = .45;
    for (const o of this.ladri) if (o !== L && o.stato === 'via' && o.mani < 0) { const dx = o.x - L.x, dy = o.y - L.y, l = Math.hypot(dx, dy), a = Math.abs(giro(Math.atan2(dy, dx) - L.d)); if (l > .9 && l < LANCIO + 1.2 && a < mg && this.sgombro(L.x, L.y, o.x, o.y)) { mg = a; am = { x: o.x, y: o.y, amico: o.i }; } }
    if (am) return am;
    let b = { x: L.x, y: L.y, amico: -1 };
    for (let d = .1; d <= LANCIO; d += .1) { const x = L.x + Math.cos(L.d) * d, y = L.y + Math.sin(L.d) * d; if (!this.vede(x, y)) break; if (this.libero(x, y, true)) b = { x, y, amico: -1 }; }
    return b;
  }
  lancia(L, m) { const c = this.cose[L.mani]; if (!c) return; L.mani = -1; Object.assign(c, { stato: 'aria', chi: -1, da: L.i, x0: L.x, y0: L.y, x1: m.x, y1: m.y, v: 0, durata: c.peso ? 8 : VOLO }); this.ev(c.peso ? 'posa' : 'lancio', L.x, L.y, L.i); }
  fischia(L) { this.ev('fischio', L.x, L.y, L.i); for (const g of this.guardie) if (g.stato !== 'arresto' && Math.hypot(g.x - L.x, g.y - L.y) <= FISCHIO) this.chiama(g, L.x, L.y); }
  chiama(g, x, y) { g.stato = 'sente'; g.meta = { x, y }; g.aspetta = .3; g.via = null; this.ev('sente', g.x, g.y, g.i); }
  ev(tipo, x, y, i) { this.eventi.push({ tipo, x, y, i, t: this.t }); }
  // strada sulle caselle, con le porte com'erano nel momento della domanda
  strada(x0, y0, x1, y1, porte = false, pieno = true) {
    const { P } = this, w = P.w, S = (Math.floor(y0)) * w + Math.floor(x0), E = (Math.floor(y1)) * w + Math.floor(x1), da = new Int32Array(w * P.h).fill(-1), q = [S]; da[S] = S; let best = S, bd = 1e9;
    const ok = i => { const k = P.c[i]; return !('#o= '.includes(k) || (k === 'v' && pieno) || (!porte && this.chiusa(k))); };
    for (let a = 0; a < q.length; a++) { const i = q[a], x = i % w, y = i / w | 0, d = Math.hypot(x + .5 - x1, y + .5 - y1); if (d < bd - 1e-9) { bd = d; best = i; } if (i === E) { best = i; break; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= P.h) continue; const j = Y * w + X; if (da[j] >= 0 || !ok(j) || (dx && dy && (!ok(y * w + X) || !ok(Y * w + x)))) continue; da[j] = i; q.push(j); } }
    const v = []; for (let i = best; i !== S; i = da[i]) v.push([i % w + .5, (i / w | 0) + .5]); return { via: v.reverse(), arriva: best === E };
  }
  aggiornaPorte() {
    const { P } = this, sopra = p => this.ladri.some(l => Math.abs(l.x - p.x) < .5 && Math.abs(l.y - p.y) < .5), ora = {};
    P.piastre.forEach((p, i) => { const s = sopra(p); if (s !== this.premute[i]) { this.premute[i] = s; this.ev(s ? 'premuta' : 'mollata', p.x, p.y, i); } ora[p.k] = (ora[p.k] ?? true) && s; });
    for (const l of P.leve) if (!this.leve[l.k] && sopra(l)) { this.leve[l.k] = true; this.ev('leva', l.x, l.y, 0); }
    for (const d of P.porte) { let a = !!(ora[d.k] || this.leve[d.k]); if (!a && this.aperte[d.k]) a = P.porte.some(e => e.k === d.k && [...this.ladri, ...this.guardie].some(o => Math.abs(o.x - e.x) < .5 + RAGGIO && Math.abs(o.y - e.y) < .5 + RAGGIO)); if (a !== this.aperte[d.k]) { this.aperte[d.k] = a; this.ev(a ? 'apre' : 'chiude', d.x, d.y, d.k); } }
    for (const k in ora) if (!P.porte.some(d => d.k === k) && ora[k] !== this.aperte[k]) { this.aperte[k] = ora[k]; this.ev(ora[k] ? 'spegne' : 'accende', 0, 0, k); }
  }
  aggiornaCamere() { for (const c of this.camere) c.d = c.dir + (c.ampiezza || 0) * Math.sin(this.t * PASSO * TAU / (c.periodo || 4) + (c.fase || 0)); }
  prendi(L, come) { if (L.stato !== 'via') return; L.stato = 'preso'; L.come = come; L.quando = this.t; if (L.mani >= 0) { const c = this.cose[L.mani]; c.stato = 'terra'; c.x = L.x; c.y = L.y; c.bloccata = true; L.mani = -1; } this.ev('preso', L.x, L.y, L.i); }
  // com: { x, y } direzione del ladro attivo (lunghezza fino a 1), az: vero nel passo in cui si preme il tasto
  passo(com = null, az = false) {
    if (this.finito) return; const { io } = this;
    for (const L of this.ladri) if (L !== io) this.ripeti(L);
    if (io && io.stato === 'via') {
      let x = com?.x || 0, y = com?.y || 0; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      const pieno = io.mani >= 0, v = pieno && this.cose[io.mani].peso ? PASSI_PESO : PASSI_LADRO; this.muovi(io, x * v * PASSO, y * v * PASSO, pieno); if (l > .12) io.d = Math.atan2(y, x);
      const i = io.rec.x.length; io.rec.x.push(io.x); io.rec.y.push(io.y); io.rec.d.push(io.d);
      if (az) { if (pieno) { const m = this.mira(io); io.rec.az.push({ t: i, tipo: 'lancio', x: m.x, y: m.y }); this.lancia(io, m); } else { io.rec.az.push({ t: i, tipo: 'fischio' }); this.fischia(io); } }
    }
    this.aggiornaPorte(); this.aggiornaCamere(); this.muoviCose(); for (const g of this.guardie) this.guardia(g); this.sguardi();
    this.t++;
    if (this.cose.every(c => c.stato === 'furgone')) { this.vinto = true; this.quando = this.t; this.finito = true; this.ev('vinto', 0, 0, 0); } else if (this.t >= this.fine) { this.finito = true; this.ev('tempo', 0, 0, 0); }
  }
  muovi(L, dx, dy, pieno) {
    const x = L.x, y = L.y, r = RAGGIO; let mx = 0, my = 0; if (this.libero(L.x + dx, L.y, pieno)) L.x += dx; else mx = 1; if (this.libero(L.x, L.y + dy, pieno)) L.y += dy; else my = 1;
    // scivola attorno agli spigoli, così le porte si imboccano senza precisione
    const v = Math.hypot(dx, dy); if (mx && !dy || (mx && Math.abs(dy) < Math.abs(dx) * .35)) this.spigolo(L, dx, 0, v, pieno); if (my && !dx || (my && Math.abs(dx) < Math.abs(dy) * .35)) this.spigolo(L, 0, dy, v, pieno);
    L.vx = (L.x - x) / PASSO; L.vy = (L.y - y) / PASSO;
  }
  spigolo(L, dx, dy, v, pieno) { const px = L.x + Math.sign(dx) * .6, py = L.y + Math.sign(dy) * .6; if (!this.passa(px, py, pieno)) return; const c = dx ? Math.floor(L.y) + .5 - L.y : Math.floor(L.x) + .5 - L.x, s = Math.sign(c) * Math.min(Math.abs(c), v * .8); if (dx) { if (this.libero(L.x, L.y + s, pieno)) L.y += s; } else if (this.libero(L.x + s, L.y, pieno)) L.x += s; }
  ripeti(L) {
    const r = L.rec, i = this.t; if (L.stato !== 'via') return; const px = L.x, py = L.y;
    if (!L.fermo && i < r.x.length) { const x = r.x[i], y = r.y[i]; if (this.passa(x, y, L.mani >= 0)) { L.x = x; L.y = y; L.d = r.d[i]; } else { L.fermo = true; this.ev('sbarrato', L.x, L.y, L.i); } }
    L.vx = (L.x - px) / PASSO; L.vy = (L.y - py) / PASSO;
    while (L.n < r.az.length && r.az[L.n].t <= i) { const a = r.az[L.n++]; if (L.fermo) continue; if (a.tipo === 'lancio') { if (L.mani >= 0) this.lancia(L, a); } else this.fischia(L); }
  }
  inFurgone(x, y) { return this.P.a(x, y) === 'F'; }
  muoviCose() {
    for (const c of this.cose) {
      if (c.stato === 'mano') { const L = this.ladri[c.chi]; c.x = L.x; c.y = L.y; if (this.inFurgone(L.x, L.y)) { L.mani = -1; this.carica(c, L.i); } }
      else if (c.stato === 'aria') { c.v++; const k = c.v / c.durata; c.x = c.x0 + (c.x1 - c.x0) * k; c.y = c.y0 + (c.y1 - c.y0) * k; c.z = c.peso ? 0 : Math.sin(k * Math.PI) * 1.5; if (c.v >= c.durata) { c.z = 0; c.stato = 'terra'; c.riposo = 6; if (this.inFurgone(c.x, c.y)) this.carica(c, c.da); else { const L = this.vicino(c, .8); if (L) this.raccogli(L, c, true); else this.ev('cade', c.x, c.y, c.i); } } }
      else if (c.stato === 'terra' && !c.bloccata) { if (c.riposo > 0) { c.riposo--; continue; } const L = this.vicino(c, .55); if (L) this.raccogli(L, c, false); }
    }
  }
  vicino(c, r) { for (const L of this.ladri) if (L.stato === 'via' && L.mani < 0 && !(c.da === L.i && c.peso && Math.hypot(L.x - c.x, L.y - c.y) > .35) && Math.hypot(L.x - c.x, L.y - c.y) < r && this.sgombro(L.x, L.y, c.x, c.y) && this.passa(L.x, L.y, true)) return L; return null; }
  raccogli(L, c, volo) { c.stato = 'mano'; c.chi = L.i; c.da = -1; L.mani = c.i; this.ev(volo ? 'presa' : 'raccolta', L.x, L.y, L.i); }
  carica(c, chi) { c.stato = 'furgone'; c.chi = chi; c.quando = this.t; this.ev('carica', c.x, c.y, c.i); }
  verso(g, v) { const p = g.via[0]; if (!p) return true; const dx = p[0] - g.x, dy = p[1] - g.y, l = Math.hypot(dx, dy), s = v * PASSO; const nx = l <= s ? p[0] : g.x + dx / l * s, ny = l <= s ? p[1] : g.y + dy / l * s; if (l > .01) { const k = giro(Math.atan2(dy, dx) - g.d); g.d = giro(g.d + Math.sign(k) * Math.min(Math.abs(k), 5.5 * PASSO)); if (Math.abs(k) > 1.1) return false; } if (this.chiusa(this.P.a(nx, ny))) { g.via = null; return true; } g.x = nx; g.y = ny; if (l <= s) g.via.shift(); return !g.via.length; }
  guardia(g) {
    if (g.stato === 'arresto') return;
    if (g.stato === 'sente') { const a = giro(Math.atan2(g.meta.y - g.y, g.meta.x - g.x) - g.d); g.d = giro(g.d + Math.sign(a) * Math.min(Math.abs(a), 7 * PASSO)); g.aspetta -= PASSO; if (g.aspetta <= 0) { g.stato = 'indaga'; g.via = this.strada(g.x, g.y, g.meta.x, g.meta.y).via; } }
    else if (g.stato === 'indaga') { if (!g.via || this.verso(g, 2.7)) { g.stato = 'cerca'; g.cerca = 0; g.d0 = g.d; } }
    else if (g.stato === 'cerca') { g.cerca += PASSO; g.d = giro(g.d0 + Math.sin(g.cerca * 2.6) * .9); if (g.cerca > 2.4) { g.stato = 'torna'; const m = g.giro[g.n]; g.via = this.strada(g.x, g.y, m[0] + .5, m[1] + .5).via; } }
    else if (g.stato === 'torna') { if (!g.via || this.verso(g, g.lenta)) { g.stato = 'ronda'; g.aspetta = g.sosta; g.via = null; } }
    else if (g.giro.length === 1) { const m = g.giro[0], a = giro(g.dir - g.d); if (Math.hypot(g.x - m[0] - .5, g.y - m[1] - .5) > .1) { g.stato = 'torna'; g.via = this.strada(g.x, g.y, m[0] + .5, m[1] + .5).via; } else g.d = giro(g.d + Math.sign(a) * Math.min(Math.abs(a), 4 * PASSO)); }
    else if (g.aspetta > 0) g.aspetta -= PASSO;
    else { if (!g.via) { g.n = (g.n + 1) % g.giro.length; const m = g.giro[g.n]; g.via = this.strada(g.x, g.y, m[0] + .5, m[1] + .5).via; } if (this.verso(g, g.lenta)) { g.via = null; g.aspetta = g.sosta; } }
  }
  scorge(o, L, lungo, mezzo) { const dx = L.x - o.x, dy = L.y - o.y, d = Math.hypot(dx, dy); if (d > lungo) return 0; if (this.P.a(L.x, L.y) === 'v' || this.P.a(L.x, L.y) === 'F') return 0; if (Math.abs(giro(Math.atan2(dy, dx) - o.d)) > mezzo) return 0; return this.sgombro(o.x, o.y, L.x, L.y) ? 1 / (.16 + .42 * d / lungo) : 0; }
  sguardi() {
    for (const o of this.guardie) o.allarme = 0; for (const o of this.camere) o.allarme = 0;
    for (const L of this.ladri) {
      if (L.stato !== 'via') continue; let r = 0, chi = null;
      for (const g of this.guardie) if (g.stato !== 'arresto') { let v = this.scorge(g, L, VISTA, MEZZO); if (!v && Math.hypot(g.x - L.x, g.y - L.y) < .7 && this.sgombro(g.x, g.y, L.x, L.y)) v = 5; if (v) g.allarme = 1; if (v > r) { r = v; chi = g; } }
      for (const c of this.camere) { const v = this.scorge(c, L, c.lungo || VISTA_CAM, MEZZO_CAM); if (v) c.allarme = 1; if (v > r) { r = v; chi = null; } }
      const prima = L.visto; L.visto = r ? Math.min(1, L.visto + r * PASSO) : Math.max(0, L.visto - 1.5 * PASSO); if (r && !prima) this.ev('visto', L.x, L.y, L.i);
      if (L.visto >= 1) { this.prendi(L, chi ? 'guardia' : 'camera'); if (chi) { chi.stato = 'arresto'; chi.d = Math.atan2(L.y - chi.y, L.x - chi.x); } continue; }
      for (const l of this.P.laser) if (this.raggioLaser(l)) { const ax = l.x0 + .5, ay = l.y0 + .5, bx = l.x1 + .5, by = l.y1 + .5, k = Math.max(0, Math.min(1, ((L.x - ax) * (bx - ax) + (L.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); if (Math.hypot(L.x - ax - (bx - ax) * k, L.y - ay - (by - ay) * k) < RAGGIO + .02) { this.prendi(L, 'laser'); break; } }
    }
  }
  presi() { return this.ladri.filter(l => l.stato === 'preso').length; }
}

// Ladro automatico: ['v',x,y] vai alla casella, ['t',s] aspetta il secondo s del nastro, ['f'] fischia, ['l',x,y] lancia verso la casella
export class Copione {
  constructor(p) { this.p = p.map(a => [...a]); this.i = 0; this.via = null; }
  passo(C) {
    const L = C.io, a = this.p[this.i]; if (!a || L.stato !== 'via') return [null, false];
    if (a[0] === 't') { if (C.t * PASSO >= a[1]) { this.i++; return this.passo(C); } return [null, false]; }
    if (a[0] === 'f') { this.i++; return [null, true]; }
    if (a[0] === 'l') { const dx = a[1] + .5 - L.x, dy = a[2] + .5 - L.y, l = Math.hypot(dx, dy); if (!this.g) { this.g = 1; return [{ x: dx / l * .13, y: dy / l * .13 }, false]; } this.g = 0; this.i++; return [null, true]; }
    if (!this.via) this.via = C.strada(L.x, L.y, a[1] + .5, a[2] + .5, true, L.mani >= 0).via;
    if (!this.via.length) { this.via = null; this.i++; return this.passo(C); }
    const p = this.via[0], dx = p[0] - L.x, dy = p[1] - L.y, l = Math.hypot(dx, dy), v = (L.mani >= 0 && C.cose[L.mani].peso ? PASSI_PESO : PASSI_LADRO) * PASSO; if (l < v * 1.01) { this.via.shift(); return [{ x: dx / v, y: dy / v }, false]; } return [{ x: dx / l, y: dy / l }, false];
  }
  finito() { return this.i >= this.p.length; }
}
// Esegue una soluzione intera. Restituisce il colpo finale e le riprese.
export function esegui(P, sol) {
  const banda = []; let C; for (const s of sol) { C = new Colpo(P, banda, true); const B = new Copione(s); while (!C.finito && !(B.finito() && s !== sol[sol.length - 1]) && !(C.io.stato !== 'via' && s !== sol[sol.length - 1])) C.passo(...B.passo(C)); banda.push(C.io.rec); if (C.vinto) break; } return { C, banda };
}
