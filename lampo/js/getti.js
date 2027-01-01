// Getti di terra di uno scoppio sotterraneo: zolle lanciate dal cratere su traiettorie balistiche, ognuna con la sua scia di polvere (foto di Sedan, 1962).
// Modello: moto balistico con resistenza dell'aria trascurata per le zolle; la polvere lasciata si ferma, si allarga con la radice del tempo e ricade piano.
const caso = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }, sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export function getti(S, t, cam, sole, altezza) {
  const c = S.cratere, L = []; if (S.modo !== 'terra' || !c || t < c.ritardo || t > 75) return L;
  const k = Math.sqrt(c.D / 390), R = c.Dt / 2, n0 = Math.hypot(cam[0], cam[2]) || 1, dx = cam[0] / n0, dz = cam[2] / n0, nucleo = R * 1.15, N = 52, alti = 10;
  for (let i = 0; i < N + alti; i++) {
    const su = i >= N, a = i * 2.39996 + (caso(i) - 0.5) * 0.5, el = su ? 0.85 + 0.45 * caso(i + 40) : 0.9 + 0.33 * caso(i + 40), v = (su ? 96 + 46 * caso(i + 80) : 58 + 34 * caso(i + 80) ** 0.8) * k, parte = c.ritardo + (su ? 0.6 + 2.2 * caso(i + 7) : 0.15 + 1.5 * caso(i + 7)), q = t - parte; if (q <= 0) continue;
    const vo = v * Math.cos(el), vy = v * Math.sin(el), vola = 2 * vy / 9.81, m = su ? 66 : 34, r0 = R * (0.5 + 0.45 * caso(i + 11)), ca = Math.cos(a), sa = Math.sin(a), gr = (su ? 21 : 21) * k * k * (0.7 + 0.7 * caso(i + 21)), luce = ca * sole[0] + sa * sole[2];
    for (let j = 0; j < m; j++) {
      const f = (j + 0.5 + 0.3 * caso(i * 31 + j)) / m * vola, e = q - f; if (e <= 0) break;
      const r = r0 + vo * f, x = ca * r, z = sa * r, y = (su ? 90 : 45) * k * Math.exp(-f / 3) + vy * f - 4.905 * f * f - Math.min(e * 1.3, 40), s = gr * (su ? 1 - 0.45 * j / m : 1) * (0.75 + 0.5 * caso(i * 17 + j)) + Math.sqrt(e) * (su ? 2 : 3) * k;
      const vicino = x * dx + z * dz, lato = Math.abs(x * dz - z * dx); if (vicino < 0 && lato < nucleo + s * 0.5) continue; // dietro la colonna
      const h = altezza(x, z), o = (su ? 0.8 : 0.96) * sm(0, 0.25, e) * (1 - sm(su ? 7 : 12, su ? 19 : 32, e)); if (o < 0.02) continue;
      L.push([x + (caso(i * 7 + j) - 0.5) * s * 0.45, Math.max(y + h, h + s * 0.35) + (caso(i * 5 + j) - 0.5) * s * 0.4, z + (caso(i * 3 + j) - 0.5) * s * 0.45, s, o, caso(i * 13 + j) * 9, 4, -Math.min(0.75, (su ? 0 : 0.55 * sm(0.25, -0.7, luce) + 0.55 * (1 - j / m) ** 2 + 0.3 * caso(i + 61)))]);
    }
  }
  return L;
}
