import { SimCPU } from './sim-cpu.js';
import { leggiStat } from './sim-gpu.js';
const s = new SimCPU();
onmessage = ({ data: [tipo, ...a] }) => {
  if (tipo !== 'passo') { s[tipo](...a); return; }
  const [dt, dita, u, epoca] = a, t = performance.now(), { s: st, k } = s.passo(dt, dita, u), v = s.volume(u), corpi = s.e.slice(), brilli = s.elencaBrilli();
  postMessage({ ...v, corpi, brilli, m: s.m, n: s.n, liberi: Math.round(st[13] / k), stat: leggiStat(st, k, s.n), dt, epoca, ms: performance.now() - t }, [v.densita.buffer, v.colore.buffer, v.pasta.buffer, v.nascita.buffer, corpi.buffer]);
};
