// Resistenze in pascal, moduli elastici in pascal, densità in kg/m³.
// `zr` è la distanza scalata (m/kg^(1/3)) entro cui una carica rompe il materiale.
// `dutt` è la duttilità: quante volte la deformazione di snervamento regge un collegamento prima di spezzarsi.
export const MATERIALI = {
  acciaio:   { zr: 0.55, E: 200e9, fc: 345e6, ft: 345e6, fs: 200e6, dutt: 12,  attrito: 0.45, rho: 7850, fuoco: 'acciaio' },
  ferro:     { zr: 0.62, E: 190e9, fc: 230e6, ft: 220e6, fs: 140e6, dutt: 5,   attrito: 0.45, rho: 7700, fuoco: 'acciaio' },
  cemento:   { zr: 0.65, E: 33e9,  fc: 45e6,  ft: 5.0e6, fs: 6e6,   dutt: 2.5, attrito: 0.65, rho: 2450, fuoco: 'cemento' }, // armato: la trazione la prendono i ferri
  cementoAR: { zr: 0.58, E: 42e9,  fc: 75e6,  ft: 7.5e6, fs: 9e6,   dutt: 2.5, attrito: 0.65, rho: 2500, fuoco: 'cemento' },
  muratura:  { zr: 0.8, E: 6e9,   fc: 14e6,  ft: 0.5e6, fs: 0.9e6, dutt: 0.4, attrito: 0.7,  rho: 2100, fuoco: 'pietra' },
  pietra:    { zr: 0.7, E: 15e9,  fc: 35e6,  ft: 0.8e6, fs: 1.6e6, dutt: 0.3, attrito: 0.7,  rho: 2400, fuoco: 'pietra' },
  conci:     { zr: 0.8, E: 12e9,  fc: 30e6,  ft: 2.4e6, fs: 2.6e6, dutt: 0.4, attrito: 0.75, rho: 2250, fuoco: 'pietra' }, // blocchi a secco: trazione equivalente all'ingranamento
  cavo:      { zr: 0.4, E: 195e9, fc: 1,     ft: 1500e6, fs: 1,    dutt: 3,   attrito: 0.4,  rho: 7850, fuoco: 'acciaio' },
};

// Quota di resistenza che resta alla temperatura T (°C). Acciaio: EN 1993-1-2, tabella 3.1. Cemento: EN 1992-1-2, curva semplificata.
const ACC = [[400, 1], [500, .78], [600, .47], [700, .23], [800, .11], [900, .06], [1200, 0]];
const CEM = [[100, 1], [200, .95], [300, .85], [400, .75], [500, .6], [600, .45], [700, .3], [800, .15], [900, .08], [1200, 0]];
export function resistenzaACaldo(tipo, T) {
  const c = tipo === 'acciaio' ? ACC : CEM;
  if (T <= c[0][0]) return 1;
  for (let i = 1; i < c.length; i++) if (T <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + (y - x) * (T - a) / (b - a); }
  return 0;
}
