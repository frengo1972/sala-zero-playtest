// Andamento di un esercizio: il miglior punteggio di ogni giorno. Una sola serie, con lettura al tocco; la tabella è nella pagina.
import { h, numero, giorno } from './ui.js';
import { giornoDi } from './progressi.js';
export function grafico(prove) {
  const g = new Map(); for (const p of prove) { const k = giornoDi(p.t), v = g.get(k); if (!v || p.punti > v.punti) g.set(k, p); }
  let v = [...g.values()].sort((a, b) => a.t - b.t); const perProva = v.length < 2; if (perProva) v = prove.slice(-30);
  const L = 600, A = 230, sx = 46, dx = 54, su = 16, giu = 30, max = Math.max(...v.map(p => p.punti), 1), passo = (() => { const g = max / 3, e = 10 ** Math.floor(Math.log10(g)); return [1, 2, 5, 10].map(x => x * e).find(x => x >= g); })(), cima = Math.ceil(max / passo) * passo;
  const t0 = v[0].t, t1 = v.at(-1).t, x = (p, i) => sx + (L - sx - dx) * (perProva || t1 === t0 ? i / Math.max(1, v.length - 1) : (p.t - t0) / (t1 - t0)), y = n => su + (A - su - giu) * (1 - n / cima), P = v.map((p, i) => [x(p, i), y(p.punti), p]), NS = 'http://www.w3.org/2000/svg';
  const s = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; }, svg = s('svg', { viewBox: `0 0 ${L} ${A}`, class: 'grafico', role: 'img', 'aria-label': `Andamento: da ${numero(v[0].punti)} a ${numero(v.at(-1).punti)}, massimo ${numero(max)}` });
  for (let n = 0; n <= cima + 1e-9; n += passo) svg.append(s('line', { x1: sx, x2: L - dx, y1: y(n), y2: y(n), class: 'griglia' }), s('text', { x: sx - 8, y: y(n) + 4, 'text-anchor': 'end' }, numero(Math.round(n * 10) / 10)));
  if (P.length > 1) svg.append(s('path', { d: 'M' + P.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L'), class: 'linea' }));
  if (P.length <= 24) for (const p of P) svg.append(s('circle', { cx: p[0], cy: p[1], r: 5, class: 'segno' }));
  const u = P.at(-1); svg.append(s('text', { x: u[0] + 10, y: u[1] + 5, class: 'ultimo' }, numero(u[2].punti)), s('text', { x: sx, y: A - 8 }, giorno(t0)));
  if (giornoDi(t0) !== giornoDi(t1)) svg.append(s('text', { x: L - dx, y: A - 8, 'text-anchor': 'end' }, giorno(t1)));
  const linea = s('line', { y1: su, y2: A - giu, class: 'griglia', visibility: 'hidden' }), palla = s('circle', { r: 7, class: 'segno', visibility: 'hidden' }), testo = h('p', { class: 'fumetto num' }, 'Tocca il grafico per leggere un valore.'); svg.append(linea, palla);
  const leggi = e => { const r = svg.getBoundingClientRect(), q = (e.clientX - r.left) / r.width * L, p = P.reduce((a, b) => Math.abs(b[0] - q) < Math.abs(a[0] - q) ? b : a); linea.setAttribute('x1', p[0]); linea.setAttribute('x2', p[0]); palla.setAttribute('cx', p[0]); palla.setAttribute('cy', p[1]); linea.setAttribute('visibility', 'visible'); palla.setAttribute('visibility', 'visible'); testo.textContent = `${giorno(p[2].t, true)}: ${numero(p[2].punti)}${p[2].liv ? `, livello ${p[2].liv}` : ''}`; };
  svg.addEventListener('pointermove', leggi); svg.addEventListener('pointerdown', leggi);
  return h('div', {}, svg, testo);
}
