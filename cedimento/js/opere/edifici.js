// Edifici. Misure pubbliche delle opere reali; la struttura interna è semplificata. y = 0 è il piano stradale.
import { qy, qz, qx, qmul, qLungo, norm, sub, add, mul, mix } from '../costruzione.js';

const passi = (a, b, n) => Array.from({ length: n + 1 }, (_, k) => a + (b - a) * k / n), TAU = Math.PI * 2;
const grezzo = { t: 0, c: '#8d8a84' }, asfalto = { t: 0, c: '#5b5b5d' };

export const pisa = {
  id: 'pisa', nome: 'Torre di Pisa', luogo: 'Pisa, Italia', anno: '1173–1372', tipo: 'edificio', altezza: 56, difficolta: 1, passo: 1 / 960,
  materiale: 'Marmo e muratura, 14.500 t', nota: 'Pende di circa 4 gradi: ha già scelto da che parte cadere.', ambiente: 'prato', smorza: .08,
  costruisci(C) {
    const marmo = C.tinta({ t: 1, c: '#e9e5da', p: [1.1, .55], r: .7 }), dentro = C.tinta({ t: 1, c: '#9c9484', p: [.9, .4], r: .9 }), scuro = C.tinta({ t: 1, c: '#cfc8ba', p: [1.4, .5], r: .8 });
    const n = 12, quote = [0, 4, 7.6, 11.2, 14.2, 17.2, 20.2, 23.2, 26.2, 29.2, 32.2, 35.2, 38.2, 41.2, 44.2, 47.2, 51.6, 56], pr = [];
    for (let k = 0; k < quote.length - 1; k++) {
      const y0 = quote[k], y1 = quote[k + 1], camp = k >= 15, base = k < 3, re = camp ? 6.1 : base ? 7.7 : 6.6, ri = camp ? 4.2 : 3.7, H = y1 - y0;
      for (let a = 0; a < n; a++) {
        const t0 = (a - .5) / n * TAU, t1 = (a + .5) / n * TAU, tm = a / n * TAU, rm = (re + ri) / 2, e = t => [Math.cos(t), Math.sin(t)], P = (r, t) => e(t).map(v => v * r);
        const b = C.blocco({ c: [Math.cos(tm) * rm, (y0 + y1) / 2, Math.sin(tm) * rm], h: [(re - ri) / 2, H / 2, rm * Math.sin(Math.PI / n)], q: qy(-tm), mat: 'muratura', rho: camp ? 1500 : 2050 });
        C.prisma(b, [P(ri, t0), P(re, t0), P(re, t1), P(ri, t1)], [P(ri, t0), P(re, t0), P(re, t1), P(ri, t1)], y0, y1, { pieno: true, facciata: base || camp ? marmo : scuro, interno: dentro });
        // logge: arcatelle e colonnine davanti al muro
        const loggia = !base && !camp && (k - 3) % 2 === 0, R = 7.75, seg = 3;
        if (base && k === 0 || k === 2) for (let s = 0; s < 2; s++) { const t = t0 + (t1 - t0) * (s + .5) / 2, p = e(t); if (k === 0) C.tubo(b, C.loc(b, [p[0] * 7.8, 0, p[1] * 7.8]), C.loc(b, [p[0] * 7.8, 4, p[1] * 7.8]), .28, .26, marmo, 8); }
        if (loggia) {
          const y2 = quote[k + 2];
          for (let s = 0; s < seg; s++) {
            const u0 = t0 + (t1 - t0) * s / seg, u1 = t0 + (t1 - t0) * (s + 1) / seg, A = P(R, u1), B = P(R, u0), w = Math.hypot(B[0] - A[0], B[1] - A[1]), U = [(B[0] - A[0]) / w, 0, (B[1] - A[1]) / w], m = e((u0 + u1) / 2);
            C.arco(b, [A[0], y0 + 3.6, A[1]], U, [m[0], 0, m[1]], w, y2 - y0 - 3.6, .5, { luce: w * .8, imposta: .25, m: marmo, seg: 6 });
            const c = P(R - .25, u0); C.tubo(b, C.loc(b, [c[0], y0 + .3, c[1]]), C.loc(b, [c[0], y0 + 3.7, c[1]]), .17, .15, marmo, 8, false); C.scatola(b, C.loc(b, [c[0], y0 + 3.6, c[1]]), [.26, .16, .26], marmo);
          }
          for (const [y, rr, s] of [[y0 + .15, 8, .15], [y2 - .1, 8, .2]]) C.prisma(b, [P(6.3, t0), P(rr, t0), P(rr, t1), P(6.3, t1)], [P(6.3, t0), P(rr, t0), P(rr, t1), P(6.3, t1)], y - s, y + s, { pieno: true, facciata: marmo, interno: marmo });
        }
        if (camp && a % 2 === 0 && k === 15) { const p = e(tm); C.scatola(b, C.loc(b, [p[0] * 6.12, y0 + 2.6, p[1] * 6.12]), [.06, 1.5, .9], dentro); }
      }
    }
    C.salda({ tol: .35 });
    C.inclina(qz(-.0693), [0, 0, 0]);
    for (let a = 0; a < n; a++) { const t = a / n * TAU, f = C.blocco({ c: [Math.cos(t) * 5.7, -1.02, Math.sin(t) * 5.7], h: [2, 1, 1.5], q: qy(-t), mat: 'pietra', fisso: true }); C.scatola(f, [.3, .1, 0], [2.4, .98, 1.75], scuro); C.lega(f, a, { p: [Math.cos(t) * 5.7, 0, Math.sin(t) * 5.7], n: [0, 1, 0], t: [Math.cos(t), 0, Math.sin(t)], b1: 4, b2: 2.95, mat: 'muratura' }); }
    C.vicino(-62, -34, 38, 24, 26, C.tinta({ t: 1, c: '#cfc6b4', p: [1.2, .6] }), dentro);
  }
};

export const colosseo = {
  id: 'colosseo', nome: 'Colosseo', luogo: 'Roma, Italia', anno: '80 d.C.', tipo: 'stadio', altezza: 48, difficolta: 2, passo: 1 / 480, ambiente: 'citta-antica',
  materiale: 'Travertino e tufo', nota: 'Lo stadio più antico della lista: 80 arcate, l’anello esterno resta solo a metà.', obiettivo: .45,
  costruisci(C) {
    const trav = C.tinta({ t: 1, c: '#cbb594', p: [2.2, 1.1], r: .85 }), tufo = C.tinta({ t: 1, c: '#a5875f', p: [1.4, .7], r: .95 }), matt = C.tinta({ t: 1, c: '#a8745a', p: [.8, .3], r: .95 });
    const N = 80, P = (a, b, k) => { const t = k / N * TAU; return [Math.cos(t) * a, Math.sin(t) * b]; };
    const anello = (a, b, sp, ys, esiste, m, attico) => { for (let l = 0; l < ys.length - 1; l++) for (let k = 0; k < N; k++) {
      if (!esiste(k, l)) continue; const p = P(a, b, k), q = P(a, b, k + 1), w = Math.hypot(q[0] - p[0], q[1] - p[1]), U = [(p[0] - q[0]) / w, 0, (p[1] - q[1]) / w], n = [-U[2], 0, U[0]], cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2, fuori = n[0] * cx + n[2] * cz > 0 ? n : mul(n, -1), H = ys[l + 1] - ys[l];
      const id = C.blocco({ c: [cx - fuori[0] * sp / 2, ys[l] + H / 2, cz - fuori[2] * sp / 2], h: [w / 2, H / 2, sp / 2], q: qLungo([0, 0, 0], U), mat: 'pietra', rho: l === attico ? 2100 : 1500, fi: l === attico ? .8 : .45 });
      if (l === attico) { C.scatola(id, [0, 0, 0], [w / 2, H / 2, sp / 2], m); C.scatola(id, [0, .5, sp / 2], [.7, .9, .06], tufo); C.scatola(id, [0, H / 2 - .5, sp / 2 + .3], [w / 2, .4, .4], m); C.scatola(id, [-w / 2 + .5, 0, sp / 2 + .1], [.5, H / 2, .15], m); }
      else { C.arco(id, [q[0], ys[l], q[1]], U, fuori, w, H, sp, { luce: 4.2, imposta: H * .52, m, ghiera: .5, seg: 9 }); C.tubo(id, [-w / 2 + .1, -H / 2, sp / 2 + .1], [-w / 2 + .1, H / 2 - 1.3, sp / 2 + .1], .48, .42, m, 8, false); C.scatola(id, [0, H / 2 - .75, sp / 2 + .25], [w / 2, .28, .35], m); C.scatola(id, [0, H / 2 - .15, sp / 2 + .1], [w / 2, .15, .2], m); }
    } };
    const alto = k => k >= 40 && k < 73;
    anello(94.5, 78, 2.6, [0, 12.2, 24.6, 36.4, 48.5], k => alto(k), trav, 3);
    anello(86, 69.5, 2.3, [0, 11.6, 23.6, 33], (k, l) => l < 2 || alto(k), tufo, -1);
    anello(73, 56.5, 2, [0, 10.5, 19], () => true, matt, -1);
    // setti radiali e volte inclinate della cavea
    for (let k = 0; k < N; k++) for (const [r0, r1, h0, h1] of [[84, 74, 11, 9.2], [71, 60, 9.4, 5.6], [60, 48.5, 5.6, 3]]) {
      const t = (k + .5) / N * TAU, d = r => [Math.cos(t) * r, Math.sin(t) * (r - 16.5)], p = d(r0), q = d(r1), L = Math.hypot(q[0] - p[0], q[1] - p[1]), wx = Math.PI * 2 * ((r0 + r1) / 2 - 8) / N, y = (h0 + h1) / 2;
      const b = C.blocco({ c: [(p[0] + q[0]) / 2, y / 2, (p[1] + q[1]) / 2], h: [L / 2, y / 2, wx * .42], q: qLungo([p[0], 0, p[1]], [q[0], 0, q[1]]), mat: 'muratura', rho: 1300, fi: .4 });
      if (C.g) { const s = wx * .42; C.scatola(b, [0, -.6, 0], [L / 2, y / 2 - .6, s * .45], matt); for (let g = 0; g < 5; g++) { const x = -L / 2 + (g + .5) / 5 * L, yy = (h0 + (h1 - h0) * (g + .5) / 5) - y / 2; C.scatola(b, [x, yy - .8, 0], [L / 10, .8, s], tufo); } }
      const f = C.blocco({ c: [(p[0] + q[0]) / 2, -1, (p[1] + q[1]) / 2], h: [L / 2, 1, wx * .42], q: C.blocchi[b].q, mat: 'pietra', fisso: true });
    }
    for (const [a, b, s, e] of [[94.5, 78, 2.6, alto], [86, 69.5, 2.3, () => 1], [73, 56.5, 2, () => 1]]) for (let k = 0; k < N; k++) if (e(k)) { const p = P(a - s / 2, b - s / 2, k + .5); C.blocco({ c: [p[0], -1, p[1]], h: [3.2, 1, s / 2], q: qLungo([0, 0, 0], [-Math.sin((k + .5) / N * TAU) * a, 0, Math.cos((k + .5) / N * TAU) * b]), mat: 'pietra', fisso: true }); }
    C.salda({ tol: .7 });
    C.vicino(-60, 150, 40, 16, 22, C.tinta({ t: 2, c: '#c89a6a', c2: '#2a3036', p: [3.4, 4, .34, .5] }), tufo); C.vicino(40, 152, 46, 20, 24, C.tinta({ t: 2, c: '#b9805a', c2: '#2a3036', p: [3.2, 4, .34, .5] }), tufo);
  }
};

export const flatiron = {
  id: 'flatiron', nome: 'Flatiron Building', luogo: 'New York, USA', anno: '1902', tipo: 'palazzo', altezza: 87, difficolta: 2, ambiente: 'citta',
  materiale: 'Telaio in acciaio, terracotta', nota: 'Un cuneo largo due metri in punta. Colpirlo lì è facile, farlo cadere tutto no.',
  costruisci(C) {
    const pietra = C.tinta({ t: 2, c: '#b5a68c', c2: '#1c2328', p: [2.05, 3.95, .52, .6], r: .8, rilievo: 1 }), base = C.tinta({ t: 2, c: '#a39478', c2: '#161b20', p: [4.1, 3.95, .62, .74], r: .8 }), int = C.tinta(grezzo), corn = C.tinta({ t: 1, c: '#a89878', p: [2, 1], r: .8 });
    const L = 58, W = 26.5, nz = 9, ys = passi(0, 87, 22), m = z => 1.4 + (W / 2 - 1.4) * (z + L / 2) / L; // mezza larghezza alla profondità z
    const xs = [-1, -.34, .34, 1], zs = passi(-L / 2, L / 2, nz), col = c => c < 2 ? 1 : 3;
    C.torre({ xs, zs, ys, mat: 'acciaio', rho: 330, piani: () => 1, dentro: (a, c) => col(c) === 3 || a === 1, interno: int, tettoM: C.tinta(asfalto), facciata: k => k < 3 ? base : pietra,
      piega: (x, z) => { const c = zs.findIndex(v => Math.abs(v - z) < .01); return [Math.sign(x) * (Math.abs(x) > .9 || c < 2 ? 1 : c === 2 ? 1 : .34) * m(z), z]; },
      extra: (b, o) => { if (o.k !== 21 && o.k !== 3 && o.k !== 17) return; const s = o.k === 21 ? 1.5 : .5; for (let e = 0; e < 4; e++) if (o.fuori >> e & 1) { const p = o.T[e], q = o.T[(e + 1) % 4], n = norm([-(q[1] - p[1]), 0, q[0] - p[0]]), cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2, sg = n[0] * cx + n[2] * (cz - 6) > 0 ? 1 : -1; C.trave(b, C.loc(b, [p[0] + n[0] * sg * s / 2, o.y1 - .5, p[1] + n[2] * sg * s / 2]), C.loc(b, [q[0] + n[0] * sg * s / 2, o.y1 - .5, q[1] + n[2] * sg * s / 2]), s, 1, corn); } } });
    C.salda({ tol: .6 });
    const f = C.tinta({ t: 2, c: '#8d6e58', c2: '#20262c', p: [2.6, 3.8, .45, .55] }), f2 = C.tinta({ t: 2, c: '#a7a196', c2: '#20262c', p: [3, 3.8, .5, .55] });
    C.vicino(-48, 6, 30, 58, 60, f, int); C.vicino(50, 0, 30, 70, 56, f2, int);
  }
};

export const sansiro = {
  id: 'sansiro', nome: 'Stadio San Siro', luogo: 'Milano, Italia', anno: '1926, terzo anello 1990', tipo: 'stadio', altezza: 68, difficolta: 3, ambiente: 'parco',
  materiale: 'Cemento armato, travi reticolari in acciaio', nota: 'Undici torri reggono il terzo anello, quattro anche la copertura. Trova quelle che contano.', obiettivo: .5,
  costruisci(C) {
    const cem = C.tinta({ t: 0, c: '#b4afa5', r: .9 }), riga = C.tinta({ t: 1, c: '#c0bbb0', p: [60, 1.35], r: .85, forte: 1 }), rosso = C.tinta({ t: 5, c: '#a8241d', r: .5 }), sedR = C.tinta({ t: 6, c: '#a63a32', p: [.5, .8] }), sedB = C.tinta({ t: 6, c: '#33589c', p: [.5, .8] }), sedV = C.tinta({ t: 6, c: '#4a8a55', p: [.5, .8] }), sedA = C.tinta({ t: 6, c: '#c87f2c', p: [.5, .8] }), poli = C.tinta({ t: 0, c: '#c9d2d4', r: .4 }), erba = C.tinta({ t: 7, c: '#3f7a2f' });
    // rettangolo smussato: ascissa curvilinea → punto e normale
    const giro = (hx, hz, r, s) => { const a = 2 * (hx - r), b = 2 * (hz - r), q = Math.PI * r / 2, T = 2 * (a + b) + 4 * q; s = ((s % 1) + 1) % 1 * T; for (const [cx, cz, t0, l, dx, dz] of [[hx, 0, 0, b, 0, 1], [0, hz, 1, a, -1, 0], [-hx, 0, 2, b, 0, -1], [0, -hz, 3, a, 1, 0]]) { if (s < l) return { p: [cx + dx * (s - l / 2), cz + dz * (s - l / 2)], n: [Math.cos(t0 * Math.PI / 2), Math.sin(t0 * Math.PI / 2)] }; s -= l; if (s < q) { const t = t0 * Math.PI / 2 + s / r, o = [[hx - r, hz - r], [r - hx, hz - r], [r - hx, r - hz], [hx - r, r - hz]][t0]; return { p: [o[0] + Math.cos(t) * r, o[1] + Math.sin(t) * r], n: [Math.cos(t), Math.sin(t)] }; } s -= q; } };
    const N = 52; // campata di gradinata
    const spicchio = (hx, hz, r, d0, d1, y0, y1, yb, k, m, { gr = 0, rho = 700, mat = 'cemento' } = {}) => {
      const s0 = k / N, s1 = (k + 1) / N, A = giro(hx, hz, r, s0), B = giro(hx, hz, r, s1), f = (P, d) => [P.p[0] + P.n[0] * d, P.p[1] + P.n[1] * d], a0 = f(A, d0), b0 = f(B, d0), a1 = f(A, d1), b1 = f(B, d1), c = [0, 1].map(i => (a0[i] + b0[i] + a1[i] + b1[i]) / 4), M = giro(hx, hz, r, (k + .5) / N), w = (Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) + Math.hypot(a1[0] - b1[0], a1[1] - b1[1])) / 4;
      const b = C.blocco({ c: [c[0], (yb + y1) / 2, c[1]], h: [(d1 - d0) / 2, (y1 - yb) / 2, w], q: qy(-Math.atan2(M.n[1], M.n[0])), mat, rho, fi: .12, gruppo: gr });
      if (C.g) { const g = 6, L = (p, y) => C.loc(b, [p[0], y, p[1]]), at = (t, e) => mix(e ? b0 : a0, e ? b1 : a1, t);
        for (let i = 0; i < g; i++) { const t = i / g, t1 = (i + 1) / g, y = y0 + (y1 - y0) * t, z = y0 + (y1 - y0) * t1, u = k * 2 * w; C.faccia(b, L(at(t, 1), z), L(at(t, 0), z), L(at(t1, 0), z), L(at(t1, 1), z), m, [u + 2 * w, t * 14, u, t * 14, u, t1 * 14, u + 2 * w, t1 * 14]); C.faccia(b, L(at(t, 1), y), L(at(t, 0), y), L(at(t, 0), z), L(at(t, 1), z), cem); C.faccia(b, L(at(t, 0), y - 1), L(at(t, 1), y - 1), L(at(t1, 1), z - 1), L(at(t1, 0), z - 1), cem); }
        C.faccia(b, L(a1, y1 - 1), L(b1, y1 - 1), L(b1, y1 + 1.1), L(a1, y1 + 1.1), cem); C.faccia(b, L(b1, y1 - 1), L(a1, y1 - 1), L(a1, y1 + 1.1), L(b1, y1 + 1.1), cem);
        for (const t of [.15, .85]) C.trave(b, L(mix(a0, b0, t), y0 - .4), L(mix(a1, b1, t), y1 - 1.4), .8, 1.6, cem); if (yb < y1 - 6 && gr === 0) for (const t of [.2, .8]) { const e = mix(a1, b1, t), c2 = mix(a0, b0, t), o = mix(e, c2, .1); C.trave(b, L(o, yb), L(o, y1 - 1), .9, 1.2, cem, [1, 0, 0]); } }
      return b;
    };
    const pr = [], sec = [];
    for (let k = 0; k < N; k++) { const m = [sedR, sedA, sedB, sedV][Math.floor(((k + N / 8 - 3) / N) * 4) & 3]; pr.push(spicchio(60, 41, 14, 0, 20, 1.2, 10, 0, k, m)); sec.push(spicchio(60, 41, 14, 19, 39, 12, 27, 0, k, m)); }
    for (let k = 0; k < N; k++) for (const [d, y] of [[10, 0], [29, 0]]) { const M = giro(60, 41, 14, (k + .5) / N); C.blocco({ c: [M.p[0] + M.n[0] * d, -1, M.p[1] + M.n[1] * d], h: [10, 1, 3], q: qy(-Math.atan2(M.n[1], M.n[0])), mat: 'cemento', fisso: true }); }
    C.salda({ tol: .5 });
    // torri: 4 d'angolo alte fino alla copertura, 7 per il terzo anello
    const torri = [], R = 6, hx = 117, hz = 90, dove = [[hx, hz, 1], [-hx, hz, 1], [-hx, -hz, 1], [hx, -hz, 1], [-60, hz, 0], [0, hz, 0], [60, hz, 0], [hx, -31, 0], [hx, 31, 0], [-hx, -31, 0], [-hx, 31, 0]], nl = 15;
    for (const [x, z, ang] of dove) {
      const H = ang ? 66 : 48, n = ang ? 16 : 12, col = [], q = qy(-Math.atan2(z, x));
      for (let k = 0; k < n; k++) { const y0 = H * k / n, y1 = H * (k + 1) / n, b = C.blocco({ c: [x, (y0 + y1) / 2, z], h: [R * .86, (y1 - y0) / 2, R * .86], mat: 'cemento', rho: 520, vuoto: true, gruppo: 1, schiaccia: [.8, .35, .8] }); col.push(b); const h = (y1 - y0) / 2; C.tubo(b, [0, -h, 0], [0, h, 0], R, R, riga, 28, false); C.tubo(b, [0, h, 0], [0, -h, 0], R - .5, R - .5, cem, 16, false); C.tubo(b, [0, -h + .02, 0], [0, -h + .4, 0], R, R, cem, 20); C.tubo(b, [0, -h, 0], [0, h, 0], 1.6, 1.6, cem, 10, false); if (k === n - 1) C.tubo(b, [0, h - .4, 0], [0, h, 0], R, R, cem, 28);
        if (C.g) for (let s = 0; s < 28; s++) { const t = s / 28 * TAU, t1 = (s + 1) / 28 * TAU, e = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], ya = -h + 2 * h * s / 28, yb = -h + 2 * h * (s + 1) / 28; C.trave(b, e(t, R + .55, ya), e(t1, R + .55, yb), 1.1, .9, cem); } }
      const f = C.blocco({ c: [x, -1, z], h: [R * .86, 1, R * .86], mat: 'cemento', fisso: true, gruppo: 1 }); torri.push({ x, z, ang, col, H }); C.scatola(f, [0, .1, 0], [R + .5, .95, R + .5], cem);
    }
    const g1 = C.blocchi.length; C.salda({ tol: .3, salta: (i, j, P, Q) => P.gruppo !== 1 });
    // terzo anello su tre lati, portato da travi tra le torri
    const terzo = [];
    const tratta = (A, B, n, m, est) => { let prima = null; for (let i = 0; i < n; i++) { const p = mix([A.x, A.z], [B.x, B.z], (i + .5) / n), d = norm([B.x - A.x, 0, B.z - A.z]), w = Math.hypot(B.x - A.x, B.z - A.z) / n / 2, I = est, c = [p[0] - I[0] * 7, 40, p[1] - I[1] * 7], b = C.blocco({ c, h: [w, 7, 11], q: qLungo([0, 0, 0], d), mat: 'cemento', rho: 330, fi: .1, gruppo: 2 });
        if (C.g) { const L = (s, y, u) => C.loc(b, [c[0] + d[0] * s * w + I[0] * u, c[1] + y, c[2] + d[2] * s * w + I[1] * u]), pos = d[0] * I[1] - d[2] * I[0] > 0, F = (a, b2, c2, d2, m, uv) => pos ? C.faccia(b, a, b2, c2, d2, m, uv) : C.faccia(b, b2, a, d2, c2, m, uv); for (let g = 0; g < 7; g++) { const u0 = -11 + g * 3.1, u1 = u0 + 3.1, y = -5 + g * 1.7, z = y + 1.7, q = i * 2 * w; F(L(1, z, u0), L(-1, z, u0), L(-1, z, u1), L(1, z, u1), m, [q, g * 2.4, q + 2 * w, g * 2.4, q + 2 * w, g * 2.4 + 2.4, q, g * 2.4 + 2.4]); F(L(1, y, u0), L(-1, y, u0), L(-1, z, u0), L(1, z, u0), cem); F(L(-1, y - 1, u0), L(1, y - 1, u0), L(1, z - 1, u1), L(-1, z - 1, u1), cem); }
          C.scatola(b, [0, 0, 0], [0, 0, 0], cem); for (const u of [10.8]) { C.trave(b, L(-1, 5, u), L(1, 5, u), .5, 5, riga); C.trave(b, L(-1, -5.4, u - 1), L(1, -5.4, u - 1), 3, 3.2, riga); C.trave(b, L(-1, -5.8, -6), L(1, -5.8, -6), 1.6, 2, cem); } }
        if (prima === null) lega(A, b, d, w); else C.lega(prima, b, { p: [c[0] - d[0] * w, 38, c[2] - d[2] * w], n: d, b1: 10, b2: 18, mat: 'cemento', fi: .08, fiMin: .05, fiMax: .9 }); prima = b; if (i === n - 1) lega(B, b, d, -w); terzo.push(b); } };
    const lega = (T, b, d, w) => { const c = C.blocchi[b].c, k = T.col.findIndex(i => Math.abs(C.blocchi[i].c[1] - 36) <= 2.2); C.lega(T.col[k], b, { p: [c[0] - d[0] * w, 36, c[2] - d[2] * w], n: mul(d, w > 0 ? 1 : -1), b1: 10, b2: 10, mat: 'cemento', fi: .1, fiMin: .06, fiMax: .5 }); };
    const T = torri; tratta(T[1], T[4], 5, sedA, [0, 1]); tratta(T[4], T[5], 5, sedA, [0, 1]); tratta(T[5], T[6], 5, sedA, [0, 1]); tratta(T[6], T[0], 5, sedA, [0, 1]);
    tratta(T[3], T[7], 5, sedV, [1, 0]); tratta(T[7], T[8], 5, sedV, [1, 0]); tratta(T[8], T[0], 5, sedV, [1, 0]); tratta(T[2], T[9], 5, sedB, [-1, 0]); tratta(T[9], T[10], 5, sedB, [-1, 0]); tratta(T[10], T[1], 5, sedB, [-1, 0]);
    // copertura: due travi rosse lunghe tra le torri d'angolo, traverse e pannelli
    const n = 12, y = 71.5, travi = [hz, -hz].map(z => { const v = []; for (let i = 0; i < n; i++) { const x0 = -hx - 14 + (2 * hx + 28) * i / n, x1 = x0 + (2 * hx + 28) / n, b = C.blocco({ c: [(x0 + x1) / 2, y, z], h: [(x1 - x0) / 2, 4.6, 2.2], mat: 'acciaio', massa: 95e3, fi: .012, gruppo: 3 }); C.traliccio(b, [-(x1 - x0) / 2, 0, 0], [(x1 - x0) / 2, 0, 0], 4.4, 9.2, rosso, { n: 3, f: .42 }); C.scatola(b, [0, 4.6, 0], [(x1 - x0) / 2, .15, 2.4], rosso); v.push(b); if (i) C.lega(v[i - 1], b, { p: [x0, y, z], n: [1, 0, 0], b1: 9, b2: 4.4, mat: 'acciaio', fi: .012, fiMin: .008, fiMax: .1 }); } return v; });
    for (let i = 0; i < 4; i++) { const t = T[i], v = travi[t.z > 0 ? 0 : 1], b = v.reduce((a, c) => Math.abs(C.blocchi[c].c[0] - t.x) < Math.abs(C.blocchi[a].c[0] - t.x) ? c : a); C.lega(t.col.at(-1), b, { p: [t.x, 66.5, t.z], n: [0, 1, 0], b1: 6, b2: 4.4, mat: 'acciaio', fi: .02, fiMin: .015, fiMax: .2 }); }
    for (let i = 0; i < n; i++) { const c0 = C.blocchi[travi[0][i]].c; let prima = travi[1][i]; const bordo = i < 3 || i >= n - 3, m = 8; for (let j = 0; j < m; j++) { const z0 = -hz + 2.2 + (2 * hz - 4.4) * j / m, z1 = z0 + (2 * hz - 4.4) / m; if (!bordo && j > 1 && j < 6) { prima = null; continue; } const w = (hx + 14) / n, b = C.blocco({ c: [c0[0], y - 1, (z0 + z1) / 2], h: [w, 2, (z1 - z0) / 2], mat: 'acciaio', massa: 26e3, gruppo: 3, fi: .006 });
        C.scatola(b, [0, 1.8, 0], [w * .98, .12, (z1 - z0) / 2], poli); for (const s of [-.6, .6]) C.traliccio(b, [s * w, -.2, -(z1 - z0) / 2], [s * w, -.2, (z1 - z0) / 2], 1.4, 3, rosso, { n: 4, f: .2 });
        if (prima !== null) C.lega(prima, b, { p: [c0[0], y - 1, z0], n: [0, 0, 1], b1: 4, b2: 14, mat: 'acciaio', fi: .006, fiMin: .004, fiMax: .1 }); prima = b; if (j === m - 1) C.lega(b, travi[0][i], { p: [c0[0], y - 1, z1], n: [0, 0, 1], b1: 4, b2: 14, mat: 'acciaio', fi: .006, fiMin: .004, fiMax: .1 }); } }
    const pr2 = C.blocco({ c: [0, -.95, 0], h: [54, 1, 35.5], mat: 'cemento', fisso: true, gruppo: 9 }); C.scatola(pr2, [0, .1, 0], [54, 1, 35.5], erba);
  }
};

export const eiffel = {
  id: 'eiffel', nome: 'Torre Eiffel', luogo: 'Parigi, Francia', anno: '1889', tipo: 'torre', altezza: 330, difficolta: 3, ambiente: 'parco', passo: 1 / 960, largo: 60,
  materiale: 'Ferro puddellato, 7.300 t', nota: 'Leggerissima per la sua altezza. Un piede tranciato non basta sempre.',
  costruisci(C) {
    const f1 = C.tinta({ t: 5, c: '#7a5a3e', r: .6 }), f2 = C.tinta({ t: 5, c: '#6b4e36', r: .65 }), pav = C.tinta({ t: 0, c: '#80705c', r: .9 }), pi = C.tinta({ t: 1, c: '#b3aa98', p: [2, 1] });
    // semilarghezza esterna e larghezza del montante alle varie quote
    const E = [[0, 62.4, 25], [14, 56.5, 22.5], [28, 50.8, 20], [42, 45, 17.6], [57.6, 37.5, 15.5], [72, 32.4, 13.8], [87, 27.4, 12.2], [101, 23.2, 11], [115.7, 19.3, 10], [131, 16.4, 9.2], [146, 14.4, 8.6], [161, 12.9, 8.2], [177, 11.6, 0], [193, 10.5, 0], [209, 9.5, 0], [225, 8.5, 0], [241, 7.6, 0], [258, 6.7, 0], [276, 5.8, 0]];
    const corr = {}, segm = (key, a, b, l, m, cap) => { const id = C.blocco({ c: mix(a, b, .5), h: [Math.hypot(...sub(b, a)) / 2, l / 2, l / 2], q: qLungo(a, b, [0, 0, 1]), mat: 'ferro', massa: m, fi: .16 }); const L = C.blocchi[id].h[0]; C.traliccio(id, [-L, 0, 0], [L, 0, 0], l, l, f1, { n: Math.max(3, Math.round(2 * L / l / 1.6)), f: .16 }); (corr[key] = corr[key] || []).push(id); return id; };
    const nodo = (k, sx, sz, ix, iz) => { const [y, r, w] = E[k], w2 = w || 0; return [sx * (r - (ix ? w2 : 0)), y, sz * (r - (iz ? w2 : 0))]; };
    const fisse = {}, S = [-1, 1], n = E.length - 1; let ultimo = {};
    for (const sx of S) for (const sz of S) for (const ix of [0, 1]) for (const iz of [0, 1]) {
      const key = [sx, sz, ix, iz].join(); const p0 = nodo(0, sx, sz, ix, iz); fisse[key] = C.blocco({ c: [p0[0], -1.5, p0[2]], h: [3, 1.5, 3], mat: 'pietra', fisso: true }); C.scatola(fisse[key], [0, 1, 0], [3.4, 1.6, 3.4], pi);
      let prec = fisse[key];
      for (let k = 0; k < n; k++) { const unito = !E[k][2]; if (unito && (ix || iz)) break; const a = nodo(k, sx, sz, ix, iz), b = E[k + 1][2] || !(ix || iz) ? nodo(k + 1, sx, sz, ix, iz) : null; if (!b) break; const l = k < 4 ? 1.7 : k < 8 ? 1.4 : 1.1, m = (k < 4 ? 62e3 : k < 8 ? 42e3 : unito ? 48e3 : 26e3) * .8;
        const id = segm(key, a, b, l, m); C.lega(prec, id, { p: a, n: sub(b, a), t: [0, 0, 1], b1: l, b2: l, mat: 'ferro', fi: .12, fiMin: .06, fiMax: 1 }); prec = id; ultimo[key + '|' + k] = id; }
    }
    const B = (key, k) => ultimo[key + '|' + k], capo = (id, e) => { const b = C.blocchi[id], q = b.q, X = [1 - 2 * (q[1] ** 2 + q[2] ** 2), 2 * (q[0] * q[1] + q[3] * q[2]), 2 * (q[0] * q[2] - q[3] * q[1])]; return add(b.c, mul(X, e * b.h[0])); };
    const croce = (i, j, A, r) => { if (i == null || j == null) return; C.asta(i, j, capo(i, -1), capo(j, 1), { A, mat: 'ferro', r, forma: 1, tinta: f2, giratore: .7 }); C.asta(j, i, capo(j, -1), capo(i, 1), { A, mat: 'ferro', r, forma: 1, tinta: f2, giratore: .7 }); C.asta(i, j, capo(i, 1), capo(j, 1), { A, mat: 'ferro', r, forma: 1, tinta: f2, giratore: .7 }); };
    for (let k = 0; k < n; k++) {
      const A = k < 4 ? .05 : k < 8 ? .035 : .025, r = k < 4 ? .55 : .4;
      if (E[k][2]) for (const sx of S) for (const sz of S) { const K = (a, b) => [sx, sz, a, b].join(); if (B(K(1, 1), k) == null) continue; croce(B(K(0, 0), k), B(K(1, 0), k), A, r); croce(B(K(0, 0), k), B(K(0, 1), k), A, r); croce(B(K(1, 1), k), B(K(1, 0), k), A, r); croce(B(K(1, 1), k), B(K(0, 1), k), A, r); }
      if (k >= 8) for (const [a, b] of [[[1, 1], [-1, 1]], [[1, 1], [1, -1]], [[-1, -1], [-1, 1]], [[-1, -1], [1, -1]]]) croce(B([...a, 0, 0].join(), k), B([...b, 0, 0].join(), k), A, r);
    }
    // piattaforme: anello di solai leggeri, legati ai montanti
    const piano = (k, y, r, buco, h, m, nn) => { const w = 2 * r / nn, g = {}, livello = Object.entries(ultimo).filter(([q]) => q.endsWith('|' + (k - 1))).map(e => e[1]); for (let a = 0; a < nn; a++) for (let c = 0; c < nn; c++) { const x = -r + (a + .5) * w, z = -r + (c + .5) * w; if (Math.max(Math.abs(x), Math.abs(z)) < buco) continue; const b = C.blocco({ c: [x, y + h, z], h: [w / 2, h, w / 2], mat: 'ferro', massa: m, fi: .004 }); g[a + ',' + c] = b; C.scatola(b, [0, -h + .3, 0], [w / 2, .3, w / 2], pav); if (a === 0 || c === 0 || a === nn - 1 || c === nn - 1) { for (const [on, p, q] of [[a === 0, [-1, -1], [-1, 1]], [a === nn - 1, [1, -1], [1, 1]], [c === 0, [-1, -1], [1, -1]], [c === nn - 1, [-1, 1], [1, 1]]]) if (on) { const P = (e, y) => [e[0] * w / 2, y, e[1] * w / 2]; C.trave(b, P(p, h * .2), P(q, h * .2), .15, .2, f1); C.trave(b, P(p, -h * .3), P(q, -h * .3), .4, 1.3, f2); for (let i = 0; i <= 6; i++) { const e = mix(p, q, i / 6); C.trave(b, P(e, -h), P(e, h * .25), .12, .12, f1, [1, 0, 0]); } } }
        const vic = livello.reduce((s, i) => { const d = Math.hypot(...sub(capo(i, 1), [x, y, z])); return d < s[0] ? [d, i] : s; }, [1e9, -1]); if (vic[0] < w * .95) C.lega(vic[1], b, { p: capo(vic[1], 1), n: [0, 1, 0], b1: 1.6, b2: 1.6, mat: 'ferro', fi: .1, fiMin: .05, fiMax: 1 });
        for (const [da, dc] of [[1, 0], [0, 1]]) { const o = g[(a - da) + ',' + (c - dc)]; if (o != null) C.lega(o, b, { p: [x - da * w / 2, y + h, z - dc * w / 2], n: [da, 0, dc], b1: 2 * h, b2: w, mat: 'ferro', fi: .008, fiMin: .005, fiMax: .1 }); } } return g; };
    piano(4, 57.6, 38, 16, 2, 9e3, 8); piano(8, 115.7, 20, 4, 1.8, 7e3, 4); const cima = piano(18, 276, 8, -1, 1.6, 16e3, 2);
    // archi decorativi sotto il primo piano, appesi ai montanti
    if (C.g) for (let q = 0; q < 4; q++) { const c = Math.cos(q * Math.PI / 2), s = Math.sin(q * Math.PI / 2), R = (x, y, z) => [Math.round(c) * x - Math.round(s) * z, y, Math.round(s) * x + Math.round(c) * z]; for (let i = 0; i < 20; i++) { const P = (t, r) => { const a = Math.PI * (.08 + .84 * t), y = 10 + Math.sin(a) * r, k = 62.4 - 24.9 * y / 57.6; return R(-Math.cos(a) * r, y, k - .5); }, t = i / 20, t1 = (i + 1) / 20, lato = i < 10 ? -1 : 1, p = R(lato, 0, 1), id = B([Math.sign(p[0]), Math.sign(p[2]), 0, 0].join(), Math.min(3, Math.floor(P((t + t1) / 2, 38)[1] / 14.4))); if (id == null) continue; const L = v => C.loc(id, v); for (const r of [37, 40]) C.trave(id, L(P(t, r)), L(P(t1, r)), .5, .5, f1); C.trave(id, L(P(t, 37)), L(P(t1, 40)), .2, .2, f1); C.trave(id, L(P(t, 40)), L(P(t1, 37)), .2, .2, f1); } }
    let prec = null; for (const [y0, y1, w, m] of [[279.2, 288, 4, 60e3], [288, 300, 2.2, 30e3], [300, 315, 1.2, 14e3], [315, 330, .7, 6e3]]) { const b = C.blocco({ c: [0, (y0 + y1) / 2, 0], h: [w, (y1 - y0) / 2, w], mat: 'ferro', massa: m, fi: .1 }); if (y0 < 280) { C.scatola(b, [0, 0, 0], [w, (y1 - y0) / 2, w], C.tinta({ t: 2, c: '#7a5a3e', c2: '#2a2a26', p: [1.3, 3, .6, .5] })); for (const i of Object.values(cima)) { const c = C.blocchi[i].c; C.lega(i, b, { p: [c[0] / 2, y0, c[2] / 2], n: [0, 1, 0], b1: 3.5, b2: 3.5, mat: 'ferro', fi: .03, fiMin: .02, fiMax: .5 }); } } else { C.traliccio(b, [0, -(y1 - y0) / 2, 0], [0, (y1 - y0) / 2, 0], w * 1.6, w * 1.6, f1, { f: .12, su: [1, 0, 0] }); C.lega(prec, b, { p: [0, y0, 0], n: [0, 1, 0], b1: w * 2, b2: w * 2, mat: 'ferro', fi: .05, fiMin: .04, fiMax: 1 }); } prec = b; }
  }
};

// Grattacieli a gradoni: la griglia resta fissa, le celle spariscono salendo.
export const chrysler = {
  id: 'chrysler', nome: 'Chrysler Building', luogo: 'New York, USA', anno: '1930', tipo: 'grattacielo', altezza: 319, difficolta: 3, ambiente: 'citta', largo: 33,
  materiale: 'Acciaio e mattoni, corona in acciaio inox', nota: 'La base larga regge la torre snella. Mira dove la pianta si stringe.',
  costruisci(C) {
    const mur = C.tinta({ t: 3, c: '#d6d2c8', c2: '#22282e', p: [2.75, 3.72, .46, .6], r: .7, vert: 1 }), base = C.tinta({ t: 2, c: '#c9c4b8', c2: '#1b2127', p: [2.75, 3.72, .5, .58], r: .7 }), inox = C.tinta({ t: 9, c: '#d9dde0', c2: '#30363c', r: .22, m: 1, p: [2.2, 3] }), int = C.tinta(grezzo), tet = C.tinta(asfalto);
    const xs = passi(-30.6, 30.6, 9), zs = passi(-30.6, 30.6, 9), ys = passi(0, 223.2, 30), W = 33;
    const r = k => k < 8 ? 9 : k < 10 ? 7 : 5;
    C.torre({ xs, zs, ys, mat: 'acciaio', rho: 290, interno: int, tettoM: tet, facciata: k => k < 8 ? base : mur, dentro: (a, c, k) => { const n = r(k), m = (9 - n) / 2; if (a < m || c < m || a >= 9 - m || c >= 9 - m) return false; if (k >= 2 && k < 8 && (a === 4) && (c === 0 || c === 8)) return false; return true; },
      extra: (b, o) => { if (o.k === 17 || o.k === 9) for (let e = 0; e < 4; e++) if ((o.fuori >> e & 1) && (o.fuori >> ((e + 1) % 4) & 1)) { const p = o.T[(e + 1) % 4], v = C.loc(b, [p[0] * 1.06, o.y1 - 1.5, p[1] * 1.06]); C.trave(b, C.loc(b, [p[0], o.y1 - 1.5, p[1]]), C.loc(b, [p[0] * 1.13, o.y1 - .9, p[1] * 1.13]), 1, 1.3, inox); } } });
    // corona: sette archi che si stringono, poi la guglia
    let y = 223.2, w = 17; const liv = [[7.4, 16.2], [7.4, 15], [7.2, 13.4], [7, 11.6], [6.8, 9.6], [6.6, 7.5], [6.2, 5.4], [6, 3.4]];
    for (const [h, w1] of liv) { const n = w > 9 ? 3 : w > 6 ? 2 : 1, e = 2 * w / n; for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) { const P = [[a, c], [a + 1, c], [a + 1, c + 1], [a, c + 1]], q = r => P.map(p => [-r + p[0] * 2 * r / n, -r + p[1] * 2 * r / n]), b = C.blocco({ c: [-w + (a + .5) * e, y + h / 2, -w + (c + .5) * e], h: [e / 2 * (w + w1) / 2 / w, h / 2, e / 2 * (w + w1) / 2 / w], mat: 'acciaio', rho: 170, vuoto: true }); const fu = (c === 0 ? 1 : 0) | (a === n - 1 ? 2 : 0) | (c === n - 1 ? 4 : 0) | (a === 0 ? 8 : 0); C.prisma(b, q(w), q(w1), y, y + h, { fuori: fu, facciata: inox, interno: int, tetto: true, tettoM: inox, u: [-w + a * e, -w + c * e, -w + a * e, -w + c * e] }); } y += h; w = w1; }
    if (C.g) { const B = C.blocchi, da = B.length; const cor = B.findIndex(b => b.c[1] > 223.2); let yy = 223.2, ww = 17; liv.forEach(([h, w1], i) => { if (i < 7) for (let q = 0; q < 4; q++) { const c = Math.round(Math.cos(q * Math.PI / 2)), s = Math.round(Math.sin(q * Math.PI / 2)), R = ww * .96, yb = yy - 1, id = B.reduce((m, b, j) => { if (j < cor || Math.abs(b.c[1] - yy - h / 2) > .1) return m; const d = Math.hypot(b.c[0] + s * ww, b.c[2] - c * ww); return d < m[0] ? [d, j] : m; }, [1e9, 0])[1]; const P = (a, r, z) => C.loc(id, [c * Math.cos(a) * r - s * z, yb + Math.sin(a) * r * 1.15, s * Math.cos(a) * r + c * z]), nn = 16; for (let k = 0; k < nn; k++) { const a = Math.PI * k / nn, a1 = Math.PI * (k + 1) / nn, z = ww + .35; C.faccia(id, P(a, R, z), P(a1, R, z), P(a1, R * .8, z), P(a, R * .8, z), inox, [0, 0, 1, 0, 1, 1, 0, 1]); C.faccia(id, P(a, R, z - ww * .9), P(a1, R, z - ww * .9), P(a1, R, z), P(a, R, z), inox, [0, 0, 1, 0, 1, 1, 0, 1]); if (k % 2) C.tri(id, P(a - .06, R * .74, z), P(a + .14, R * .74, z), P(a + .04, R * .52, z), int); } } yy += h; ww = w1; }); }
    let p = C.blocchi.length - 1; for (const [y0, y1, r0, r1] of [[y, 288, 2.6, 1.5], [288, 303, 1.5, .8], [303, 319, .8, .15]]) { const b = C.blocco({ c: [0, (y0 + y1) / 2, 0], h: [r0 * .8, (y1 - y0) / 2, r0 * .8], mat: 'acciaio', massa: 27e3 * r0, fi: .1, fiMax: 1 }); C.tubo(b, [0, y0 - (y0 + y1) / 2, 0], [0, (y1 - y0) / 2, 0], r0, r1, inox, 8, true, false); C.lega(p, b, { p: [0, y0, 0], n: [0, 1, 0], b1: r0 * 1.6, b2: r0 * 1.6, mat: 'acciaio', fi: .06, fiMin: .05, fiMax: 1 }); p = b; }
    C.salda({ tol: .3, salta: (i, j, P, Q) => P.fi === .1 || Q.fi === .1 });
    vicinato(C, 58, int);
  }
};

function vicinato(C, d, int, h = [70, 95, 60, 110]) {
  const f = [C.tinta({ t: 2, c: '#9a7a62', c2: '#1f262c', p: [2.8, 3.7, .42, .55] }), C.tinta({ t: 3, c: '#7d858c', c2: '#26323c', p: [1.6, 3.8, .8, .7], r: .4 }), C.tinta({ t: 2, c: '#b8ae9c', c2: '#1f262c', p: [3.2, 3.7, .5, .55] })];
  C.vicino(-d - 18, -8, 34, h[0], 44, f[0], int); C.vicino(d + 20, 6, 38, h[1], 40, f[1], int); C.vicino(4, d + 20, 46, h[2], 36, f[2], int); C.vicino(-6, -d - 22, 40, h[3], 40, f[1], int);
}

export const empire = {
  id: 'empire', nome: 'Empire State Building', luogo: 'New York, USA', anno: '1931', tipo: 'grattacielo', altezza: 443, difficolta: 4, ambiente: 'citta', largo: 45,
  materiale: 'Telaio in acciaio, 331.000 t', nota: 'Cinquantasettemila tonnellate di acciaio chiodato. Serve un piano.',
  costruisci(C) {
    const cal = C.tinta({ t: 3, c: '#c2b8a3', c2: '#20262b', p: [2.9, 3.72, .5, .62], r: .75, vert: 1 }), int = C.tinta(grezzo), tet = C.tinta(asfalto), met = C.tinta({ t: 5, c: '#b9bec2', r: .35, m: .8 });
    const nx = 12, nz = 6, xs = passi(-64, 64, nx), zs = passi(-28.5, 28.5, nz), liv = 30, ys = [0, 11, 22, ...passi(33, 320, 26).slice(0)], k21 = 8;
    const y2 = k => ys[k];
    const dentro = (a, c, k) => { const y = y2(k), da = Math.min(a, nx - 1 - a), dc = Math.min(c, nz - 1 - c); if (y < 20) return true; if (y < 75) return da >= 1; if (y < 100) return da >= 2; if (y < 260) return da >= 3 && !(da === 3 && dc === 0 && y > 200); if (y < 300) return da >= 3 && dc >= 0 && !(da === 3 && dc === 0); return da >= 4 && dc >= 1; };
    C.torre({ xs, zs, ys, mat: 'acciaio', rho: 245, piani: () => 3, interno: int, tettoM: tet, facciata: () => cal, dentro });
    const top = ys.at(-1); let p = null;
    for (const [y0, y1, r0, r1, m] of [[top, 338, 9.5, 8.6, 1.5e6], [338, 354, 6.4, 5.8, 7e5], [354, 372, 5.4, 5, 5e5], [372, 381, 4.8, 2.6, 2e5], [381, 402, 1.6, 1.2, 6e4], [402, 424, 1.1, .6, 3e4], [424, 443, .5, .2, 1e4]]) {
      const b = C.blocco({ c: [0, (y0 + y1) / 2, 0], h: [Math.max(.8, r0 * .85), (y1 - y0) / 2, Math.max(.8, r0 * .85)], mat: 'acciaio', massa: m, fi: .05, fiMax: 1 }), h = (y1 - y0) / 2;
      C.tubo(b, [0, -h, 0], [0, h, 0], r0, r1, y0 < 330 ? cal : met, y0 < 380 ? 16 : 8, true); if (y0 >= 338 && y0 < 372) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .785; C.trave(b, [Math.cos(a) * r0 * 1.12, -h, Math.sin(a) * r0 * 1.12], [Math.cos(a) * r1 * 1.05, h, Math.sin(a) * r1 * 1.05], 1.4, 1.4, met, [1, 0, 0]); }
      if (p !== null) C.lega(p, b, { p: [0, y0, 0], n: [0, 1, 0], b1: r0 * 1.7, b2: r0 * 1.7, mat: 'acciaio', fi: .05, fiMin: .03, fiMax: 1 }); p = b;
    }
    C.salda({ tol: .3 }); vicinato(C, 62, int, [80, 120, 70, 96]);
  }
};

export const transamerica = {
  id: 'transamerica', nome: 'Transamerica Pyramid', luogo: 'San Francisco, USA', anno: '1972', tipo: 'grattacielo', altezza: 260, difficolta: 3, ambiente: 'citta', largo: 30,
  materiale: 'Acciaio e quarzo prefabbricato', nota: 'Baricentro basso e base larga: progettata per i terremoti. Il sisma qui è la scelta peggiore.',
  costruisci(C) {
    const q = C.tinta({ t: 2, c: '#dcd9d0', c2: '#2a3138', p: [2.35, 3.85, .74, .5], r: .7 }), al = C.tinta({ t: 5, c: '#cfd3d5', r: .35, m: .7 }), int = C.tinta(grezzo), H = 194, R = 26.5, r = y => R * (1 - y / 262);
    const n = 5, xs = passi(-1, 1, n), ys = passi(0, H, 25);
    const T = C.torre({ xs, zs: xs, ys, mat: 'acciaio', rho: 330, interno: int, facciata: () => q, piega: (x, z, y) => [x * r(y), z * r(y)], dentro: (a, c, k) => ys[k] < 120 || (a > 0 && a < 4 && c > 0 && c < 4) || true,
      extra: (b, o) => { if (o.k) return; for (let e = 0; e < 4; e++) if (o.fuori >> e & 1) { const p = o.B[e], s = o.T[(e + 1) % 4], m = o.B[(e + 1) % 4], t = o.T[e]; C.trave(b, C.loc(b, [p[0] * 1.02, 0, p[1] * 1.02]), C.loc(b, [s[0] * 1.03, o.y1, s[1] * 1.03]), .9, .9, q); C.trave(b, C.loc(b, [m[0] * 1.02, 0, m[1] * 1.02]), C.loc(b, [t[0] * 1.03, o.y1, t[1] * 1.03]), .9, .9, q); } } });
    // guglia in alluminio e ali
    let p = null; for (const [y0, y1] of [[194, 210], [210, 226], [226, 243], [243, 260]]) { const a = Math.max(.5, r(y0)), c = Math.max(.15, r(y1)), b = C.blocco({ c: [0, (y0 + y1) / 2, 0], h: [(a + c) / 2, (y1 - y0) / 2, (a + c) / 2], mat: 'acciaio', massa: 2.2e4 * a, fi: .05, fiMax: 1 }), Q = r => [[-r, -r], [r, -r], [r, r], [-r, r]]; C.prisma(b, Q(a), Q(c), y0, y1, { pieno: true, facciata: al, interno: al }); if (p !== null) C.lega(p, b, { p: [0, y0, 0], n: [0, 1, 0], b1: 2 * a, b2: 2 * a, mat: 'acciaio', fi: .03, fiMin: .02, fiMax: 1 }); p = b; }
    for (const s of [-1, 1]) for (let k = 14; k < 25; k++) { const y0 = ys[k], y1 = ys[k + 1], x = r((y0 + y1) / 2), fuori = 10.4, b = C.blocco({ c: [s * (x + fuori) / 2 + s * .2, (y0 + y1) / 2, 0], h: [Math.max(.6, (fuori + .4 - x) / 2), (y1 - y0) / 2, 3], mat: 'acciaio', rho: 200, vuoto: true }); if (fuori - x < .8) { C.blocchi[b].h[0] = .6; } C.scatola(b, [0, 0, 0], [C.blocchi[b].h[0], (y1 - y0) / 2, 3], q); }
    C.salda({ tol: .7 }); vicinato(C, 48, int, [64, 88, 52, 76]);
  }
};

export const taipei = {
  id: 'taipei', nome: 'Taipei 101', luogo: 'Taipei, Taiwan', anno: '2004', tipo: 'grattacielo', altezza: 508, difficolta: 5, ambiente: 'citta', largo: 45,
  materiale: 'Megapilastri in acciaio riempiti di calcestruzzo', nota: 'Una sfera di 660 tonnellate, appesa in alto, frena le oscillazioni. Qui è appesa davvero.',
  costruisci(C) {
    const ve = C.tinta({ t: 4, c: '#5f8f86', c2: '#2f5f5a', p: [1.5, 4.2, .92, .74], r: .18, m: .35 }), met = C.tinta({ t: 5, c: '#a9b8b2', r: .35, m: .6 }), int = C.tinta(grezzo), oro = C.tinta({ t: 5, c: '#c9a227', r: .3, m: .9 });
    const moduli = 8, h = 33.6, base = 113, ys = [...passi(0, base, 12)]; for (let m = 0; m < moduli; m++) for (let k = 1; k <= 4; k++) ys.push(base + m * h + k * h / 4);
    const xs = passi(-1, 1, 5), r = (y, su) => { if (y < base - .1 || y < base + .1 && !su) return 31.5 - 8.5 * y / base; const u = (y - base) / h, m = Math.floor(u + (su ? 1e-6 : -1e-6)), t = u - m; return 21.3 + 3.6 * t; };
    C.torre({ xs, zs: xs, ys, mat: 'acciaio', rho: k => k < 12 ? 460 : 420, interno: int, facciata: () => ve, tettoM: met, piega: (x, z, y, su) => [x * r(y, su), z * r(y, su)] });
    const rima = C.blocchi.length; if (C.g) for (let m = 0; m < moduli; m++) { const y = base + (m + 1) * h; C.blocchi.forEach((b, i) => { if (b.fl & 1 || Math.abs(b.c[1] + h / 8 - y) > .1) return; for (const [k, s] of [[0, 1], [0, -1], [2, 1], [2, -1]]) if (Math.sign(b.c[k]) === s && Math.abs(b.c[k]) > 17) { const o = 2 - k, L = b.h[o] * 1.04, f = v => { const p = [0, y - .4, 0]; p[k] = s * 25.6; p[o] = b.c[o] + v; return C.loc(i, p); }; C.trave(i, f(-L), f(L), 1.4, .8, met); if (Math.abs(b.c[o]) < 1) { const c = [0, y - 5, 0]; c[k] = s * 25.2; const a = C.loc(i, c); const e = [0, 0, 0]; e[k] = s; C.tubo(i, a, add(a, mul(e, .8)), 1.7, 1.7, oro, 14); } } }); }
    const top = base + moduli * h; let p = null;
    for (const [y0, y1, a, c, m] of [[top, top + 14, 15, 14, 4.5e6], [top + 14, top + 28, 11, 10, 2.4e6], [top + 28, 448, 8, 6, 1.6e6], [448, 468, 4, 3, 5e5], [468, 488, 2.6, 1.8, 2e5], [488, 508, 1.5, .5, 8e4]]) { const b = C.blocco({ c: [0, (y0 + y1) / 2, 0], h: [(a + c) / 2, (y1 - y0) / 2, (a + c) / 2], mat: 'acciaio', massa: m, fi: .05, fiMax: 1 }), Q = r => [[-r, -r], [r, -r], [r, r], [-r, r]]; C.prisma(b, Q(a), Q(c), y0, y1, { pieno: true, facciata: y0 < 440 ? ve : met, interno: met }); if (p !== null) C.lega(p, b, { p: [0, y0, 0], n: [0, 1, 0], b1: 2 * a, b2: 2 * a, mat: 'acciaio', fi: .02, fiMin: .01, fiMax: 1 }); p = b; }
    C.salda({ tol: .9 });
    // smorzatore a massa accordata: sfera appesa con quattro funi dentro il vuoto centrale
    const cima = C.blocchi.reduce((m, b, i) => b.fl & 2 && Math.abs(b.c[0]) < 1 && Math.abs(b.c[2]) < 1 && b.c[1] > C.blocchi[m].c[1] ? i : m, 0), cy = C.blocchi[cima].c[1] - 15; C.smorzatore = { appeso: cima, c: [0, cy, 0] };
    vicinato(C, 60, int, [58, 90, 48, 72]);
  }
};
export const burj = {
  id: 'burj', nome: 'Burj Khalifa', luogo: 'Dubai, Emirati Arabi Uniti', anno: '2010', tipo: 'grattacielo', altezza: 828, difficolta: 5, ambiente: 'deserto', largo: 55, vortici: false,
  materiale: 'Cemento armato ad alta resistenza, guglia in acciaio', nota: 'Tre ali che si puntellano a vicenda. È la prova finale.',
  costruisci(C) {
    const ve = C.tinta({ t: 4, c: '#c3ced5', c2: '#7f98a8', p: [1.3, 3.9, .94, .82], r: .15, m: .5 }), int = C.tinta(grezzo), met = C.tinta({ t: 5, c: '#c4cbd0', r: .25, m: .85 }), H = 13, nl = 45, W = 11.5, lw = 11.2;
    // 27 arretramenti: le ali si accorciano a turno mentre si sale
    const cel = (ala, k) => { const s = Math.floor((k * 27 / nl + 2 - ala) / 3); return Math.max(0, 5 - Math.floor(s * 5.6 / 9)); };
    const nuc = []; const Rn = 12.5;
    for (let k = 0; k < nl; k++) { const y0 = k * H, y1 = y0 + H; const b = C.blocco({ c: [0, y0 + H / 2, 0], h: [Rn * .82, H / 2, Rn * .82], mat: 'cementoAR', rho: 420, vuoto: true }); nuc.push(b);
      if (C.g) { const p = [...Array(6)].map((_, i) => { const a = i / 6 * TAU + TAU / 12; return [Math.cos(a) * Rn, Math.sin(a) * Rn]; }); for (let i = 0; i < 6; i++) { const c = p[i], d = p[(i + 1) % 6]; C.faccia(b, C.loc(b, [d[0], y0, d[1]]), C.loc(b, [c[0], y0, c[1]]), C.loc(b, [c[0], y1, c[1]]), C.loc(b, [d[0], y1, d[1]]), ve, [0, y0, 12.5, y0, 12.5, y1, 0, y1]); C.tri(b, C.loc(b, [0, y1, 0]), C.loc(b, [d[0], y1, d[1]]), C.loc(b, [c[0], y1, c[1]]), int); C.tri(b, C.loc(b, [0, y0, 0]), C.loc(b, [c[0], y0, c[1]]), C.loc(b, [d[0], y0, d[1]]), int); } }
      for (let ala = 0; ala < 3; ala++) { const a = ala * TAU / 3, X = [Math.cos(a), Math.sin(a)], Z = [-Math.sin(a), Math.cos(a)], n = cel(ala, k); for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
          const r0 = 10.8 + i * lw, r1 = r0 + lw, punta = i === n - 1, P = (r, z) => [X[0] * r + Z[0] * z, X[1] * r + Z[1] * z], w = W, w1 = punta ? W * .55 : W, c = P((r0 + r1) / 2, s * w / 2), id = C.blocco({ c: [c[0], y0 + H / 2, c[1]], h: [lw / 2, H / 2, w / 2], q: qy(-a), mat: 'cementoAR', rho: 330, vuoto: true });
          const Q = s > 0 ? [P(r0, 0), P(r1, 0), P(r1, w1), P(r0, w)] : [P(r0, -w), P(r1, -w1), P(r1, 0), P(r0, 0)]; C.prisma(id, Q, Q, y0, y1, { piani: 3, fuori: (s > 0 ? 4 : 1) | (punta ? 2 : 0), facciata: ve, interno: int, tetto: cel(ala, k + 1) <= i, tettoM: met, u: [r0, 0, r0, 0] });
        } }
    }
    let p = null, y = nl * H; for (const [y1, r0, r1, m] of [[610, 9, 8, 6e6], [640, 7.2, 6.4, 3.4e6], [670, 5.8, 5, 2.4e6], [700, 4.4, 3.8, 1.4e6], [735, 3.2, 2.6, 8e5], [770, 2.2, 1.7, 4e5], [800, 1.4, 1, 1.8e5], [828, .8, .25, 6e4]]) { const h = (y1 - y) / 2, b = C.blocco({ c: [0, y + h, 0], h: [r0 * .85, h, r0 * .85], mat: 'acciaio', massa: m, fi: .05, fiMax: 1 }); C.tubo(b, [0, -h, 0], [0, h, 0], r0, r1, y < 660 ? ve : met, 14); if (p !== null) C.lega(p, b, { p: [0, y, 0], n: [0, 1, 0], b1: r0 * 1.7, b2: r0 * 1.7, mat: 'acciaio', fi: .03, fiMin: .02, fiMax: 1 }); p = b; y = y1; }
    for (const b of C.blocchi.filter(b => b.c[1] < H && !(b.fl & 1))) C.blocco({ c: [b.c[0], -1, b.c[2]], h: [b.h[0], 1, b.h[2]], q: b.q, mat: 'cemento', fisso: true });
    C.salda({ tol: 1.6 }); const f = C.tinta({ t: 4, c: '#9fb0b8', c2: '#4e6472', p: [1.6, 3.9, .9, .8], r: .2, m: .4 }); C.vicino(-104, 40, 34, 96, 34, f, int); C.vicino(96, -66, 36, 120, 30, f, int); C.vicino(30, 118, 60, 40, 30, f, int);
  }
};
