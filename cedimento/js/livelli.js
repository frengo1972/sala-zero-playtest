// Strumenti e incarichi. I costi sono punti di bilancio, non euro.
const n0 = v => Math.round(v).toLocaleString('it-IT');
export const STRUMENTI = {
  cariche: { nome: 'Cariche', mira: 'elemento', par: { nome: 'Dose', min: 30, max: 200, passo: 5, base: 110, u: '% del necessario' }, testo: 'Tocca pilastri, travi o cavi per piazzare le cariche. Partono in sequenza. Tocca di nuovo lo stesso punto per scegliere ciò che sta dietro.' },
  razzo:   { nome: 'Bazooka', mira: 'punto', par: { nome: 'Testata', min: 2, max: 60, passo: 1, base: 12, u: 'kg' }, costo: v => 2 + v * .3, testo: 'Tocca dove colpire. Il razzo parte da dove guardi.' },
  obice:   { nome: 'Obice', mira: 'punto', par: { nome: 'Colpi', min: 1, max: 12, passo: 1, base: 4, u: 'da 43 kg' }, costo: v => 3 + v * 4, testo: 'Una salva dall’alto attorno al punto scelto.' },
  sfera:   { nome: 'Sfera', mira: 'punto', par: { nome: 'Massa', min: 5, max: 400, passo: 5, base: 60, u: 't' }, costo: v => 4 + v * .1, testo: 'Una sfera d’acciaio a 30 metri al secondo.' },
  peso:    { nome: 'Peso', mira: 'punto', par: { nome: 'Carico', min: 100, max: 20000, passo: 100, base: 2000, u: 't' }, costo: v => 4 + v * .003, testo: 'Un blocco d’acciaio appoggiato dove tocchi.' },
  sisma:   { nome: 'Terremoto', par: { nome: 'Accelerazione', min: 5, max: 120, passo: 5, base: 40, u: '% di g' }, costo: v => 10 + v * 1.2, testo: 'Quattordici secondi di scossa su tutto il terreno.' },
  vento:   { nome: 'Vento', par: { nome: 'Velocità', min: 5, max: 110, passo: 1, base: 30, u: 'm/s' }, costo: v => 5 + v, testo: 'Vento di traverso. Resta acceso finché non lo riporti al minimo.' },
  piena:   { nome: 'Piena', ponte: true, par: { nome: 'Corrente', min: 1, max: 14, passo: .5, base: 6, u: 'm/s' }, costo: v => 8 + v * 3, testo: 'L’acqua sale di otto metri, spinge sulle pile e scava attorno alle fondazioni.' },
  fuoco:   { nome: 'Incendio', mira: 'punto', par: { nome: 'Raggio', min: 6, max: 40, passo: 1, base: 18, u: 'm' }, costo: v => 6 + v * .5, testo: 'Il calore toglie resistenza. Il tempo corre 120 volte più veloce.' }
};
export const costoCarica = kg => 1 + Math.sqrt(kg) * .55;
export const testoPar = (s, v) => `${n0(v) === '0' ? v : s.par.passo < 1 ? v.toLocaleString('it-IT') : n0(v)} ${s.par.u}`;

// meta: quota di energia potenziale da liberare. extra: vicini (danno massimo), sbalzo (metri oltre la pianta), colpi (applicazioni), auto (cadute).
export const LIVELLI = [
  { id: 'pisa', strumenti: ['cariche', 'razzo', 'sfera'], meta: .6, budget: 24, extra: { t: 'vicini', v: .05 }, testo: 'Falla cadere dal lato in cui già pende e lascia intatta la casa vicina.' },
  { id: 'pontdugard', strumenti: ['razzo', 'cariche', 'piena'], meta: .25, budget: 45, extra: { t: 'colpi', v: 2 }, testo: 'Le pile portano tutto. Bastano pochi blocchi nel posto giusto.' },
  { id: 'casabianca', strumenti: ['cariche', 'sisma', 'peso'], meta: .6, budget: 70, extra: { t: 'vicini', v: .1 }, testo: 'Muri vecchi di due secoli e un telaio nuovo. Salva le due ali.' },
  { id: 'flatiron', strumenti: ['cariche', 'sisma', 'obice'], meta: .7, budget: 85, extra: { t: 'vicini', v: .1 }, testo: 'Ventidue piani su una pianta a cuneo, tra due palazzi da non toccare.' },
  { id: 'liberta', strumenti: ['cariche', 'vento', 'sfera'], meta: .6, budget: 10, extra: { t: 'colpi', v: 1 }, testo: 'Conta solo la statua, non il piedistallo. Il pilone di ferro sta sotto la veste: tocca due volte.' },
  { id: 'towerbridge', strumenti: ['cariche', 'obice', 'sfera'], meta: .3, budget: 40, extra: { t: 'colpi', v: 1 }, testo: 'Dentro la muratura c’è acciaio. Una torre basta.' },
  { id: 'tacoma', strumenti: ['vento', 'cariche'], meta: .5, budget: 30, extra: { t: 'colpi', v: 1 }, testo: 'Nessun esplosivo: trova la velocità del vento che lo fa oscillare.' },
  { id: 'colosseo', strumenti: ['sisma', 'cariche', 'obice'], meta: .25, budget: 115, extra: { t: 'colpi', v: 1 }, testo: 'Archi e volte su ottanta assi. Un colpo solo non lo sente.' },
  { id: 'brooklyn', strumenti: ['cariche', 'razzo', 'peso'], meta: .4, budget: 35, extra: { t: 'colpi', v: 1 }, testo: 'Le torri di granito reggono lo schiacciamento, non la spinta di lato.' },
  { id: 'chrysler', strumenti: ['cariche', 'obice', 'sisma'], meta: .7, budget: 200, extra: { t: 'colpi', v: 1 }, testo: 'Ottantuno pilastri alla base. Non serve tagliarli tutti.' },
  { id: 'sansiro', strumenti: ['cariche', 'sisma', 'peso'], meta: .3, budget: 45, extra: { t: 'colpi', v: 1 }, testo: 'Le undici torri portano terzo anello e copertura.' },
  { id: 'mole', strumenti: ['cariche', 'sisma', 'peso'], meta: .6, budget: 35, extra: { t: 'colpi', v: 1 }, testo: 'La cupola di mattoni spinge in fuori. Falle mancare l’appoggio da un lato.' },
  { id: 'luisI', strumenti: ['cariche', 'peso', 'piena'], meta: .4, budget: 55, extra: { t: 'colpi', v: 2 }, testo: 'Un arco sottile in ferro porta due strade.' },
  { id: 'transamerica', strumenti: ['cariche', 'obice', 'fuoco'], meta: .6, budget: 100, extra: { t: 'colpi', v: 1 }, testo: 'Il baricentro è basso: il terremoto non è tra gli strumenti, e c’è un motivo.' },
  { id: 'eiffel', strumenti: ['cariche', 'sfera', 'vento'], meta: .5, budget: 50, extra: { t: 'colpi', v: 1 }, testo: 'Sedici correnti, quattro per piede. Scegli il lato della caduta.' },
  { id: 'goldengate', strumenti: ['cariche', 'peso', 'vento'], meta: .5, budget: 110, extra: { t: 'colpi', v: 1 }, testo: 'Due cavi da novanta centimetri. Il resto è appeso.' },
  { id: 'empire', strumenti: ['cariche', 'sisma', 'fuoco'], meta: .7, budget: 320, extra: { t: 'colpi', v: 1 }, testo: 'Una maglia di pilastri chiodati. Taglia abbastanza piani, e in ordine.' },
  { id: 'sydney', strumenti: ['cariche', 'peso', 'sfera'], meta: .3, budget: 60, extra: { t: 'colpi', v: 1 }, testo: 'Tutto il peso dell’arco passa da quattro cerniere.' },
  { id: 'taipei', strumenti: ['cariche', 'sisma', 'vento'], meta: .5, budget: 135, extra: { t: 'colpi', v: 1 }, testo: 'Otto megacolonne e una sfera che smorza le scosse.' },
  { id: 'sanpietro', strumenti: ['cariche', 'sisma', 'peso'], meta: .26, budget: 95, extra: { t: 'vicini', v: .1 }, testo: 'Il peso della cupola scende in quattro pilastri. Lascia intatto il colonnato.' },
  { id: 'millau', strumenti: ['cariche', 'vento', 'peso'], meta: .15, budget: 80, extra: { t: 'colpi', v: 1 }, testo: 'Sette pile sottili, altissime. L’impalcato continuo aiuta chi resta in piedi.' },
  { id: 'burj', strumenti: ['cariche', 'obice', 'vento'], meta: .6, budget: 80, extra: { t: 'colpi', v: 1 }, testo: 'Ottocentoventotto metri. Il nucleo da solo non basta a tenerlo su.' }
];
export const testoExtra = x => ({ vicini: 'Edifici vicini quasi intatti', colpi: x.v === 1 ? 'Una sola azione' : `Non più di ${x.v} azioni` })[x.t];
