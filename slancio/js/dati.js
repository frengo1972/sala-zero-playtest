// Poteri, guardaroba, obiettivi. Solo dati e conti: nessun disegno.
export const POTERI = {
  argano: { nome: 'Argano', testo: 'La fune si accorcia mentre oscilli. Lanci perfetti più veloci.', max: 3, icona: 'M12 3v5M6 21c0-5 12-5 12-9a6 4 0 0 0-12 0' },
  vela: { nome: 'Vela', testo: 'In planata perdi pochissima quota e vai più veloce.', max: 3, icona: 'M3 15C7 5 17 5 21 15c-3-3-6-3-9-1-3-2-6-2-9 1ZM12 14v7' },
  radente: { nome: 'Radente', testo: 'Sfiorare muri e torri ti dà una spinta e Slancio.', max: 3, icona: 'M4 4v16M9 18c0-7 3-11 11-12M15 5l5 1-2 5' },
  molla: { nome: 'Molla', testo: 'I teloni ti lanciano più in alto e valgono come un lancio perfetto.', max: 2, icona: 'M4 20h16M7 16l10-3L7 10l10-3M12 5V2' },
  eco: { nome: 'Eco', testo: 'Dopo un lancio perfetto agganci campane più lontane.', max: 3, icona: 'M5 9v6M9 6v12M13 8a6 6 0 0 1 0 8M17 5a11 11 0 0 1 0 14' },
  accordo: { nome: 'Accordo', testo: 'Una fila completa di note respinge la Quiete e dà Slancio.', max: 3, icona: 'M8 18V5l10-2v13M8 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM18 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z' },
  calamita: { nome: 'Calamita', testo: 'Le note vicine vengono da te.', max: 3, icona: 'M5 4v8a7 7 0 0 0 14 0V4h-5v8a2 2 0 0 1-4 0V4ZM5 8h5M14 8h5' },
  rintocco: { nome: 'Rintocco', testo: 'Ogni cinque campane una suona fortissimo e allontana la Quiete.', max: 3, icona: 'M12 3a6 6 0 0 1 6 6c0 5 2 6 2 8H4c0-2 2-3 2-8a6 6 0 0 1 6-6ZM10 20h4' },
  filo: { nome: 'Filo d’oro', testo: 'Il momento perfetto dura di più.', max: 3, icona: 'M4 20C4 10 20 14 20 4M4 20l4-1M20 4l-3 3' },
  soffio: { nome: 'Soffio', testo: 'Le prossime due cadute nelle nubi non ti costano nulla.', max: 3, icona: 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7' },
  contrattempo: { nome: 'Contrattempo', testo: 'Riagganciare subito dopo un lancio ti accelera.', max: 3, icona: 'M12 21a9 9 0 1 1 9-9M12 7v5l3 2M17 17h5M19.5 14.5v5' },
  cometa: { nome: 'Cometa', testo: 'Con lo Slancio al massimo la Quiete si ferma.', max: 1, icona: 'M15 9a4 4 0 1 1-6 5M3 21l6-7M4 14l5-1M10 20l2-5' },
};
export const SCIARPE = [
  { id: 'corallo', nome: 'Corallo', c: ['#fff1e0', '#ff4f6d'], costo: 0 }, { id: 'menta', nome: 'Menta', c: ['#d8fff0', '#12b89a'], costo: 150 }, { id: 'notte', nome: 'Mezzanotte', c: ['#8fa8ff', '#1f2a7a'], costo: 250 }, { id: 'api', nome: 'Ape', c: ['#ffd23f', '#2a2036'], righe: true, costo: 400 },
  { id: 'ghiaccio', nome: 'Ghiacciolo', c: ['#ffffff', '#4fc6ff'], righe: true, costo: 600 }, { id: 'brace', nome: 'Brace', c: ['#ffd76a', '#e0342f'], costo: 800 }, { id: 'uva', nome: 'Uva', c: ['#ffc4f2', '#7a3cf0'], costo: 1100 }, { id: 'gara', nome: 'Traguardo', c: ['#ffffff', '#1c1a2e'], righe: true, costo: 1500 } ];
export const SCIE = [
  { id: 'aria', nome: 'Aria', c: ['#ffffff', '#ffd0c0'], costo: 0 }, { id: 'mare', nome: 'Marea', c: ['#8ff5ff', '#2f6fe0'], costo: 300 }, { id: 'lampone', nome: 'Lampone', c: ['#ffd0e8', '#ff2f7a'], costo: 500 }, { id: 'lime', nome: 'Lime', c: ['#f4ffb0', '#6fe02f'], costo: 700 }, { id: 'prisma', nome: 'Prisma', c: ['#ffffff', '#ffffff'], arcobaleno: true, costo: 1600 } ];
export const TIMBRI = [
  { id: 'bronzo', nome: 'Bronzo', costo: 0 }, { id: 'vetro', nome: 'Vetro', costo: 200 }, { id: 'legno', nome: 'Kalimba', costo: 450 }, { id: 'neon', nome: 'Sintetizzatore', costo: 750 }, { id: 'coro', nome: 'Coro', costo: 1200 } ];
// v: valore preso dalla partita; tot: si somma tra le partite
export const OBIETTIVI = [
  { id: 'p5', testo: 'Fai 5 lanci perfetti in una partita', v: r => r.perfetti, n: 5, premio: 60 }, { id: 'm800', testo: 'Vola per 800 metri', v: r => r.metri, n: 800, premio: 60 }, { id: 'n60', testo: 'Raccogli 60 note in una partita', v: r => r.note, n: 60, premio: 60 },
  { id: 's3', testo: 'Fai 3 lanci perfetti di fila', v: r => r.serieMax, n: 3, premio: 80 }, { id: 'q2', testo: 'Raggiungi i Giardini', v: r => r.quartiere, n: 1, premio: 80 }, { id: 'c80', testo: 'Suona 80 campane in tutto', v: r => r.campane, n: 80, tot: true, premio: 100 },
  { id: 'sf5', testo: 'Sfiora 5 torri o muri in una partita', v: r => r.sfiorati, n: 5, premio: 100 }, { id: 'pl', testo: 'Plana per 25 secondi in tutto', v: r => r.planato, n: 25, tot: true, premio: 100 }, { id: 'x5', testo: 'Porta lo Slancio a ×5', v: r => r.slancioMax + 1, n: 5, premio: 100 },
  { id: 'q3', testo: 'Raggiungi il Cantiere', v: r => r.quartiere, n: 2, premio: 120 }, { id: 'cad0', testo: 'Vola 1000 metri senza cadere nelle nubi', v: r => r.pulito, n: 1000, premio: 140 }, { id: 'cavi', testo: 'Scivola su 8 cavi in tutto', v: r => r.cavi, n: 8, tot: true, premio: 120 },
  { id: 'n200', testo: 'Raccogli 200 note in una partita', v: r => r.note, n: 200, premio: 160 }, { id: 'x8', testo: 'Porta lo Slancio al massimo, ×8', v: r => r.slancioMax + 1, n: 8, premio: 180 }, { id: 'q4', testo: 'Raggiungi le Luminarie', v: r => r.quartiere, n: 3, premio: 180 },
  { id: 's8', testo: 'Fai 8 lanci perfetti di fila', v: r => r.serieMax, n: 8, premio: 200 }, { id: 'rara', testo: 'Suona 10 campane rare in tutto', v: r => r.rare, n: 10, tot: true, premio: 200 }, { id: 'q5', testo: 'Raggiungi l’Aurora', v: r => r.quartiere, n: 4, premio: 240 },
  { id: 'gc', testo: 'Suona la Grande Campana', v: r => r.vinto, n: 1, premio: 400 }, { id: 's15', testo: 'Fai 15 lanci perfetti di fila', v: r => r.serieMax, n: 15, premio: 400 }, { id: 'm8', testo: 'Vola per 8 chilometri', v: r => r.metri, n: 8000, premio: 600 } ];
export const attivi = d => OBIETTIVI.filter(o => !d.fatti.includes(o.id)).slice(0, 3);
// aggiorna i progressi a fine partita e restituisce gli obiettivi appena raggiunti
export function valuta(d, r) { const nuovi = []; for (const o of attivi(d)) { const x = o.v(r); d.avanti[o.id] = o.tot ? (d.avanti[o.id] || 0) + x : Math.max(d.avanti[o.id] || 0, x); if (d.avanti[o.id] >= o.n) { d.fatti.push(o.id); d.borsa += o.premio; delete d.avanti[o.id]; nuovi.push(o); } } return nuovi; }
export function pesca(ha, caso) { const p = Object.keys(POTERI).filter(k => (ha[k] || 0) < POTERI[k].max), o = []; while (o.length < 3 && p.length) o.push(p.splice(caso() * p.length | 0, 1)[0]); return o; }
