// La pianura: quote, campi, strade ogni 804,67 m (mezzo miglio), fattorie, alberi e linea elettrica. Sempre la stessa, da un seme.
export const CELLA = 402.336, MAGLIA_S = 804.672, LATO = 32 * CELLA, NA = 2048;
export const quota = (x, z) => 3.2 * Math.sin(x * .0021 + 1.3) * Math.cos(z * .0017) + 2.1 * Math.sin(x * .0049 + z * .0031) + 1.1 * Math.sin(z * .0083 - x * .0029 + 2) + .35 * Math.sin(x * .021 + z * .017);
export const GLSL_QUOTA = `
float quota(vec2 p){return 3.2*sin(p.x*.0021+1.3)*cos(p.y*.0017)+2.1*sin(p.x*.0049+p.y*.0031)+1.1*sin(p.y*.0083-p.x*.0029+2.)+.35*sin(p.x*.021+p.y*.017);}
float dqx(vec2 p){return .00672*cos(p.x*.0021+1.3)*cos(p.y*.0017)+.01029*cos(p.x*.0049+p.y*.0031)-.00319*cos(p.y*.0083-p.x*.0029+2.)+.00735*cos(p.x*.021+p.y*.017);}
float dqz(vec2 p){return -.00544*sin(p.x*.0021+1.3)*sin(p.y*.0017)+.00651*cos(p.x*.0049+p.y*.0031)+.00913*cos(p.y*.0083-p.x*.0029+2.)+.00595*cos(p.x*.021+p.y*.017);}
`;
// Strada più vicina: asse 'x' significa linea a x costante (si percorre lungo z)
export function strada(x, z) { const ix = Math.round(x / MAGLIA_S), iz = Math.round(z / MAGLIA_S), dx = Math.abs(x - ix * MAGLIA_S), dz = Math.abs(z - iz * MAGLIA_S); return dx < dz ? { asse: 'x', i: ix, c: ix * MAGLIA_S, d: dx, asfalto: ix % 4 === 0 } : { asse: 'z', i: iz, c: iz * MAGLIA_S, d: dz, asfalto: iz % 4 === 0 }; }
export const caso = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function genera(seme = 2417) {
  const R = caso(seme), tra = (a, b) => a + (b - a) * R(), M = { fattorie: [], alberi: [], pali: [], balle: [] };
  // campi: tipo, tinta, verso dei filari
  const tipi = M.tipi = new Uint8Array(32 * 32 * 4), pesi = [0, 0, 1, 1, 1, 1, 2, 2, 3, 4, 5, 5]; let k = 0; for (let i = 0; i < 1024; i++) { const j = i % 32 && R() < 0.38 ? i - 1 : -1; if (j >= 0) for (let c = 0; c < 4; c++) tipi[i * 4 + c] = tipi[j * 4 + c]; else { tipi[i * 4] = pesi[Math.floor(R() * pesi.length)]; tipi[i * 4 + 1] = R() * 255; tipi[i * 4 + 2] = R() < 0.5 ? 0 : 255; tipi[i * 4 + 3] = R() * 255; } }
  M.tipo = (x, z) => { const m = v => ((Math.floor(v / CELLA) % 32) + 32) % 32; return tipi[(m(z) * 32 + m(x)) * 4]; };
  const aie = M.aie = new Uint8Array(NA * NA * 4), px = LATO / NA;
  const timbro = (x, z, r, c, v) => { const X = (x + LATO / 2) / px, Z = (z + LATO / 2) / px, q = r / px; for (let j = Math.max(0, Math.floor(Z - q - 1)); j <= Math.min(NA - 1, Z + q + 1); j++) for (let i = Math.max(0, Math.floor(X - q - 1)); i <= Math.min(NA - 1, X + q + 1); i++) { const d = Math.hypot(i + 0.5 - X, j + 0.5 - Z), a = Math.min(1, Math.max(0, (q - d) / 1.6 + 0.5)) * v, o = (j * NA + i) * 4 + c; if (a * 255 > aie[o]) aie[o] = a * 255; } };
  const albero = (x, z, t, s) => { if (strada(x, z).d < 9) return; M.alberi.push({ x, z, y: quota(x, z), t, s, a: tra(0, 6.28), foglie: 1, giu: 0, res: 0.447 * tra(88, 118), tinta: tra(0.78, 1.18) }); timbro(x, z, 5.5 * s, 3, 0.75); };
  // Fattorie accanto alle strade
  for (let i = 0; i < 400 && M.fattorie.length < 26; i++) {
    const asse = R() < 0.5, c = Math.round(tra(-6, 6)) * MAGLIA_S, l = tra(-5200, 5200), lato = R() < 0.5 ? -1 : 1; if (Math.abs(l - Math.round(l / MAGLIA_S) * MAGLIA_S) < 110) continue;
    const off = c + lato * tra(48, 64), x = asse ? off : l, z = asse ? l : off; if (M.fattorie.some(f => Math.hypot(f.x - x, f.z - z) < 900)) continue;
    const verso = asse ? (lato > 0 ? Math.PI : 0) : (lato > 0 ? -Math.PI / 2 : Math.PI / 2); // la facciata guarda la strada
    const f = { x, z, y: quota(x, z), a: verso, i: M.fattorie.length, robusta: tra(0.9, 1.14), tinta: R(), via: [asse ? c : x, asse ? z : c] }; M.fattorie.push(f);
    const loc = (u, v) => [x + Math.cos(verso) * u - Math.sin(verso) * v, z + Math.sin(verso) * u + Math.cos(verso) * v]; f.loc = loc;
    timbro(x, z, 62, 2, 1); for (let q = 0; q < 14; q++) { const p = loc(56 - q * 5.5, 13 + 0.05 * q * q); timbro(p[0], p[1], 3.6, 0, 1); } timbro(...loc(-26, 22), 17, 0, 0.9); timbro(...loc(-38, 6), 12, 0, 0.8);
    // siepe frangivento a nord e a ovest, alberi grandi attorno alla casa
    for (let q = -6; q <= 6; q++) { if (R() < 0.9) albero(x + q * 8.5 + tra(-1, 1), z - 62 + tra(-2, 2), 2, tra(0.8, 1.15)); if (R() < 0.85) albero(x - 66 + tra(-2, 2), z + q * 8.5 + tra(-1, 1), 2, tra(0.8, 1.15)); }
    for (const [u, v] of [[17, -11], [13, 21], [-9, -17], [21, -24], [-14, -33]]) if (R() < 0.8) albero(...loc(u + tra(-2, 2), v + tra(-2, 2)), R() < 0.6 ? 0 : 1, tra(0.85, 1.25));
  }
  // Torrente: una fila di pioppi che attraversa la pianura
  for (let s = 0, z = 900, a = 0.2; s < 900; s++) { const x = -6200 + s * 14; a += tra(-0.12, 0.12); a *= 0.97; z += Math.sin(a) * 14; if (R() < 0.45) albero(x + tra(-9, 9), z + tra(-13, 13), R() < 0.7 ? 0 : 1, tra(0.6, 1.2)); if (s % 2 === 0) timbro(x, z, 20, 2, 0.9); }
  for (let i = 0; i < 420; i++) { const x = tra(-6000, 6000), s = Math.round(tra(-7, 7)) * MAGLIA_S + tra(11, 15) * (R() < 0.5 ? -1 : 1), g = R() < 0.35; R() < 0.5 ? albero(x, s, g ? 0 : 1, tra(0.45, 1)) : albero(s, x, g ? 0 : 1, tra(0.45, 1)); }
  // Linea elettrica lungo le strade asfaltate, a est e a sud della carreggiata
  for (let i = -8; i <= 8; i += 4) for (const asse of ['x', 'z']) { let pr = -1; for (let l = -6300; l < 6300; l += 47) { const c = i * MAGLIA_S + 10.5; if (Math.abs(l - Math.round(l / MAGLIA_S) * MAGLIA_S) < 14) { pr = -1; continue; } const x = asse === 'x' ? c : l, z = asse === 'x' ? l : c; M.pali.push({ x, z, y: quota(x, z), a: asse === 'x' ? 0 : Math.PI / 2, pr, giu: 0, res: 0.447 * tra(100, 128) }); pr = M.pali.length - 1; } }
  // Balle di fieno nei campi di stoppie e nei pascoli
  for (let i = 0; i < 1500 && M.balle.length < 420; i++) { const x = tra(-6000, 6000), z = tra(-6000, 6000), t = M.tipo(x, z); if (t !== 4 && !(t === 0 && R() < 0.3) || strada(x, z).d < 16) continue; M.balle.push({ x, z, a: tra(0, 6.28) }); timbro(x, z, 2.5, 3, 0.5); }
  // Cespugli attorno alle case e lungo i fossi, con un caso proprio: il resto della pianura non cambia
  const Q = caso(seme + 77), fra = (a, b) => a + (b - a) * Q(); M.cespugli = []; const ces = (x, z, s, f) => { M.cespugli.push({ x, z, y: quota(x, z) - .05, s, a: fra(0, 6.28), foglie: 1, giu: 0, tinta: fra(.8, 1.2), f }); timbro(x, z, .8 * s, 3, .6); };
  for (const f of M.fattorie) { for (const [u, v, su, sv, n] of [[4.95, -5.0, .1, .5, 1], [4.95, 5.0, .1, .5, 1], [0, 6.35, 3.6, .15, 6], [0, -6.35, 3.6, .15, 5], [-4.75, 0, .15, 5, 5], [-11, 11, 1.4, .3, 2], [-38, -10.4, 2.5, .3, 3], [-14, -27.2, 3, .3, 4], [8, -17, 1.2, 1.2, 4]]) for (let i = 0; i < n; i++) if (Q() < .85) ces(...f.loc(u + fra(-su, su), v + fra(-sv, sv)), fra(.55, 1.25), f); for (let i = 0; i < 26; i++) ces(f.x + fra(-60, 60), f.z - 62 + fra(-4, 4), fra(.4, 1.0), f); }
  M.timbro = timbro; return M;
}
