// Equilibrio iniziale già calcolato: sezioni e deformazioni di partenza, in Float32.
export function impacca(m) {
  const { B, S } = m, L = new Float64Array(S.L.length); for (let e = 0; e < L.length; e++) L[e] = S.L0[e] - S.L[e];
  const parti = [new Float64Array([m.m, m.s, m.n]), B.fi, S.A, B.d0, B.th0, L], a = new Float32Array(parti.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of parti) { a.set(p, o); o += p.length; }
  return new Uint8Array(a.buffer);
}
export function spacca(buf, d) { // null se il file non corrisponde all'opera
  const a = new Float32Array(buf), m = d.legami.length, s = d.aste.length; if (a[0] !== m || a[1] !== s || a[2] !== d.blocchi.length || a.length !== 3 + 7 * m + 2 * s) return null;
  let o = 3; const p = n => a.subarray(o, o += n), r = { fi: p(m), A: p(s), d0: p(3 * m), th0: p(3 * m), L0: null }; const L = p(s);
  r.L0 = d.aste.map((l, e) => Math.hypot(...l.pb.map((v, k) => v - l.pa[k])) + L[e]); return r;
}
