// Il giudizio: quanto è elegante, quanto è pacchiano, e le richieste dei clienti. Funzioni pure.
import { PER_ID, GHIRLANDE, PUNTALI, BASI } from './addobbi.js';
import { BASE, CIMA } from './albero.js';
const FAMIGLIA = { oro: 'oro', champagne: 'oro', rame: 'oro', argento: 'argento', bianco: 'bianco', rosso: 'rosso', bordeaux: 'rosso', verde: 'verde', petrolio: 'blu', blu: 'blu', azzurro: 'blu', viola: 'viola', fucsia: 'rosa', arancio: 'arancio', lime: 'lime', nero: 'nero' };
const DOLCI = ['bastoncino', 'omino', 'ciambella', 'pizza'], NATURA = ['pigna', 'arancia', 'omino'], lim = v => Math.min(1, Math.max(0, v));
export function misura(st, punti, nLuci, gioco) {
  const m = { n: st.addobbi.length, luci: nLuci, gioco, per: {}, st }, fam = new Set(), zone = new Set(); let e = 0, k = 0, folli = 0;
  for (const a of st.addobbi) { const d = PER_ID[a.t]; m.per[a.t] = (m.per[a.t] || 0) + 1; e += d.e; k += d.k; if (d.gruppo === 'follie') folli++; if (d.col && a.c) fam.add(FAMIGLIA[a.c]); if (a.t === 'fenicottero') fam.add('rosa'); const p = punti[a.p]; zone.add(Math.floor((p.a + Math.PI) / 6.2832 * 7.999) + 8 * Math.min(2, Math.floor((p.p[1] - BASE) / (CIMA - BASE) * 3))); }
  let gk = 0, ge = 0; const luci = new Set(), bulbi = new Set(); m.ghir = {}; for (const f of st.fili) { if (f.g === 'luci') { luci.add(f.c); bulbi.add(f.b); continue; } const d = GHIRLANDE.find(g => g.id === f.g); m.ghir[f.g] = (m.ghir[f.g] || 0) + 1; gk += d.k; ge += d.e; if (f.c === 'iride' || f.g === 'carta') ['rosso', 'verde', 'blu', 'arancio'].forEach(x => fam.add(x)); else if (f.c) fam.add(FAMIGLIA[f.c]); }
  m.famiglie = fam; m.folli = folli; m.tinteLuci = luci; m.bulbi = bulbi; m.copertura = zone.size / 24; m.dolci = DOLCI.reduce((s, t) => s + (m.per[t] || 0), 0); m.natura = NATURA.reduce((s, t) => s + (m.per[t] || 0), 0); m.luccica = (m.per.glitter || 0) + (m.per.specchi || 0);
  const n = Math.max(1, m.n), nf = Math.max(1, st.fili.length), eM = e / n / 4, kM = k / n / 4.5, colorate = luci.has('multi') || luci.has('festa') || luci.has('iride'), mossa = ['rincorsa', 'lampeggio', 'discoteca', 'onda'].includes(gioco), P = PUNTALI.find(p => p.id === st.puntale), B = BASI.find(b => b.id === st.base), tipo = { rosa: .22, oro: .2, nero: .05, bianco: .02 }[st.albero] || 0;
  m.armonia = lim(1.2 - Math.max(0, fam.size - 2) * .2); const pieno = lim(m.n / 45);
  m.pacchiano = Math.round(100 * lim(.46 * lim(kM) * pieno + .05 * Math.min(4, gk / 4) + .035 * Math.max(0, fam.size - 3) + (colorate ? .09 : 0) + (mossa ? gioco === 'discoteca' ? .14 : .08 : 0) + P.k * .018 + B.k * .012 + tipo + lim((nLuci - 500) / 1200) * .1 + lim((m.n - 130) / 150) * .12));
  m.elegante = Math.round(100 * lim((.36 * lim(eM) + .24 * m.armonia + .17 * m.copertura + .08 * P.e / 5 + .05 * B.e / 5 + .1 * lim(nLuci / 220)) * (.35 + .65 * pieno) - .12 * lim(folli / 10) - (mossa ? .07 : 0) - (colorate ? .04 : 0) - Math.min(.2, gk * .02) - lim((m.n - 160) / 160) * .15));
  return m;
}
export function titolo(m) {
  const { elegante: E, pacchiano: P, n } = m, p = m.per; let t, c;
  if (n < 12) [t, c] = ['Albero timido', 'Gli addobbi si contano sulle dita. O è minimalismo, o la scatola è rimasta in cantina.'];
  else if (P >= 82) [t, c] = ['Capolavoro del cattivo gusto', 'Si vede dallo spazio, e lo spazio ha chiesto di abbassare.'];
  else if (E >= 58 && P >= 45) [t, c] = ['Barocco puro', 'Troppo, ma con metodo. Un trionfo da scalone di palazzo.'];
  else if (E >= 78) [t, c] = ['Da copertina', 'Chi entra abbassa la voce. Nessuno osa toccare le palline.'];
  else if (P >= 58) [t, c] = ['Sagra in salotto', 'Manca solo la pesca di beneficenza. I bambini approvano, gli architetti no.'];
  else if (E >= 60) [t, c] = ['Gran classe', 'Equilibrio, luce, misura. La suocera cerca un difetto e non lo trova.'];
  else if (P >= 36) [t, c] = ['Allegria senza freni', 'Un po’ di tutto, dappertutto. È esattamente quello che serviva.'];
  else [t, c] = ['Albero di famiglia', 'Sincero, caldo, un po’ storto. Quello che si ricorda da grandi.'];
  const f = []; if (p.gondola > 3) f.push(`${p.gondola} gondole: qui c’è l’acqua alta.`); if (m.st.puntale === 'sfera') f.push('La sfera in cima gira. Anche la testa agli ospiti.'); if (p.corno > 4) f.push('Con tutti quei cornetti, l’anno prossimo non può andare storto.'); if (p.fenicottero > 3) f.push('I fenicotteri si trovano benissimo.'); if (p.pizza > 3) f.push('Profuma di pizza.'); if (m.ghir.boa) f.push('Il boa di piume chiede il numero del camerino.'); if (m.gioco === 'discoteca') f.push('Il vicino di sotto ha chiamato per la musica, che era spenta.'); if (m.bulbi.has('candela')) f.push('Le candeline fanno la loro figura.'); if (m.famiglie.size && m.famiglie.size <= 2 && n > 30) f.push('Pochi colori, scelti bene.'); if (m.copertura < .6 && n >= 12) f.push('Dietro è rimasto spoglio, e il giro completo non perdona.'); if (m.luci > 700) f.push(`${m.luci} lucine: il contatore ha chiesto le ferie.`);
  return { t, c, f: f.slice(0, 2) };
}
const bianche = m => m.tinteLuci.size > 0 && [...m.tinteLuci].every(c => c === 'caldo' || c === 'freddo');
export const CLIENTI = [
  { id: 'ines', nome: 'Nonna Ines', dice: 'Come si faceva una volta: rosso, oro, pigne e arance. Le candeline, mi raccomando.', c: '#8a1f1f', prove: [['Almeno 12 tra pigne, arance e pan di zenzero', m => m.natura >= 12], ['Le candeline', m => m.bulbi.has('candela')], ['Nessuna follia', m => !m.folli && m.n > 20]] },
  { id: 'ottavia', nome: 'Contessa Ottavia', dice: 'Sobrietà, caro. Tre colori al massimo e luce bianca. Se lampeggia, svengo.', c: '#8d7340', prove: [['Eleganza almeno 75', m => m.elegante >= 75], ['Al massimo tre colori', m => m.famiglie.size <= 3 && m.n > 20], ['Solo luci bianche, senza lampeggi', m => bianche(m) && ['fisso', 'respiro', 'scintillio'].includes(m.gioco)]] },
  { id: 'walter', nome: 'Zio Walter', dice: 'Lo voglio che si veda dalla tangenziale. Metti tutto. E la palla che gira!', c: '#a3357c', prove: [['Pacchianeria almeno 80', m => m.pacchiano >= 80], ['Almeno 10 follie', m => m.folli >= 10], ['La sfera disco in cima', m => m.st.puntale === 'sfera']] },
  { id: 'pietro', nome: 'Pietro, 6 anni', dice: 'Con TUTTI i colori! E i dolci! E le luci che corrono!', c: '#2f6db0', prove: [['Almeno sei colori', m => m.famiglie.size >= 6], ['Almeno 12 dolci o pizze', m => m.dolci >= 12], ['Luci colorate in movimento', m => !bianche(m) && m.luci > 60 && !['fisso', 'respiro'].includes(m.gioco)]] },
  { id: 'livia', nome: 'Livia, architetta', dice: 'Due colori. Tutto distribuito. Niente che faccia sorridere.', c: '#4a5358', prove: [['Al massimo due colori', m => m.famiglie.size <= 2 && m.n >= 25], ['Addobbi su tutto il giro', m => m.copertura >= .8], ['Meno di 80 addobbi, nessuna follia', m => m.n < 80 && m.n >= 25 && !m.folli]] },
  { id: 'samantha', nome: 'Samantha del terzo piano', dice: 'Rosa. Piume. Brillantini. Poi ancora brillantini.', c: '#c03a72', prove: [['Albero rosa e boa di piume', m => m.st.albero === 'rosa' && m.ghir.boa > 0], ['Almeno 20 palline glitter o da discoteca', m => m.luccica >= 20], ['Almeno 400 lucine', m => m.luci >= 400]] },
];
