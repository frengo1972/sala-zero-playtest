// Che cosa succede: le grandezze fisiche di uno scoppio, tutte funzioni del tempo. Niente disegno, si prova con Node.
// Fonti: Glasstone e Dolan (1977) per lampo, palla di fuoco e nube; curve d'onda d'urto in fisica.js.
import { KT, fronte } from './fisica.js';
import { raggioPalla, secondoMassimo, fineCrescita } from './eventi.js';
import { cratere } from './suolo.js';
const { PI, min, max, sqrt, exp, log, hypot } = Math, lim = (v, a = 0, b = 1) => max(a, min(b, v));
// Sovrapressione a terra per 1 kt: distanze (m) a cui si leggono le pressioni PSI, con scoppio al suolo e alla quota più efficace (Glasstone, cap. 3).
const PSI = [1000, 200, 100, 20, 10, 5, 2, 1, 0.5, 0.1, 0.01], SUOLO = [40, 85, 120, 235, 325, 470, 800, 1200, 2000, 8000, 6e4], ARIA = [25, 75, 115, 300, 460, 710, 1350, 2200, 3700, 13000, 9e4];
export function pressione(d, kt, z) { const w = Math.cbrt(kt), x = max(d, 1) / w, h = z / w, a = lim(h / 190); let i = 0; const R = PSI.map((_, j) => SUOLO[j] + (ARIA[j] - SUOLO[j]) * a * a * (3 - 2 * a)); while (i < 9 && x > R[i + 1]) i++; const f = (log(x) - log(R[i])) / (log(R[i + 1]) - log(R[i])); return 6895 * exp(log(PSI[i]) + (log(PSI[i + 1]) - log(PSI[i])) * max(f, 0)); }
export function scoppio({ kt, quota, modo }, sito) {
  const E = kt * KT, coperto = modo === 'acqua' || modo === 'terra', Ea = coperto ? E * (modo === 'acqua' ? 0.12 : 0.02) : E, z = max(0, quota), Rb = raggioPalla(kt), tM = secondoMassimo(kt), tP = fineCrescita(kt);
  const p = d => pressione(d, Ea / KT, z), cerca = f => { let a = 1, b = 2e6; if (!f(a)) return 0; for (let i = 0; i < 50; i++) { const k = sqrt(a * b); f(k) ? a = k : b = k; } return a; };
  // Calore a terra in J/m²: un terzo dell'energia parte come luce; la foschia ne toglie una parte che cresce con la distanza.
  const calore = d => { const D = hypot(d, z); return 0.35 * Ea / (4 * PI * D * D) * exp(-D / 34000) * (modo === 'suolo' ? 0.55 : 1); };
  const acqua = sito.mare && modo === 'suolo', cr = modo === 'aria' ? null : cratere(kt, modo, sito.fondale);
  return { kt, quota, modo, E, Ea, z, Rb, tM, tP, coperto, cratere: cr, fondale: sito.fondale || 55, fronte: fronte(Ea, z), p, calore, raggioPer: P => cerca(d => p(d) > P), case_: cerca(d => p(d) > 34500), torri: cerca(d => p(d) > 110000), vetri: cerca(d => p(d) > 1500), ustioni: cerca(d => calore(d) > 335000), incendi: cerca(d => calore(d) > 5e5), acqua, v: 9000,
    // Potenza della luce: il primo impulso dura millesimi di secondo, il secondo sale al massimo in tM e poi cala (Glasstone, fig. 7.84).
    potenza(t) { if (t <= 0) return 0; if (modo === 'terra') return 0; const Pm = 3.18 * kt ** 0.56 * KT, x = t / tM, y = 2 * x * x / (1 + x ** 4), primo = 0.35 * exp(-((t / (tM * 0.06)) ** 2)); return 0.9 * Pm * (min(y, 1) + primo + 0.06 * exp(-x / 30) * lim(x)) * (modo === 'acqua' ? 0.012 * exp(-t * 3) : 1); },
    // Temperatura della superficie: circa 7.700 K al secondo massimo, poi scende
    temperatura(t) { if (t <= 0 || modo === 'terra') return 0; if (modo === 'acqua') return 3800 * exp(-t * 2.4); return t < tM * 0.1 ? 9000 : 7700 / (1 + t / (5 * tM)) ** 0.36; },
    quotaPalla: z > 0 ? max(z, Rb * 0.3) : Rb * 0.3 };
}
