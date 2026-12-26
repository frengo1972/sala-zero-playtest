// Ricette con ingredienti dosabili. Le dosi sono quelle vere; il gioco le riduce in scala per la ciotola.
// ml: volume di una unità. forma: come arriva (colata o pezzi). col: assorbimento r,g,b e bianco. p: argilla, neve, metallo, cangiante.
// Attivano la colla solo borace, detersivo, amido liquido e liquido per lenti con bicarbonato.
export const INGREDIENTI = {
  bianca: { n: 'Colla bianca', g: 'Colla', u: 'ml', passo: 30, max: 480, ml: 1, col: [0, 0, 0, 1] },
  chiara: { n: 'Colla trasparente', g: 'Colla', u: 'ml', passo: 30, max: 480, ml: 1, col: [0, 0, 0, 0] },
  acqua: { n: 'Acqua', g: 'Colla', u: 'ml', passo: 30, max: 240, ml: 1, col: [0, 0, 0, 0] },
  borace: { n: 'Borace sciolto in acqua', g: 'Attivatore', u: 'ml', passo: 10, max: 240, ml: 1, col: [0, 0, 0, 0] },
  lenti: { n: 'Liquido per lenti', g: 'Attivatore', u: 'ml', passo: 5, max: 90, ml: 1, col: [0, 0, 0, 0] },
  bicarbonato: { n: 'Bicarbonato', g: 'Attivatore', u: 'cucchiaini', passo: 0.5, max: 9, ml: 5, forma: 'fiocchi', col: [0, 0, 0, 1] },
  detersivo: { n: 'Detersivo liquido', g: 'Attivatore', u: 'ml', passo: 15, max: 240, ml: 1, col: [0.10, 0.03, 0, 0] },
  amidoliq: { n: 'Amido liquido', g: 'Attivatore', u: 'ml', passo: 20, max: 240, ml: 1, col: [0.04, 0.02, 0, 0] },
  schiuma: { n: 'Schiuma da barba', g: 'Per cambiarlo', u: 'ml', passo: 60, max: 960, ml: 0.12, forma: 'palle', col: [0, 0, 0, 1] },
  crema: { n: 'Crema per le mani', g: 'Per cambiarlo', u: 'ml', passo: 5, max: 60, ml: 1, forma: 'rotoli', col: [0, 0, 0, 1] },
  glicerina: { n: 'Glicerina', g: 'Per cambiarlo', u: 'ml', passo: 5, max: 60, ml: 1, col: [0, 0, 0, 0] },
  olio: { n: 'Olio per bambini', g: 'Per cambiarlo', u: 'ml', passo: 5, max: 60, ml: 1, col: [0, 0.02, 0.10, 0] },
  mais: { n: 'Amido di mais', g: 'Per cambiarlo', u: 'g', passo: 10, max: 150, ml: 0.9, forma: 'fiocchi', col: [0, 0, 0.02, 1] },
  argilla: { n: 'Argilla morbida', g: 'Per cambiarlo', u: 'g', passo: 25, max: 250, ml: 2, forma: 'rotoli', col: [0, 0, 0, 1], p: [1, 0, 0, 0] },
  neve: { n: 'Neve istantanea', g: 'Per cambiarlo', u: 'cucchiai', passo: 1, max: 9, ml: 40, forma: 'fiocchi', col: [0, 0, 0, 1], p: [0, 1, 0, 0] }
};
export const ORDINE = ['bianca', 'chiara', 'acqua', 'schiuma', 'crema', 'glicerina', 'olio', 'mais', 'argilla', 'neve', 'bicarbonato', 'lenti', 'borace', 'detersivo', 'amidoliq'];
// Una tazza è 240 ml, un cucchiaio 15, un cucchiaino 5.
export const RICETTE = {
  Detersivo: { bianca: 120, acqua: 120, detersivo: 60 },
  Soffice: { bianca: 240, chiara: 240, schiuma: 120, bicarbonato: 3, detersivo: 45 },
  'Soffice gonfio': { bianca: 120, schiuma: 720, bicarbonato: 0.5, lenti: 20 },
  'Soffice con amido': { bianca: 480, schiuma: 240, amidoliq: 80 },
  Croccante: { chiara: 100, acqua: 50, lenti: 20, bicarbonato: 1 },
  Burroso: { bianca: 225, borace: 60, argilla: 113 },
  Nuvola: { bianca: 120, borace: 30, neve: 3 }
};
const sat = (x, m = 1) => Math.min(m, Math.max(0, x)), liscio = x => { x = sat(x); return x * x * (3 - 2 * x); };
// Che cosa esce da queste dosi. dose: 0 liquido, 1 slime, 2 e oltre duro e fragile. I fattori moltiplicano la legge dello slime.
export function calcola(q) {
  const d = k => q[k] || 0, C = d('bianca') + d('chiara'), r = k => C ? d(k) / C : 0, ml = Object.keys(INGREDIENTI).reduce((t, k) => t + d(k) * INGREDIENTI[k].ml, 0);
  const base = sat(260 * r('bicarbonato') * 5, 5), forte = 1 + sat(260 * r('bicarbonato') * 5, 4); // il bicarbonato rende più forte il borato
  const dose = C ? Math.min(3, 4 * r('borace') + 2 * r('detersivo') * forte + r('lenti') * base + 5 * r('amidoliq')) : 0;
  const sch = r('schiuma'), aria = Math.min(1.6 * sch, 1 + 0.22 * Math.max(0, sch - 0.625), 2), // oltre un certo punto altra schiuma gonfia meno
    molle = C ? sat(8 * (r('crema') + r('glicerina'))) : 0, olio = C ? sat(10 * r('olio')) : 0, mais = C ? sat(3 * r('mais')) : 0, acqua = r('acqua');
  const argilla = ml ? d('argilla') * INGREDIENTI.argilla.ml / ml : 0, neve = ml ? d('neve') * INGREDIENTI.neve.ml / ml : 0;
  // Nelle prove di trazione è il tempo di rilassamento a decidere quanto si allunga il collo prima di staccarsi.
  const R = { C, ml, dose, aria, molle, olio, mais, argilla, neve, G: Math.max(0.45, 1 - 0.35 * aria) * (1 + 0.15 * molle) * (1 + 0.5 * mais) / (1 + 0.3 * acqua), tau: (1 + 1.3 * molle) * (1 - 0.6 * olio) * (1 - 0.6 * mais), lim: Math.max(0.4, (1 + 0.8 * molle) * (1 - 0.4 * olio) * (1 - 0.5 * mais)) };
  R.nome = nome(R); return R;
}
function nome({ C, ml, dose, aria, molle, olio, mais, argilla, neve }) {
  if (!ml) return ['Vuoto', 'Scegli una ricetta o metti la colla.']; if (!C) return ['Manca la colla', 'Senza colla non si forma slime.'];
  if (dose < 0.18) return ['Resta liquido', 'Serve un attivatore. Il liquido per lenti funziona solo con il bicarbonato.']; if (dose < 0.6) return ['Appiccicoso', 'Poco attivatore: cola e si attacca.'];
  if (dose > 1.9) return ['Gommoso', 'Troppo attivatore: è duro e si strappa.']; if (dose > 1.35) return ['Duro', 'Attivatore abbondante.'];
  if (argilla > 0.25) return ['Burroso', 'Si spalma e resta fermo.']; if (neve > 0.25) return ['Nuvola', 'Soffice, si apre in fibre.'];
  if (aria > 1.4) return ['Soffice gonfio', 'Quasi una mousse: gonfio e leggero.']; if (aria > 0.3) return ['Soffice', 'Pieno d’aria: si sgonfia piano.']; if (mais > 0.35) return ['Opaco', 'Più denso, si allunga meno.']; if (olio > 0.35) return ['Lucidissimo', 'Scivola, si allunga meno.']; if (molle > 0.35) return ['Elastico', 'Tiene la forma, si allunga di più.'];
  return ['Slime', 'Elastico e lucido.'];
}
// Fattori in vigore: mescolando arrivano a pieno (unione da 0 a 1), l'aria se ne va con il tempo, altro materiale diluisce (quota).
export function fattori(R, unione, eta, quota) {
  const k = liscio(unione) * quota, aria = R.aria * k * Math.exp(-eta / 240), f = v => 1 + (v - 1) * k; return { imp: [f(R.G), f(R.tau), f(R.lim), 1 + 0.30 * aria], olio: R.olio * k, mais: R.mais * k, aria };
}
export const quanto = (k, v) => `${String(v).replace('.', ',')} ${v <= 1 ? { cucchiaini: 'cucchiaino', cucchiai: 'cucchiaio' }[INGREDIENTI[k].u] || INGREDIENTI[k].u : INGREDIENTI[k].u}`;
