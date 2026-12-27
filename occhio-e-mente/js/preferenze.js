// Preferenze di lettura. Dal colore dello sfondo si ricavano tutti gli altri, controllando il contrasto con le formule WCAG.
import { dati, scrivi } from './progressi.js';
export const CARATTERI = { atkinson: ['Atkinson', 'Molto leggibile', 'Atkinson, system-ui, sans-serif'], literata: ['Literata', 'Da libro, con le grazie', 'Literata, Georgia, serif'], lexend: ['Lexend', 'Largo e arioso', 'Lexend, system-ui, sans-serif'], dyslexic: ['OpenDyslexic', 'Per chi è dislessico', 'OpenDyslexic, sans-serif'], sistema: ['Di sistema', 'Quello del tuo telefono', 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'] };
export const SFONDI = { auto: ['Automatico', null], chiaro: ['Chiaro', '#f2f5f7'], bianco: ['Bianco', '#ffffff'], carta: ['Carta', '#f7efdc'], verde: ['Salvia', '#dfeadd'], azzurro: ['Cielo', '#dfeaf4'], rosa: ['Cipria', '#f6e6e4'], grigio: ['Pietra', '#d5d9dc'], notte: ['Notte', '#17202e'], nero: ['Nero', '#000000'] };
export const BASE = { carattere: 'atkinson', sfondo: 'auto', colore: '#e8e2f2', corpo: 20, interlinea: 1.6, gara: false, semi: 'francesi', copri: true, figure: true, metodoCarte: 'una' };
export const pref = new Proxy({}, { get: (_, k) => dati.pref[k] ?? BASE[k] });

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), esa = v => '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
const luce = c => { const [r, g, b] = rgb(c).map(x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrasto = (a, b) => { const [x, y] = [luce(a), luce(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const misto = (a, b, q) => { const x = rgb(a), y = rgb(b); return esa(x.map((v, i) => v * q + y[i] * (1 - q))); };
const finche = (c, verso, fondi, min) => { let r = c; for (let q = 1; q >= 0; q -= 0.05) { r = misto(c, verso, q); if (fondi.every(f => contrasto(r, f) >= min)) return r; } return verso; };
export function tavolozza(fondo) {
  const scuro = contrasto('#ffffff', fondo) > contrasto('#000000', fondo), estremo = scuro ? '#ffffff' : '#000000', testo = finche(scuro ? '#e8edf3' : '#16202e', estremo, [fondo], 7);
  const piano = misto(testo, fondo, 0.07), lv0 = scuro ? '#4cc3a5' : '#0b6e5a', m0 = scuro ? '#9aa6f2' : '#4350a8', lvPiano = misto(lv0, fondo, 0.12), mPiano = misto(m0, fondo, 0.12), su = c => contrasto('#ffffff', c) >= contrasto('#0b1018', c) ? '#ffffff' : '#0b1018';
  const lv = finche(lv0, estremo, [fondo, lvPiano], 4.5), m = finche(m0, estremo, [fondo, mPiano], 4.5);
  return { fondo, testo, tenue: finche(misto(testo, fondo, 0.7), estremo, [fondo, piano, lvPiano, mPiano], 4.5), riga: misto(testo, fondo, 0.2), piano, lv, m, 'su-lv': su(lv), 'su-m': su(m), 'lv-piano': lvPiano, 'm-piano': mPiano, male: finche(scuro ? '#ff9a8d' : '#a92a20', estremo, [fondo], 4.5), scuro };
}
const buio = matchMedia('(prefers-color-scheme: dark)');
export const coloreSfondo = () => pref.sfondo === 'mio' ? pref.colore : SFONDI[pref.sfondo]?.[1] || (buio.matches ? SFONDI.notte[1] : SFONDI.chiaro[1]);
export function applica() {
  const s = document.documentElement.style, { scuro, ...c } = tavolozza(coloreSfondo());
  for (const [k, v] of Object.entries(c)) s.setProperty('--' + k, v);
  s.setProperty('--font', (CARATTERI[pref.carattere] || CARATTERI.atkinson)[2]); s.setProperty('--corpo', pref.corpo + 'px'); s.setProperty('--interlinea', pref.interlinea);
  s.setProperty('--base', Math.min(19, Math.max(15, 16 + (pref.corpo - 20) * 0.3)) + 'px'); s.colorScheme = scuro ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = c.fondo;
}
export function metti(k, v) { dati.pref[k] = v; scrivi(false); applica(); }
buio.addEventListener('change', applica);
