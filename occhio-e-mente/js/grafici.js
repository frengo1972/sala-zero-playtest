// Andamento nel tempo, con una o due linee. Lettura al tocco; i valori sono anche nelle tabelle della pagina.
import { h, numero, giorno } from './ui.js';
import { giornoDi } from './progressi.js';
// Un punto al giorno: l'ultimo valore, oppure il più alto. Con un giorno solo restano le singole prove.
export function perGiorno(v, massimo) {
  const g = new Map(); for (const p of v) { const k = giornoDi(p.t), q = g.get(k); if (!q || !massimo || p.y > q.y) g.set(k, p); }
  return g.size < 2 ? v.slice(-30) : [...g.values()].sort((a, b) => a.t - b.t);
}
export function grafico(serie, { nome = 'Andamento', minimo = 1 } = {}) { // serie: [{ nome, area, v: [{ t, y, nota }] }], tutte con gli stessi istanti
  const v = serie[0].v, giorni = new Set(v.map(p => giornoDi(p.t))).size, L = 400, A = 220, sx = 36, dx = serie.length > 1 ? 92 : 44, su = 16, giu = 30, tutti = serie.flatMap(s => s.v.map(p => p.y)), max = Math.max(...tutti, minimo);
  const passo = (() => { const g = max / 3, e = 10 ** Math.floor(Math.log10(g)); return [1, 2, 5, 10].map(x => x * e).find(x => x >= g); })(), cima = Math.ceil(max / passo) * passo, t0 = v[0].t, t1 = v.at(-1).t;
  const x = (p, i) => sx + (L - sx - dx) * (giorni < 2 || t1 === t0 ? i / Math.max(1, v.length - 1) : (p.t - t0) / (t1 - t0)), y = n => su + (A - su - giu) * (1 - n / cima), NS = 'http://www.w3.org/2000/svg';
  const s = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const svg = s('svg', { viewBox: `0 0 ${L} ${A}`, class: 'grafico', role: 'img', 'aria-label': `${nome}. ${serie.map(q => `${q.nome ? q.nome + ': ' : ''}da ${numero(q.v[0].y)} a ${numero(q.v.at(-1).y)}`).join('. ')}` });
  for (let n = 0; n <= cima + 1e-9; n += passo) svg.append(s('line', { x1: sx, x2: L - dx, y1: y(n), y2: y(n), class: 'griglia' }), s('text', { x: sx - 8, y: y(n) + 4, 'text-anchor': 'end' }, numero(Math.round(n * 10) / 10)));
  const fini = serie.map(q => y(q.v.at(-1).y)), palle = [];
  if (fini.length > 1 && Math.abs(fini[0] - fini[1]) < 17) { const m = (fini[0] + fini[1]) / 2, primo = fini[0] <= fini[1] ? 0 : 1; fini[primo] = m - 8.5; fini[1 - primo] = m + 8.5; }
  serie.forEach((q, j) => {
    const g = s('g', { class: q.area || '' }), P = q.v.map((p, i) => [x(p, i), y(p.y)]);
    if (P.length > 1) g.append(s('path', { d: 'M' + P.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L'), class: 'linea' + (j ? ' tratti' : '') }));
    if (P.length <= 24) for (const p of P) g.append(s('circle', { cx: p[0], cy: p[1], r: 5, class: 'segno' }));
    g.append(s('text', { x: P.at(-1)[0] + 10, y: fini[j] + 5, class: 'ultimo' }, `${q.nome ? q.nome + ' ' : ''}${numero(q.v.at(-1).y)}`)); const palla = s('circle', { r: 7, class: 'segno', visibility: 'hidden' }); palle.push(palla); g.append(palla); svg.append(g);
  });
  svg.append(s('text', { x: sx, y: A - 8 }, giorno(t0))); if (giornoDi(t0) !== giornoDi(t1)) svg.append(s('text', { x: L - dx, y: A - 8, 'text-anchor': 'end' }, giorno(t1)));
  const linea = s('line', { y1: su, y2: A - giu, class: 'griglia', visibility: 'hidden' }), testo = h('p', { class: 'fumetto num' }, 'Tocca il grafico per leggere un valore.'); svg.prepend(linea);
  const leggi = e => { const r = svg.getBoundingClientRect(), z = (e.clientX - r.left) / r.width * L; let k = 0; v.forEach((p, i) => { if (Math.abs(x(p, i) - z) < Math.abs(x(v[k], k) - z)) k = i; }); const a = x(v[k], k); linea.setAttribute('x1', a); linea.setAttribute('x2', a); linea.setAttribute('visibility', 'visible'); serie.forEach((q, j) => { palle[j].setAttribute('cx', a); palle[j].setAttribute('cy', y(q.v[k].y)); palle[j].setAttribute('visibility', 'visible'); }); testo.textContent = `${giorno(v[k].t, true)}: ${serie.map(q => `${q.nome ? q.nome.toLowerCase() + ' ' : ''}${numero(q.v[k].y)}${q.v[k].nota || ''}`).join(', ')}`; };
  svg.addEventListener('pointermove', leggi); svg.addEventListener('pointerdown', leggi);
  return h('div', {}, svg, testo);
}
