import { leggiVariante, pesi } from './coach.mjs';

const GIORNO = 864e5;
const LIMITE = 80;
const PARTITE = 200;
// Giorni di attesa dopo la prima e la seconda soluzione pulita. La terza segna la posizione come imparata.
const ATTESE = [1, 3];
export const PASSI = ATTESE.length + 1;

export const temi = {
  matto: { nome: 'Matti mancati', guida: 'traversa', indizio: 'Puoi arrivare al matto. Cerca prima gli scacchi e guarda quali case restano al re nero.' },
  re: { nome: 'Sicurezza del re', guida: 'metodo', indizio: 'Il tuo re è in pericolo. Cerca lo scacco più forte del Nero e trova come impedirlo.' },
  indifesi: { nome: 'Pezzi indifesi', guida: 'indifesi', indizio: 'Il Nero minaccia di guadagnare materiale. Controlla quali tuoi pezzi sono attaccati e chi li difende.' },
  catture: { nome: 'Catture mancate', guida: 'indifesi', indizio: 'C’è una cattura buona. Guarda quali pezzi neri sono attaccati e poco difesi.' },
  scelta: { nome: 'Scelta della mossa', guida: 'metodo', indizio: 'Cerca una mossa che crei una minaccia o migliori il tuo pezzo meno attivo.' },
};

export function tema(fen, best, actual) {
  const [ideale] = leggiVariante(fen, best.pv);
  const [, risposta, seguito] = leggiVariante(fen, actual.pv);
  if (best.kind === 'mate' && best.value > 0) return 'matto';
  if (actual.kind === 'mate' && actual.value <= 0) return 're';
  if (risposta?.captured && (!seguito?.captured || pesi[risposta.captured] > pesi[seguito.captured])) return 'indifesi';
  if (ideale?.captured) return 'catture';
  return 'scelta';
}

const oggetto = valore => valore && typeof valore === 'object' && !Array.isArray(valore) ? valore : {};
const numero = Number.isFinite;
const testo = (valore, massimo) => typeof valore === 'string' && valore.length <= massimo;

function errore(item) {
  if (!item || !testo(item.fen, 100) || !testo(item.san, 12) || !Object.hasOwn(temi, item.tema) || !Array.isArray(item.linea?.pv)
    || !['cp', 'mate'].includes(item.linea.kind) || ![item.linea.value, item.creato, item.prossima, item.passo].every(numero)) return null;
  const pv = item.linea.pv.filter(code => testo(code, 5)).slice(0, 5);
  if (!leggiValida(item.fen, pv)) return null;
  return { fen: item.fen, san: item.san, tema: item.tema, linea: { kind: item.linea.kind, value: item.linea.value, pv },
    creato: item.creato, prossima: item.prossima, passo: Math.min(PASSI, Math.max(0, Math.round(item.passo))), t: numero(item.t) ? item.t : item.creato };
}
function leggiValida(fen, pv) {
  try { return leggiVariante(fen, pv).length > 0; } catch { return false; }
}
function partita(item) {
  if (!item || !testo(item.id, 40) || !['v', 'p', 'n'].includes(item.esito) || ![item.t, item.mosse, item.errori].every(numero)) return null;
  return { id: item.id, t: item.t, esito: item.esito, livello: testo(item.livello, 10) ? item.livello : '', mosse: item.mosse, errori: item.errori };
}
// Accetta solo ciò che ha la forma giusta: i dati possono arrivare da un altro dispositivo o da una versione precedente.
function sana(dati) {
  const { errori, partite, guide, azzerato } = oggetto(dati);
  return {
    errori: (Array.isArray(errori) ? errori : []).map(errore).filter(Boolean),
    partite: (Array.isArray(partite) ? partite : []).map(partita).filter(Boolean),
    guide: Object.fromEntries(Object.entries(oggetto(guide)).filter(([id, t]) => /^[a-z]{2,20}$/.test(id) && numero(t)).slice(0, 100)),
    azzerato: numero(azzerato) ? azzerato : 0,
  };
}
const pota = lista => {
  while (lista.length > LIMITE) {
    const imparato = lista.findIndex(item => item.passo >= PASSI);
    lista.splice(Math.max(0, imparato), 1);
  }
  return lista;
};

// Errori da rigiocare con intervalli crescenti, partite finite e guide completate. Stanno nell'archivio del browser;
// con il conto Sala Zero si uniscono a quelli degli altri dispositivi.
export class Errori {
  constructor(archivio, ora = Date.now) {
    this.archivio = archivio;
    this.ora = ora;
    Object.assign(archivio.dati, sana(archivio.dati));
  }

  get dati() { return this.archivio.dati; }
  get tutti() { return this.dati.errori; }
  get aperti() { return this.tutti.filter(item => item.passo < PASSI); }
  get coda() {
    const ora = this.ora();
    return this.aperti.filter(item => item.prossima <= ora).sort((a, b) => a.prossima - b.prossima);
  }
  get prossimoRipasso() { return Math.min(...this.aperti.map(item => item.prossima)); }

  aggiungi(move, best, actual) {
    const ora = this.ora();
    this.dati.errori = pota([...this.tutti.filter(item => item.fen !== move.before), {
      fen: move.before, san: move.san, tema: tema(move.before, best, actual),
      linea: { kind: best.kind, value: best.value, pv: best.pv.slice(0, 5) },
      creato: ora, prossima: ora, passo: 0, t: ora,
    }]);
    return this.archivio.scrivi();
  }

  risolto(item, pulito) {
    const ora = this.ora();
    item.passo = pulito ? item.passo + 1 : 0;
    item.prossima = ora + (ATTESE[item.passo - 1] ?? 1) * GIORNO;
    item.t = ora;
    this.archivio.scrivi();
  }

  salta(item) {
    item.prossima = item.t = this.ora();
    this.archivio.scrivi();
  }

  finita(item) {
    this.dati.partite = [...this.dati.partite.filter(altra => altra.id !== item.id), { ...item, t: this.ora() }].slice(-PARTITE);
    this.archivio.scrivi();
  }

  imparata(id) {
    this.dati.guide[id] = this.ora();
    this.archivio.scrivi();
  }

  cancella() {
    Object.assign(this.dati, { errori: [], partite: [], guide: {}, azzerato: this.ora() });
    this.archivio.scrivi();
  }

  daSalvare() {
    const { errori, partite, guide, azzerato } = this.dati;
    return { v: 1, errori, partite, guide, azzerato };
  }

  // Vince la versione più recente di ogni voce. Una cancellazione vale per tutto ciò che esisteva prima, su ogni dispositivo.
  // Gli oggetti già presenti si aggiornano sul posto, così la posizione che si sta rigiocando resta valida.
  unisci(altro) {
    if (oggetto(altro).v !== 1) return false;
    const nuovi = sana(altro);
    const dati = this.dati;
    dati.azzerato = Math.max(dati.azzerato, nuovi.azzerato);
    const errori = new Map(dati.errori.map(item => [item.fen, item]));
    for (const item of nuovi.errori) {
      const mio = errori.get(item.fen);
      if (!mio) errori.set(item.fen, item);
      else if (item.t > mio.t) Object.assign(mio, item);
    }
    dati.errori = pota([...errori.values()].filter(item => item.creato > dati.azzerato).sort((a, b) => a.creato - b.creato));
    const partite = new Map(dati.partite.map(item => [item.id, item]));
    for (const item of nuovi.partite) if (!(partite.get(item.id)?.t >= item.t)) partite.set(item.id, item);
    dati.partite = [...partite.values()].filter(item => item.t > dati.azzerato).sort((a, b) => a.t - b.t).slice(-PARTITE);
    for (const [id, t] of Object.entries(nuovi.guide)) dati.guide[id] = Math.max(dati.guide[id] ?? 0, t);
    for (const id of Object.keys(dati.guide)) if (dati.guide[id] <= dati.azzerato) delete dati.guide[id];
    this.archivio.scrivi(false);
    return true;
  }

  riepilogo() {
    return Object.entries(temi).map(([id, { nome }]) => {
      const gruppo = this.tutti.filter(item => item.tema === id);
      const imparati = gruppo.filter(item => item.passo >= PASSI).length;
      return { nome, totale: gruppo.length, imparati, aperti: gruppo.length - imparati };
    }).filter(riga => riga.totale).sort((a, b) => b.aperti - a.aperti);
  }
}
