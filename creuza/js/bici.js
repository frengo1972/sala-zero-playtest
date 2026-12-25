// Catalogo dei componenti e calcolo della bici. Misure e masse tipiche di categoria, non di marche reali.
// Per aggiungere un pezzo basta una voce qui: l'officina e la fisica lo prendono da sole.
export const PEZZI = {
  telaio: { nome: 'Telaio', scelte: {
    dh: { nome: 'Discesa 200', kg: 4.6, corsa: 200, passo: 1.29, sterzo: 63, agile: .86, nota: 'Lungo e stabile, assorbe tutto, lento nei cambi di direzione.' },
    enduro: { nome: 'Enduro 165', kg: 3.7, corsa: 165, passo: 1.25, sterzo: 64, agile: 1, nota: 'Equilibrio tra stabilità e agilità.' },
    trail: { nome: 'Trail 130', kg: 3.1, corsa: 130, passo: 1.21, sterzo: 65.5, agile: 1.12, nota: 'Reattivo, chiede linee pulite.' },
    front: { nome: 'Front, senza ammortizzatore', kg: 2.4, corsa: 0, passo: 1.18, sterzo: 65, agile: 1.18, nota: 'Leggero e diretto. Sui gradoni la ruota dietro rimbalza.' } } },
  forcella: { nome: 'Forcella', scelte: {
    f200: { nome: 'Doppia piastra 200', kg: 2.8, corsa: 200, rigida: 1 }, f170: { nome: 'Monopiastra 170', kg: 2.2, corsa: 170, rigida: .9 }, f140: { nome: 'Monopiastra 140', kg: 1.9, corsa: 140, rigida: .82 }, f100: { nome: 'Dirt 100', kg: 2.0, corsa: 100, rigida: .85 } } },
  ammo: { nome: 'Ammortizzatore', scelte: {
    molla: { nome: 'A molla', kg: .9, prog: .15, attrito: 12, nota: 'Lineare e sensibile.' }, aria: { nome: 'Ad aria', kg: .5, prog: .8, attrito: 30, nota: 'Leggero, si indurisce a fine corsa.' } } },
  gomme: { nome: 'Gomme', scelte: {
    dh: { nome: 'Discesa 2.5, mescola morbida', kg: 2.6, largo: 63, mu: 1.07, crr: 1.35, scolpita: 1, carcassa: 1.35 },
    enduro: { nome: 'Enduro 2.4, mescola media', kg: 2.1, largo: 61, mu: 1, crr: 1.2, scolpita: .8, carcassa: 1.12 },
    semislick: { nome: 'Semislick 2.35', kg: 1.7, largo: 59, mu: 1.0, crr: .95, scolpita: .15, carcassa: 1 },
    leggera: { nome: 'Leggera 2.2', kg: 1.4, largo: 55, mu: .93, crr: .85, scolpita: .4, carcassa: .8 } } },
  ruote: { nome: 'Ruote', scelte: {
    r29: { nome: '29 pollici', kg: 2.1, raggio: .372, gira: .94 }, mullet: { nome: 'Miste 29 / 27,5', kg: 2.0, raggio: .365, gira: 1 }, r275: { nome: '27,5 pollici', kg: 1.9, raggio: .355, gira: 1.06 } } },
  freni: { nome: 'Dischi freno', scelte: {
    d220: { nome: '220 mm', kg: .75, forza: 1.15, calore: 1.3 }, d200: { nome: '200 mm', kg: .62, forza: 1, calore: 1 }, d180: { nome: '180 mm', kg: .5, forza: .86, calore: .72 } } },
  corona: { nome: 'Corona', scelte: {
    c38: { nome: '38 denti', kg: .16, denti: 38 }, c34: { nome: '34 denti', kg: .14, denti: 34 }, c30: { nome: '30 denti', kg: .12, denti: 30 } } },
  inserto: { nome: 'Inserti nelle gomme', scelte: { no: { nome: 'Senza', kg: 0, para: 0 }, si: { nome: 'Con inserti', kg: .3, para: 1 } } },
};
// Regolazioni: [minimo, massimo, passo, unità, nome]
export const REGOLE = {
  affAnt: [15, 40, 1, '%', 'Affondamento forcella'], compAnt: [1, 12, 1, 'scatti', 'Compressione forcella'], ritAnt: [1, 12, 1, 'scatti', 'Ritorno forcella'],
  affPost: [15, 40, 1, '%', 'Affondamento ammortizzatore'], compPost: [1, 12, 1, 'scatti', 'Compressione ammortizzatore'], ritPost: [1, 12, 1, 'scatti', 'Ritorno ammortizzatore'],
  barAnt: [1.1, 2.6, .05, 'bar', 'Pressione davanti'], barPost: [1.2, 2.8, .05, 'bar', 'Pressione dietro'], manubrio: [740, 820, 10, 'mm', 'Manubrio'], ciclista: [50, 110, 1, 'kg', 'Peso di chi guida'],
};
export const ASSETTI = {
  enduro: { nome: 'Enduro', testo: 'Per cominciare: perdona e va bene ovunque.', telaio: 'enduro', forcella: 'f170', ammo: 'aria', gomme: 'enduro', ruote: 'mullet', freni: 'd200', corona: 'c34', inserto: 'no', affAnt: 24, compAnt: 6, ritAnt: 6, affPost: 29, compPost: 6, ritPost: 6, barAnt: 1.6, barPost: 1.8, manubrio: 780, ciclista: 75 },
  gara: { nome: 'Discesa da gara', testo: 'Pesante e stabile: assorbe i colpi, piega più lenta.', telaio: 'dh', forcella: 'f200', ammo: 'molla', gomme: 'dh', ruote: 'mullet', freni: 'd220', corona: 'c38', inserto: 'si', affAnt: 26, compAnt: 7, ritAnt: 7, affPost: 31, compPost: 7, ritPost: 7, barAnt: 1.6, barPost: 1.75, manubrio: 790, ciclista: 75 },
  front: { nome: 'Front leggera', testo: 'Scatta e gira subito, ma sui gradoni scuote.', telaio: 'front', forcella: 'f140', ammo: 'aria', gomme: 'semislick', ruote: 'r29', freni: 'd180', corona: 'c34', inserto: 'no', affAnt: 20, compAnt: 6, ritAnt: 6, affPost: 25, compPost: 6, ritPost: 6, barAnt: 1.8, barPost: 2.1, manubrio: 760, ciclista: 75 },
};
export const g = 9.81;
// Dalla scelta dei pezzi ai numeri che servono alla fisica
export function monta(c) {
  const p = Object.fromEntries(Object.keys(PEZZI).map(k => [k, PEZZI[k].scelte[c[k]] || Object.values(PEZZI[k].scelte)[0]]));
  const front = p.telaio.corsa === 0, kgBici = 5.1 + Object.entries(p).reduce((s, [k, v]) => s + (front && k === 'ammo' ? 0 : v.kg || 0), 0), kgUomo = c.ciclista + 4, M = kgBici + kgUomo;
  const passo = p.telaio.passo, a = passo * .55, b = passo - a, mRuota = (p.ruote.kg + p.gomme.kg + p.inserto.kg) / 2 + .5;
  // Molla alla ruota dal carico statico e dall'affondamento scelto: k = N / (affondamento × corsa)
  const susp = (corsa, aff, comp, rit, carico, prog, attrito) => { const T = corsa / 1000, k = carico / (aff / 100 * T * (1 + prog * (aff / 100) ** 2)), crit = 2 * Math.sqrt(k * carico / g); return { T, k, prog, attrito, cc: crit * (.10 + .045 * comp), cr: crit * (.16 + .065 * rit) }; };
  const carA = (M - 2 * mRuota) * g * b / passo, carP = (M - 2 * mRuota) * g * a / passo;
  const gomma = bar => { const w = p.gomme.largo / 1000, Pa = bar * 1e5; return { k: Math.PI * Pa * Math.sqrt(p.ruote.raggio * 2 * w) * .9 + 14000 * p.gomme.carcassa, c: 170 + 60 * p.gomme.carcassa, alta: w * .84, mu: p.gomme.mu * (1.045 - .085 * Math.abs(bar - 1.55) * (bar > 1.55 ? 1 : 1.5)) * (.94 + .06 * w / .061), crr: p.gomme.crr * (1 + .35 * (1.8 - bar)) }; };
  const inerzia = 2 * mRuota * .72 * 1; // massa equivalente delle ruote che girano
  return { c, p, front, kgBici, kgUomo, M, passo, a, b, mRuota, mTel: kgBici - 2 * mRuota, alto: 1.02, raggio: p.ruote.raggio,
    ant: susp(p.forcella.corsa, c.affAnt, c.compAnt, c.ritAnt, carA, .45, 22), post: front ? { T: .012, k: 160000, prog: 0, attrito: 0, cc: 900, cr: 900, rigido: true } : susp(p.telaio.corsa, c.affPost, c.compPost, c.ritPost, carP, p.ammo.prog, p.ammo.attrito),
    gAnt: gomma(c.barAnt), gPost: gomma(c.barPost), scolpita: p.gomme.scolpita, para: p.inserto.para, carcassa: p.gomme.carcassa,
    freno: 560 * p.freni.forza, calore: p.freni.calore, mEq: M + inerzia, metriDente: p.corona.denti * 2 * Math.PI * p.ruote.raggio, vPedala: (35 + (p.corona.denti - 30) * .625) / 3.6,
    piega: 8.4 * p.telaio.agile * p.ruote.gira * (1 + (c.manubrio - 780) / 900) * Math.sqrt(15.5 / kgBici) * (.85 + .15 * p.forcella.rigida), stabile: passo / 1.25 * (.9 + .1 * p.forcella.rigida) };
}
