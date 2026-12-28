import { Chess } from './vendor/chess.mjs';

export const nomi = { p: 'pedone', n: 'cavallo', b: 'alfiere', r: 'torre', q: 'donna', k: 're' };
const lettere = { N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' };
const centro = new Set(['d4', 'e4', 'd5', 'e5']);
export const pesi = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 20 };

export const uci = move => move.from + move.to + (move.promotion || '');
export const san = move => move.san
  .replace(/^[NBRQK]/, letter => lettere[letter])
  .replace(/=([NBRQK])/, (_, letter) => '=' + lettere[letter]);
export const decode = code => ({ from: code.slice(0, 2), to: code.slice(2, 4), promotion: code[4] });

export function leggiVariante(fen, codes, massimo = 5) {
  const scacchi = new Chess(fen);
  const mosse = [];
  for (const code of codes.slice(0, massimo)) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(code)) break;
    try {
      mosse.push(scacchi.move(decode(code)));
    } catch {
      break;
    }
  }
  return mosse;
}

export function punteggio(line) {
  if (!line) return null;
  if (line.kind === 'cp') return line.value;
  return line.value === 0 ? -10000 : Math.sign(line.value) * (10000 - Math.abs(line.value));
}

export function chance(line) {
  return 1 / (1 + Math.exp(-punteggio(line) / 270));
}

// Giudizio su una mossa di chiunque: best e actual sono visti da chi muove.
export function qualita(best, actual, migliore) {
  const loss = Math.max(0, chance(best) - chance(actual));
  const pedoni = best.kind === 'cp' && actual.kind === 'cp' ? Math.max(0, best.value - actual.value) / 100 : null;
  const costo = pedoni >= .1 ? 'costa circa ' + pedoni.toFixed(1).replace('.', ',') + (pedoni.toFixed(1) === '1.0' ? ' pedone' : ' pedoni')
    : actual.kind === 'mate' && actual.value <= 0 && best.kind === 'cp' ? 'permette il matto'
      : best.kind === 'mate' && best.value > 0 && actual.kind === 'cp' ? 'perde un matto' : '';
  const voce = (nome, simbolo, tone) => ({ nome, simbolo, tone, costo });
  if (migliore || punteggio(actual) >= punteggio(best)) return { ...voce('La migliore', '★', 'best'), costo: '' };
  if (best.kind === 'mate' && best.value === 1) return voce('Occasione mancata', '?', 'warn');
  if (loss < .025) return voce('Ottima', '!', 'good');
  if (loss < .075) return voce('Buona', '✓', 'good');
  if (loss < .15) return voce('Imprecisione', '?!', 'warn');
  return loss < .27 ? voce('Errore', '?', 'bad') : voce('Errore grave', '??', 'bad');
}

function descrivi(move) {
  if (move.san.startsWith('O-O')) return move.san.startsWith('O-O-O') ? 'Arrocca lungo' : 'Arrocca corto';
  const base = move.captured ? 'Cattura con ' : 'Muovi ';
  const fine = move.promotion ? ', promuovendo a ' + nomi[move.promotion] : '';
  return base + 'il pezzo in ' + move.from + ' fino a ' + move.to + fine;
}

export function consiglio(position, line) {
  const moves = leggiVariante(position, line.pv);
  const [prima, risposta, seguito] = moves;
  if (!prima) return null;
  let testo = descrivi(prima) + '.';
  if (prima.san.endsWith('#')) testo += ' È scacco matto.';
  else if (risposta && seguito?.captured) testo += ' Se arriva ' + san(risposta) + ', puoi catturare in ' + seguito.to + ' con ' + san(seguito) + '.';
  else if (prima.captured) testo += ' Così catturi un pezzo avversario in ' + prima.to + '.';
  else if (centro.has(prima.to)) testo += ' Questa mossa occupa una casa centrale.';
  else if (risposta) testo += ' Prova a prevedere la risposta ' + san(risposta) + '.';

  return { grade: 'Consiglio', tone: 'neutral', title: 'Prova ' + san(prima), text: testo, moves, label: 'Variante suggerita', arrow: prima };
}

export function commento(move, best, actual) {
  const ideale = leggiVariante(move.before, best.pv);
  const linea = leggiVariante(move.before, actual.pv);
  const risposta = linea[1];
  const seguito = linea[2];
  const loss = Math.max(0, chance(best) - chance(actual));
  const trovaMatto = actual.kind === 'mate' && actual.value > 0;
  let grade = 'Mossa solida';
  let tone = 'good';
  let title = san(move) + ' tiene la posizione';
  let testo = 'La valutazione di Stockfish rimane vicina alla migliore alternativa trovata.';
  if (move.san.endsWith('#')) {
    title = 'Hai dato scacco matto';
    testo = 'Il re avversario è sotto scacco e non ha alcuna mossa legale.';
    grade = 'Matto';
  } else if (best.kind === 'mate' && best.value === 1 && !move.san.endsWith('#') && ideale[0]) {
    grade = 'Occasione mancata';
    tone = 'warn';
    title = 'C’era matto in una mossa';
    testo = 'Con ' + san(ideale[0]) + ' davi scacco matto subito. Segui la variante sulla scacchiera.';
  } else if (loss >= .075) {
    tone = loss >= .15 ? 'bad' : 'warn';
    grade = loss >= .27 ? 'Errore grave' : loss >= .15 ? 'Errore' : 'Imprecisione';
    title = san(move) + ' lascia un’occasione al Nero';
    testo = ideale[0] ? descrivi(ideale[0]) + ' era una possibilità migliore.' : 'Con questa mossa la posizione peggiora.';
    if (risposta?.san.endsWith('#')) {
      title = 'Il Nero può dare matto';
      testo = san(risposta) + ' dà subito scacco matto. ' + testo;
    } else if (risposta?.captured && (!seguito?.captured || pesi[risposta.captured] > pesi[seguito.captured])) {
      testo = 'Con ' + san(risposta) + ', il Nero può catturare il pezzo in ' + risposta.to + '. ' + testo;
    } else if (risposta) {
      testo = 'Il Nero può rispondere con ' + san(risposta) + '. ' + testo;
    }
  } else if (trovaMatto) {
    title = 'Hai trovato una rete di matto';
    testo = 'Il motore vede matto in ' + actual.value + ' per il Bianco nella variante calcolata.';
  } else if (move.san.startsWith('O-O')) {
    title = 'Hai arroccato';
    testo = 'Il re lascia la colonna di partenza e la torre entra in gioco.';
  } else if (move.piece === 'p' && centro.has(move.to)) {
    title = 'Hai occupato il centro';
    testo = 'Il pedone controlla in diagonale le case davanti a sé. Guarda quali pezzi puoi sviluppare ora.';
  } else if (move.piece === 'n' && move.from.endsWith('1')) {
    title = 'Hai sviluppato il cavallo';
    testo = 'Il cavallo entra in gioco. Controlla da quali case può sostenere i tuoi pedoni o attaccare quelli avversari.';
  }
  const seguiti = [{ label: 'Che cosa succede dopo ' + san(move), moves: leggiVariante(move.before, actual.pv, 8) }];
  if (ideale[0] && uci(ideale[0]) !== uci(move)) {
    seguiti.push({ label: 'Con la mossa migliore, ' + san(ideale[0]), moves: leggiVariante(move.before, best.pv, 8) });
  }
  return { grade, tone, title, text: testo, loss, seguiti };
}

// Una mossa va rigiocata quando costa almeno un errore pieno o lascia sfuggire un matto immediato.
export const daRigiocare = note => note.tone === 'bad' || note.grade === 'Occasione mancata';

// Giudica un nuovo tentativo senza svelare la soluzione.
export function tentativo(move, best, actual) {
  const linea = leggiVariante(move.before, actual.pv);
  const risposta = linea[1];
  const loss = Math.max(0, chance(best) - chance(actual));
  const mattoMancato = best.kind === 'mate' && best.value === 1 && !move.san.endsWith('#');
  if (move.san.endsWith('#') || (loss < .075 && !mattoMancato)) {
    return { riuscito: true, grade: 'Risolto', tone: 'good', title: san(move) + ' risolve la posizione',
      text: move.san.endsWith('#') ? 'È scacco matto.' : 'Il motore la valuta vicina alla mossa migliore.',
      moves: linea, label: 'Possibile continuazione' };
  }
  let text = 'C’è ancora una mossa più forte.';
  if (mattoMancato) text = 'Puoi dare scacco matto in una mossa.';
  else if (risposta?.san.endsWith('#')) text = san(risposta) + ' dà subito scacco matto.';
  else if (risposta?.captured) text = 'Il Nero può rispondere con ' + san(risposta) + ' e catturare in ' + risposta.to + '.';
  else if (risposta) text = 'Il Nero può rispondere con ' + san(risposta) + ' e la tua posizione peggiora.';
  return { riuscito: false, grade: 'Riprova', tone: 'warn', title: san(move) + ' non basta', text,
    moves: linea, label: 'Che cosa può succedere' };
}
