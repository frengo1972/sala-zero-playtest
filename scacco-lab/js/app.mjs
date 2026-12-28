import { Chess } from './vendor/chess.mjs';
import { Motore } from './motore.mjs';
import { disegnaGrafico, passoGrafico, Revisione, valutazione } from './revisione.mjs';
import { confronto, etichettaMossa } from './pannello-revisione.mjs';
import { commento, consiglio, daRigiocare, decode, nomi, punteggio, qualita, san, tentativo, uci } from './coach.mjs';
import { Errori, PASSI, tema, temi } from './errori.mjs';
import { gruppi, guida, guide } from './guide.mjs';
import { CONTO, collegaConto } from './pagina-conto.mjs';
import { piano } from './piano.mjs';
import { archivio } from './motore/salva.js';

const $ = id => document.getElementById(id);
const files = 'abcdefgh';
// Le immagini dei pezzi si caricano una volta e si spostano da una casella all'altra: ricrearle a ogni mossa le faceva sparire per un attimo.
const pieces = new Map([...'wb'].flatMap(color => [...'KQRBNP'].map(type => [color + type, [pieceImage(color + type)]])));

function pieceImage(code) {
  return Object.assign(new Image(), { src: 'pezzi/' + code + '.svg', alt: '', decoding: 'sync' });
}
const DEPTH = 12;
const livelli = {
  guided: { depth: 5, candidates: 6, gap: 215 },
  club: { depth: 9, candidates: 3, gap: 55 },
  expert: { depth: 13, candidates: 1, gap: 0 },
};
const apertura = {
  grade: 'Prima mossa', tone: 'neutral', title: 'Controlla il centro',
  text: 'Prova a muovere il pedone in e2 fino a e4. Aprirai una diagonale all’alfiere e controllerai due case centrali.',
};
const riproduzione = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let engine;
let generation = 0;
let chess;
let start;
let mode = 'game';
let selected;
let focusSquare = 'e2';
let dragged;
let view = 0;
let explore = null;
let messages;
let scores;
let qualities; // giudizio per ogni semimossa, anche del Nero
let lineButtons = [];
let lineTimer = 0;
let feedback;
let pendingMove;
let busy;
let voice = false;
let engineState = 'loading';
let solved = false;
let review = null;
const salvataggio = archivio('scacco-lab-v1', { errori: [], partita: null, ramo: null, barra: true });
let cloud = null;
// Errori, partite finite e guide passano anche dal conto; la partita in corso resta sul dispositivo.
const errori = new Errori({
  dati: salvataggio.dati,
  scrivi(remoto = true) {
    const ok = salvataggio.scrivi();
    if (remoto) cloud?.cambiato();
    return ok;
  },
});
let current = null; // errore che si sta rigiocando
let assisted = false; // indizi usati o tentativi falliti sulla posizione corrente
let clues = 0;
let lesson = 0;
let step = 0; // passo della guida; dopo l'ultimo c'è la prova
let gameId = '';

function engineStatus(state, label) {
  engineState = state;
  $('engine-status').textContent = label;
  $('engine-status').dataset.state = state;
}

function speech(text) {
  if (!riproduzione) return;
  const italian = speechSynthesis.getVoices().filter(option => /^it(-|$)/i.test(option.lang) && option.localService);
  const preferred = italian.find(option => option.default) || italian[0];
  const utterance = new SpeechSynthesisUtterance(text.replace(/\b([a-h])([1-8])\b/gi, '$1 $2'));
  utterance.lang = 'it-IT';
  if (!preferred) {
    $('voice').textContent = 'Voce italiana assente';
    return;
  }
  utterance.voice = preferred;
  utterance.rate = .94;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}

function showFeedback(item, speak = false) {
  feedback = item;
  $('grade').textContent = item.grade;
  $('grade').dataset.tone = item.tone;
  $('feedback-title').textContent = item.title;
  $('feedback-text').textContent = item.text;
  $('saved-note').hidden = !item.saved;
  $('open-guide').hidden = !item.guida;
  if (item.guida) $('open-guide').textContent = 'Leggi la guida: ' + guida(item.guida).titolo;
  $('feedback-text').hidden = !item.text;
  $('feedback-list').hidden = !item.punti;
  $('feedback-list').replaceChildren(...(item.punti ?? []).map((point, index, all) => {
    const row = document.createElement('li');
    const button = document.createElement('button');
    row.append(point.testo);
    button.type = 'button';
    button.textContent = 'Guida: ' + guida(point.guida).titolo;
    button.addEventListener('click', () => openGuide(point.guida));
    if (all.findIndex(other => other.guida === point.guida) === index) row.append(button);
    return row;
  }));
  const lines = item.seguiti ?? (item.moves?.length ? [{ label: item.label || 'Variante del motore', moves: item.moves }] : []);
  stopLine();
  lineButtons = [];
  $('variation').hidden = !lines.length;
  $('variation').replaceChildren(...lines.map(({ label, moves }) => {
    const box = document.createElement('div');
    const head = document.createElement('div');
    const name = document.createElement('span');
    const watch = document.createElement('button');
    const list = document.createElement('div');
    box.className = 'line';
    head.className = 'line-head';
    list.className = 'line-moves';
    name.textContent = label;
    watch.type = 'button';
    watch.className = 'watch';
    watch.textContent = 'Guarda';
    watch.setAttribute('aria-label', 'Guarda sulla scacchiera: ' + label);
    watch.addEventListener('click', () => watchLine(moves));
    head.append(name, watch);
    list.append(...moves.map(move => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = san(move);
      button.title = 'Mostra la variante fino a ' + san(move);
      button.addEventListener('click', () => showLine(move));
      lineButtons.push([button, move]);
      return button;
    }));
    box.append(head, list);
    return box;
  }));
  const { giudizio } = item;
  $('verdict').hidden = !giudizio;
  $('grade').hidden = Boolean(giudizio);
  if (giudizio) {
    $('verdict').dataset.tone = giudizio.tone;
    $('verdict').textContent = giudizio.simbolo + ' ' + giudizio.nome + (giudizio.costo ? ' · ' + giudizio.costo : '');
  }
  if (speak && voice) speech(spoken(item));
}

function stopLine() {
  clearTimeout(lineTimer);
  lineTimer = 0;
}

function showLine(move) {
  if (busy) return;
  stopLine();
  explore = move;
  selected = null;
  render();
}

// Fa scorrere la variante sulla scacchiera, una mossa alla volta. Qualunque altro comando la ferma.
function watchLine(moves) {
  if (busy) return;
  stopLine();
  $('board').scrollIntoView({ block: 'nearest' });
  const next = index => {
    explore = moves[index];
    selected = null;
    render();
    lineTimer = index + 1 < moves.length ? setTimeout(() => next(index + 1), 1200) : 0;
  };
  next(0);
}

const spoken = item => item.punti ? item.punti.map(point => point.testo).join(' ') : item.text;

function displayArrows(moves) {
  const x = square => (files.indexOf(square[0]) + .5) * 12.5;
  const y = square => (8.5 - Number(square[1])) * 12.5;
  $('arrows').replaceChildren(...moves.map(([from, to]) => {
    const length = Math.hypot(x(to) - x(from), y(to) - y(from));
    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const neck = length - 5.4;
    arrow.setAttribute('d', `M2 -1.1H${neck}V-3L${length - .6} 0L${neck} 3V1.1H2Z`);
    arrow.setAttribute('transform', `translate(${x(from)} ${y(from)}) rotate(${Math.atan2(y(to) - y(from), x(to) - x(from)) * 180 / Math.PI})`);
    return arrow;
  }));
}

function ply() { return chess.history().length; }

function canPlay() {
  return !(mode === 'errors' && !current) && !(mode === 'guide' && step < guide[lesson].passi.length) && !review?.active && view === ply() && !explore && !busy && !chess.isGameOver() && !solved && chess.turn() === 'w';
}

function renderBoard(history) {
  const board = $('board');
  const hadFocus = board.contains(document.activeElement);
  const last = explore || history[view - 1];
  const position = explore || view < history.length ? new Chess(last?.after || start) : chess;
  const legal = selected && canPlay() ? chess.moves({ square: selected, verbose: true }) : [];
  const checked = position.isCheck() ? position.findPiece({ type: 'k', color: position.turn() })[0] : null;
  const live = !review?.active && !explore && view === history.length;
  const marks = live ? feedback?.case ?? [] : [];
  const badge = explore ? null : qualities.get(view);
  const rows = [];
  const used = {};
  for (let rank = 8; rank >= 1; rank--) {
    const row = document.createElement('div');
    row.className = 'rank';
    row.setAttribute('role', 'row');
    for (let column = 0; column < files.length; column++) {
      const square = files[column] + rank;
      const piece = position.get(square);
      const target = legal.find(move => move.to === square);
      const cell = document.createElement('div');
      cell.setAttribute('role', 'gridcell');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'square';
      button.dataset.square = square;
      button.tabIndex = focusSquare === square ? 0 : -1;
      button.classList.toggle('dark-square', (column + rank) % 2 === 1);
      button.classList.toggle('last', last?.from === square || last?.to === square);
      button.classList.toggle('selected', selected === square);
      button.classList.toggle('target', Boolean(target));
      button.classList.toggle('capture', Boolean(target?.captured));
      button.classList.toggle('check', checked === square);
      button.classList.toggle('mark', marks.includes(square));
      const pieceLabel = piece ? nomi[piece.type] + (piece.color === 'w' ? ' bianco' : ' nero') : 'vuota';
      button.setAttribute('aria-label', [square, pieceLabel, target && 'mossa legale', marks.includes(square) && 'evidenziata'].filter(Boolean).join(', '));
      if (rank === 1) button.append(coordinate(files[column], 'file'));
      if (column === 0) button.append(coordinate(rank, 'rank-label'));
      if (piece) {
        const code = piece.color + piece.type.toUpperCase();
        const pool = pieces.get(code);
        const index = used[code] = (used[code] ?? -1) + 1;
        const image = pool[index] ??= pieceImage(code);
        image.draggable = piece.color === 'w' && canPlay();
        button.append(image);
      }
      if (badge && last?.to === square) {
        const sign = document.createElement('span');
        sign.className = 'badge';
        sign.dataset.tone = badge.tone;
        sign.setAttribute('aria-hidden', 'true');
        sign.textContent = badge.simbolo;
        button.append(sign);
      }
      cell.append(button);
      row.append(cell);
    }
    rows.push(row);
  }
  board.replaceChildren(...rows);
  if (hadFocus) board.querySelector('[data-square="' + focusSquare + '"]')?.focus({ preventScroll: true });
  displayArrows(!live ? [] : feedback?.frecce ?? (feedback?.arrow ? [[feedback.arrow.from, feedback.arrow.to]] : []));
}

function coordinate(text, direction) {
  const label = document.createElement('span');
  label.className = 'coord ' + direction;
  label.setAttribute('aria-hidden', 'true');
  label.textContent = text;
  return label;
}

function status() {
  if (review?.active) return explore ? 'Variante del motore' : 'Analisi partita';
  if (explore) return 'Variante del coach';
  if (view < ply()) return 'Revisione partita';
  if (mode === 'errors' && !current) return 'Nessuna posizione';
  if (solved) return 'Risolto';
  if (mode === 'guide' && step < guide[lesson].passi.length) return 'Osserva';
  if (chess.isCheckmate()) return chess.turn() === 'b' ? 'Hai vinto' : 'Vince il Nero';
  if (chess.isStalemate()) return 'Patta per stallo';
  if (chess.isDraw()) return 'Patta';
  if (busy) return chess.turn() === 'b' && mode === 'game' ? 'Analisi e risposta' : 'Analisi in corso';
  if (chess.turn() === 'b' && engineState === 'error') return 'Motore non disponibile';
  return chess.isCheck() ? 'Sei sotto scacco' : 'Tocca a te';
}

function render() {
  const history = chess.history({ verbose: true });
  renderBoard(history);
  $('turn').textContent = status();
  renderMoves(history);
  const score = explore ? null : (review?.active ? review.scores : scores).get(view);
  const evalBar = document.querySelector('.evaluation');
  updateEvaluation(evalBar, score);
  const bar = salvataggio.dati.barra !== false && mode !== 'guide';
  document.querySelector('.workspace').classList.toggle('no-bar', !bar);
  $('lead').hidden = !bar;
  $('bar-toggle').hidden = mode === 'guide';
  $('bar-toggle').textContent = bar ? 'Nascondi vantaggio' : 'Mostra vantaggio';
  for (const [button, move] of lineButtons) button.setAttribute('aria-pressed', String(explore === move));
  $('hint').disabled = busy || (!explore && !canPlay() && engineState !== 'error');
  $('hint').textContent = explore ? mode === 'game' ? 'Torna alla partita' : 'Torna alla posizione' : engineState === 'error' && mode === 'game' ? 'Riprova motore' : mode === 'game' ? 'Mostra mossa' : clues ? 'Mostra soluzione' : 'Dammi un indizio';
  const assessed = [...messages.entries()].filter(([step, item]) => history[step - 1]?.color === 'w' && typeof item.loss === 'number');
  const mistakes = assessed.filter(([, item]) => item.tone === 'bad').length;
  $('session-stats').hidden = !assessed.length;
  $('session-stats').textContent = assessed.length + (assessed.length === 1 ? ' mossa analizzata · ' : ' mosse analizzate · ')
    + mistakes + (mistakes === 1 ? ' errore' : ' errori');
  const reviewing = Boolean(review?.active);
  document.querySelector('.workspace').classList.toggle('reviewing', reviewing);
  $('review-toggle').hidden = mode !== 'game';
  $('review-toggle').disabled = !history.length || busy;
  $('review-toggle').setAttribute('aria-pressed', String(reviewing));
  $('review-toggle').textContent = reviewing ? 'Chiudi analisi' : 'Analizza partita';
  $('review-panel').hidden = !reviewing;
  $('review-chart').hidden = !reviewing;
  $('coach-panel').hidden = reviewing;
  $('reset').hidden = reviewing || mode === 'guide' || (mode === 'errors' && (!current || (!solved && errori.coda.length < 2)));
  if (mode === 'errors') $('reset').textContent = !solved ? 'Salta' : errori.coda.length ? 'Prossimo errore' : 'Fine ripasso';
  $('reset').className = mode === 'errors' && solved ? 'primary' : 'quiet';
  const reading = mode === 'guide' && step < guide[lesson].passi.length;
  $('hint').hidden = !explore && (reading || (mode !== 'game' && solved) || (mode === 'errors' && !current));
  $('plan').hidden = mode !== 'game' || Boolean(explore);
  $('plan').disabled = !canPlay();
  $('guide-next').hidden = mode !== 'guide' || Boolean(explore) || !(reading || solved);
  $('guide-next').textContent = reading ? step + 1 < guide[lesson].passi.length ? 'Avanti' : 'Prova tu' : lesson + 1 < guide.length ? 'Prossima guida' : 'Torna alla prima guida';
  $('guide-prev').hidden = mode !== 'guide' || Boolean(explore) || !step;
  $('guide-panel').hidden = mode !== 'guide';
  renderGuides();
  const answer = mode === 'game' && !explore && view % 2 === 0 ? qualities.get(view) : null;
  $('answer').hidden = !answer;
  if (answer) $('answer').textContent = 'Il Nero ha risposto ' + san(history[view - 1]) + ': ' + answer.nome.toLowerCase() + (answer.costo ? ', ' + answer.costo : '') + '.';
  $('retry-move').hidden = mode !== 'game' || reviewing || !feedback?.giudizio;
  $('retry-move').disabled = busy;
  $('branch-back').hidden = mode !== 'game' || reviewing || !salvataggio.dati.ramo;
  $('undo').hidden = reviewing || mode !== 'game';
  $('history-panel').hidden = mode !== 'game';
  $('errors-panel').hidden = mode !== 'errors';
  renderErrors();
  $('undo').disabled = !history.length || busy;
  $('export').disabled = !history.length;
  $('first').disabled = view === 0 && !explore || busy;
  $('prev').disabled = view === 0 && !explore || busy;
  $('next').disabled = view >= history.length && !explore || busy;
  $('last').disabled = view >= history.length && !explore || busy;
  $('reset').disabled = mode === 'errors' && busy;
  if (reviewing) {
    updateChart();
    updateComparison();
  }
}

function renderErrors() {
  const due = errori.coda.length;
  $('errors-count').hidden = !due;
  $('errors-count').textContent = due;
  $('mode-errors').setAttribute('aria-label', 'Errori' + (due ? ', ' + due + ' da rigiocare' : ''));
  $('to-errors').hidden = mode !== 'game' || !chess.isGameOver() || !due;
  $('to-errors').textContent = due === 1 ? 'Rigioca 1 errore' : 'Rigioca ' + due + ' errori';
  if (mode !== 'errors') return;
  $('errors-clear').hidden = !errori.tutti.length && !errori.dati.partite.length;
  $('errors-summary').textContent = due ? due + (due === 1 ? ' posizione da rigiocare oggi.' : ' posizioni da rigiocare oggi.')
    : 'Nessuna posizione da rigiocare oggi.';
  const { partite } = errori.dati;
  $('games-summary').hidden = !partite.length;
  if (partite.length) {
    const recent = partite.slice(-10);
    const average = (recent.reduce((sum, game) => sum + game.errori, 0) / recent.length).toFixed(1).replace('.', ',');
    $('games-summary').textContent = 'Partite finite: ' + partite.length + ' · vinte: ' + partite.filter(game => game.esito === 'v').length
      + ' · errori a partita nelle ultime ' + recent.length + ': ' + average + '.';
  }
  $('errors-themes').replaceChildren(...errori.riepilogo().map(row => {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    const count = document.createElement('span');
    name.textContent = row.nome;
    count.textContent = row.aperti + ' da imparare · ' + row.imparati + (row.imparati === 1 ? ' imparato' : ' imparati');
    item.append(name, count);
    return item;
  }));
}

function renderGuides() {
  if (mode !== 'guide') return;
  const { guide: done } = errori.dati;
  $('guide-progress').textContent = guide.filter(item => done[item.id]).length + ' di ' + guide.length + ' completate';
  $('guide-list').replaceChildren(...gruppi.map((title, group) => {
    const box = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = title;
    box.append(heading, ...guide.filter(item => item.gruppo === group).map(item => {
      const button = document.createElement('button');
      const mark = document.createElement('span');
      button.type = 'button';
      button.className = 'guide-item';
      if (guide[lesson] === item) button.setAttribute('aria-current', 'true');
      mark.textContent = done[item.id] ? 'Completata' : '';
      button.append(item.titolo, mark);
      button.addEventListener('click', () => openGuide(item.id));
      return button;
    }));
    return box;
  }));
}

function openGuide(id) {
  if (busy && mode !== 'game') return;
  mode = 'guide';
  lesson = guide.findIndex(item => item.id === id);
  step = 0;
  reset(true);
  document.querySelector('.playing').scrollIntoView({ block: 'nearest' });
}

function guideFeedback() {
  const item = guide[lesson];
  const total = item.passi.length;
  if (step < total) {
    const { testo, frecce, case: squares } = item.passi[step];
    return { grade: 'Guida · passo ' + (step + 1) + ' di ' + total, tone: 'neutral', title: item.titolo, text: testo, frecce, case: squares };
  }
  return { grade: 'Prova tu', tone: 'neutral', title: item.prova.obiettivo, text: 'Muove il Bianco: fai la mossa sulla scacchiera.' };
}

function day(time) {
  const midnight = value => new Date(value).setHours(0, 0, 0, 0);
  const distance = Math.round((midnight(time) - midnight(Date.now())) / 864e5);
  if (distance <= 0) return 'più tardi oggi';
  return distance === 1 ? 'domani' : 'il ' + new Date(time).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
}

function errorFeedback() {
  if (current) {
    const played = san({ san: current.san });
    return { grade: 'Obiettivo', tone: 'neutral', title: 'Trova una mossa migliore',
      text: 'In partita avevi giocato ' + played + '. Muove il Bianco: cerca di meglio.' };
  }
  if (errori.aperti.length) {
    return { grade: 'Obiettivo', tone: 'good', title: 'Per ora hai finito',
      text: 'Il prossimo ripasso è ' + day(errori.prossimoRipasso) + '.' };
  }
  return errori.tutti.length
    ? { grade: 'Obiettivo', tone: 'good', title: 'Hai imparato tutti i tuoi errori', text: 'Gioca una nuova partita per trovarne altri.' }
    : { grade: 'Obiettivo', tone: 'neutral', title: 'Qui arrivano i tuoi errori',
      text: 'Gioca una partita di allenamento. Quando sbagli, la posizione si salva qui e puoi rigiocarla.' };
}

function renderMoves(history) {
  const container = $('moves');
  const scroll = container.scrollTop;
  const focused = container.contains(document.activeElement) ? document.activeElement.dataset.ply : null;
  container.replaceChildren();
  if (!history.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Le mosse compariranno qui.';
    container.append(empty);
    return;
  }
  for (let index = 0; index < history.length; index += 2) {
    const row = document.createElement('div');
    row.className = 'move-row';
    const number = document.createElement('span');
    number.textContent = (index / 2 + 1) + '.';
    row.append(number);
    history.slice(index, index + 2).forEach((move, offset) => {
      const button = document.createElement('button');
      const step = index + offset + 1;
      button.type = 'button';
      button.dataset.ply = step;
      button.textContent = san(move);
      const verdict = qualities.get(step);
      if (verdict) {
        const sign = document.createElement('b');
        sign.dataset.tone = verdict.tone;
        sign.textContent = verdict.simbolo;
        button.append(sign);
      }
      if (review?.active) {
        const value = document.createElement('small');
        value.className = 'move-score';
        value.dataset.reviewScore = step;
        value.id = 'move-eval-' + step;
        value.textContent = review.scores.get(step)?.label ?? '…';
        button.append(value);
      }
      button.setAttribute('aria-label', (move.color === 'w' ? 'Bianco ' : 'Nero ') + number.textContent + ' ' + san(move) + (verdict ? ', ' + verdict.nome : ''));
      if (review?.active) button.setAttribute('aria-describedby', 'move-eval-' + step);
      if (step === view && !explore) button.setAttribute('aria-current', 'true');
      button.disabled = busy;
      button.addEventListener('click', () => jump(step));
      row.append(button);
    });
    container.append(row);
  }
  container.scrollTop = view === history.length && !explore ? container.scrollHeight : scroll;
  if (focused) container.querySelector('[data-ply="' + focused + '"]')?.focus({ preventScroll: true });
}

function defaultFeedback() {
  if (mode === 'game') return apertura;
  if (mode === 'errors') return errorFeedback();
  return guideFeedback();
}

function jump(target) {
  if (busy) return;
  stopLine();
  explore = null;
  selected = null;
  view = Math.max(0, Math.min(ply(), target));
  if (review?.active) review.select(view, Number($('review-count').value));
  else showFeedback(messages.get(view) ?? defaultFeedback());
  render();
}

function toggleReview() {
  if (review?.active) {
    review.close();
    jump(ply());
    return;
  }
  if (mode !== 'game' || busy || !ply()) return;
  stopLine();
  review ??= new Revisione(start, chess.history({ verbose: true }), (event, step) => {
    if (event === 'score') {
      const value = $('move-eval-' + step);
      if (value) value.textContent = review.scores.get(step).label;
      if (step === view && !explore) {
        const bar = document.querySelector('.evaluation');
        updateEvaluation(bar, review.scores.get(step));
      }
    }
    updateChart();
    if (event !== 'score') updateComparison();
  });
  selected = null;
  explore = null;
  review.open(view, Number($('review-count').value));
  if (riproduzione) speechSynthesis.cancel();
  render();
}

function updateChart() {
  const chart = $('chart');
  const length = review.history.length;
  const score = review.scores.get(view);
  const label = etichettaMossa(view, review.history);
  const seek = $('chart-seek');
  seek.max = length;
  seek.value = view;
  seek.setAttribute('aria-valuetext', label + (score ? ', ' + score.label + ' per il Bianco' : ', in analisi'));
  $('chart-move').textContent = label;
  $('chart-value').textContent = score?.label ?? '…';
  const progress = review.scores.size;
  const text = review.error ? 'Analisi interrotta · ' + progress + ' di ' + (length + 1) + ' posizioni valutate'
    : progress + ' di ' + (length + 1) + ' posizioni valutate';
  if ($('review-progress').textContent !== text) $('review-progress').textContent = text;
  $('review-retry').hidden = !review.error;
  disegnaGrafico(chart, review.scores, length, view);
}

function updateComparison() {
  confronto(review, explore, move => {
    explore = move;
    render();
  });
}

function lead(score) {
  if (!score) return explore ? 'Stai guardando una variante' : 'Vantaggio non ancora calcolato';
  const side = score.white > 0 ? 'Bianco' : 'Nero';
  if (view === ply() && !explore && chess.isCheckmate()) return 'Scacco matto: vince il ' + (chess.turn() === 'b' ? 'Bianco' : 'Nero');
  const amount = Math.abs(score.white);
  if (score.label.includes('M')) return side + ': matto in vista (' + score.label + ')';
  if (amount < 50) return 'Partita in equilibrio (' + score.label + ')';
  return side + (amount < 150 ? ' in leggero vantaggio' : amount < 350 ? ' in netto vantaggio' : ' in vantaggio decisivo') + ' (' + score.label + ')';
}

function updateEvaluation(bar, score) {
  const label = score?.label ?? '–';
  bar.setAttribute('aria-label', score ? 'Valutazione per il Bianco ' + label : 'Valutazione non disponibile');
  bar.style.setProperty('--fill', (score ? score.fill : 50) + '%');
  bar.querySelector('.evaluation-label').textContent = label;
  $('lead').textContent = lead(score);
}

function position(history = chess.history({ verbose: true })) {
  return { fen: start, moves: history.map(uci) };
}

function createEngine() {
  if (engine && !engine.failure) return engine;
  engine = new Motore();
  return engine;
}

function engineError(error) {
  console.error(error);
  engineStatus('error', 'Stockfish non disponibile');
  showFeedback({ grade: 'Motore', tone: 'warn', title: 'Analisi interrotta',
    text: 'Premi “Riprova motore” per riprendere da questa posizione.' });
}

function endTurn(token) {
  if (token !== generation) return;
  busy = false;
  saveGame();
  render();
}

// La partita si conserva a ogni turno: cambiare scheda o ricaricare la pagina non la cancella.
function saveGame() {
  if (mode !== 'game') return;
  salvataggio.dati.partita = ply() ? {
    id: gameId,
    mosse: chess.history({ verbose: true }).map(uci), livello: $('level').value,
    note: [...messages], valutazioni: [...scores], giudizi: [...qualities],
  } : null;
  salvataggio.scrivi();
}

function recordGame() {
  if (!chess.isGameOver()) return;
  errori.finita({ id: gameId, livello: $('level').value, mosse: Math.ceil(ply() / 2),
    esito: chess.isCheckmate() ? chess.turn() === 'b' ? 'v' : 'p' : 'n',
    errori: [...messages.values()].filter(item => item.tone === 'bad').length });
}

function restoreGame() {
  const saved = salvataggio.dati.partita;
  if (!saved?.mosse?.length) return false;
  try {
    const game = new Chess();
    for (const code of saved.mosse) game.move(decode(code));
    messages = new Map(saved.note);
    scores = new Map(saved.valutazioni);
    qualities = new Map(saved.giudizi);
    chess = game;
  } catch {
    messages = new Map();
    scores = new Map();
    qualities = new Map();
    return false;
  }
  gameId = saved.id || gameId;
  if (livelli[saved.livello]) $('level').value = saved.livello;
  view = ply();
  return true;
}

async function prepare() {
  const token = generation;
  busy = true;
  render();
  try {
    const active = createEngine();
    await active.ready;
    if (token !== generation) return;
    if (mode === 'game' && !chess.isGameOver() && !scores.get(ply())) {
      const result = await active.search(position(), { depth: DEPTH });
      if (token !== generation) return;
      scores.set(ply(), valutazione(result.lines[0], chess.turn()));
    }
    engineStatus('ready', 'Stockfish 19');
  } catch (error) {
    if (token !== generation) return;
    if (mode === 'game') engineError(error);
    else engineStatus('error', 'Stockfish non disponibile');
  } finally {
    endTurn(token);
  }
}

const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function reset(resume = false) {
  stopLine();
  review?.close();
  review = null;
  generation++;
  if (busy || engine?.failure) {
    engine?.close();
    engine = null;
  }
  if (riproduzione) speechSynthesis.cancel();
  if ($('promotion').open) $('promotion').close();
  $('promotion').returnValue = '';
  pendingMove = null;
  current = mode === 'errors' ? errori.coda[0] ?? null : null;
  assisted = false;
  clues = 0;
  chess = new Chess(mode === 'game' ? undefined : mode === 'errors' ? current?.fen : (guide[lesson].passi[step] ?? guide[lesson].prova).fen);
  start = chess.fen();
  view = 0;
  selected = null;
  dragged = null;
  explore = null;
  solved = false;
  busy = false;
  messages = new Map();
  scores = new Map();
  qualities = new Map();
  gameId = nuovoId();
  const resumed = mode === 'game' && resume && restoreGame();
  if (mode === 'game' && !resumed) {
    salvataggio.dati.ramo = null;
    saveGame();
  }
  focusSquare = 'e2';
  const replay = mode === 'errors';
  const lessons = mode === 'guide';
  $('page-title').textContent = lessons ? 'Guide di strategia' : replay ? 'I miei errori' : 'Partita di allenamento';
  $('opponent').textContent = lessons ? guide[lesson].titolo : replay ? 'Dalle tue partite' : 'Stockfish';
  $('opponent-detail').hidden = mode === 'game';
  $('opponent-detail').textContent = lessons ? gruppi[guide[lesson].gruppo]
    : current ? 'Mossa ' + current.fen.split(' ')[5] + ' · soluzioni ' + current.passo + ' di ' + PASSI : 'Ripasso';
  $('level').hidden = mode !== 'game';
  if (mode === 'game') $('reset').textContent = 'Nuova partita';
  for (const button of document.querySelectorAll('.tabs [data-mode]')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  showFeedback(messages.get(view) ?? defaultFeedback());
  if (lessons || (replay && !current)) {
    engineStatus(engine && !engine.failure ? 'ready' : 'idle', engine && !engine.failure ? 'Stockfish 19' : 'Posizione di studio');
    render();
  } else {
    engineStatus('loading', 'Avvio motore');
    // Partita ripresa mentre il Nero stava ancora pensando: si rifà l'analisi dell'ultima mossa.
    if (resumed && chess.turn() === 'b' && !chess.isGameOver()) void analyze(chess.history({ verbose: true }).at(-1), generation);
    else void prepare();
  }
}

async function rispostaStockfish(active, token, evaluation) {
  const difficulty = livelli[$('level').value];
  if (chess.isGameOver() || chess.turn() !== 'b') return;
  const result = await active.search(position(), difficulty);
  if (token !== generation) return;
  const first = result.lines[0];
  const options = first?.kind === 'cp' && evaluation?.kind !== 'mate'
    ? result.lines.filter(line => line.kind === 'cp' && first.value - line.value <= difficulty.gap)
    : [];
  const candidates = options.slice(0, difficulty.candidates);
  const selectedLine = candidates[Math.floor(Math.random() * candidates.length)];
  let code = result.best;
  if (selectedLine && difficulty.candidates > 1) {
    const leaderIndex = result.lines.findIndex(line => line.pv[0] === code);
    if (leaderIndex >= 0 && selectedLine.depth >= result.lines[leaderIndex].depth - 1) code = selectedLine.pv[0];
  }
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(code || '')) throw new Error('Stockfish non ha restituito una mossa.');
  chess.move(decode(code));
  view = ply();
  scores.set(view, valutazione(result.lines.find(line => line.pv[0] === code), 'b'));
  // Il giudizio sul Nero parte dalla valutazione appena fatta sulla mossa del Bianco.
  const expected = evaluation?.pv[1];
  if (expected) {
    const before = { kind: evaluation.kind, value: -evaluation.value };
    const moves = position();
    const played = expected === code ? before
      : (await active.search({ fen: moves.fen, moves: moves.moves.slice(0, -1) }, { depth: DEPTH - 1, move: code })).lines[0];
    if (token !== generation) return;
    if (played) {
      qualities.set(view, qualita(before, played, expected === code));
      if (expected !== code) scores.set(view, valutazione(played, 'b'));
    }
  }
  if (chess.isCheckmate() || chess.isDraw()) {
    const text = chess.isCheckmate()
      ? 'Il Nero ha dato scacco matto. Rivedi le ultime mosse per capire come ci è arrivato.'
      : 'La partita è terminata in parità.';
    // Il giudizio sull'ultima mossa resta: è il momento in cui serve rivederla o rigiocarla.
    const { giudizio, seguiti, guida, saved } = feedback;
    showFeedback({ grade: 'Fine partita', tone: 'neutral', title: status(), text, giudizio, seguiti, guida, saved }, true);
  }
  messages.set(view, feedback);
}

async function analyze(move, token) {
  busy = true;
  engineStatus('loading', 'Analisi in corso');
  render();
  try {
    const active = createEngine();
    const previous = position(chess.history({ verbose: true }).slice(0, -1));
    let best = await active.search(previous, { depth: DEPTH });
    if (token !== generation) return;
    let actual = best;
    if (best.lines[0]?.pv[0] !== uci(move)) {
      actual = await active.search(previous, { depth: DEPTH, move: uci(move) });
    }
    if (token !== generation) return;
    if (!best.lines[0] || !actual.lines[0]) throw new Error('Valutazione incompleta.');
    const first = best.lines[0].pv[0] === uci(move);
    if (punteggio(actual.lines[0]) > punteggio(best.lines[0])) best = actual;
    const note = commento(move, best.lines[0], actual.lines[0]);
    note.giudizio = qualita(best.lines[0], actual.lines[0], first);
    qualities.set(view, note.giudizio);
    if (daRigiocare(note)) {
      note.saved = errori.aggiungi(move, best.lines[0], actual.lines[0]);
      note.guida = temi[tema(move.before, best.lines[0], actual.lines[0])].guida;
    }
    scores.set(view, valutazione(actual.lines[0], 'w'));
    showFeedback(note, true);
    messages.set(view, note);
    render();
    await rispostaStockfish(active, token, actual.lines[0]);
    if (token === generation) recordGame();
    if (token === generation) engineStatus('ready', 'Stockfish 19');
  } catch (error) {
    if (token === generation) engineError(error);
  } finally {
    endTurn(token);
  }
}

async function retry(move, token) {
  busy = true;
  engineStatus('loading', 'Analisi in corso');
  render();
  try {
    const active = createEngine();
    const place = { fen: start, moves: [] };
    let best = await active.search(place, { depth: DEPTH });
    if (token !== generation) return;
    const actual = best.lines[0]?.pv[0] === uci(move) ? best : await active.search(place, { depth: DEPTH, move: uci(move) });
    if (token !== generation) return;
    if (!best.lines[0] || !actual.lines[0]) throw new Error('Valutazione incompleta.');
    if (punteggio(actual.lines[0]) > punteggio(best.lines[0])) best = actual;
    const note = tentativo(move, best.lines[0], actual.lines[0]);
    if (note.riuscito) {
      solved = true;
      errori.risolto(current, !assisted);
      note.text += current.passo >= PASSI ? ' L’hai risolta tre volte: è imparata.'
        : assisted ? ' Hai avuto bisogno di aiuto: la rivedrai domani.' : ' La rivedrai ' + day(current.prossima) + '.';
      scores.set(1, valutazione(actual.lines[0], 'w'));
      $('opponent-detail').textContent = 'Mossa ' + current.fen.split(' ')[5] + ' · soluzioni ' + current.passo + ' di ' + PASSI;
    } else {
      assisted = true;
      chess.undo();
    }
    view = ply();
    messages.set(view, note);
    showFeedback(note, true);
    engineStatus('ready', 'Stockfish 19');
  } catch (error) {
    if (token !== generation) return;
    console.error(error);
    chess.undo();
    view = ply();
    engineStatus('error', 'Stockfish non disponibile');
    showFeedback({ grade: 'Motore', tone: 'warn', title: 'Analisi interrotta', text: 'Ripeti la mossa per riprovare.' });
  } finally {
    endTurn(token);
  }
}

function play(move) {
  if (!canPlay()) return;
  stopLine();
  review = null;
  const played = chess.move(move);
  explore = null;
  selected = null;
  view = ply();
  if (mode === 'game') {
    saveGame();
    void analyze(played, generation);
    return;
  }
  if (mode === 'errors') {
    void retry(played, generation);
    return;
  }
  const { prova } = guide[lesson];
  solved = prova.soluzioni.includes(uci(played));
  if (solved) {
    errori.imparata(guide[lesson].id);
    const note = { grade: 'Risolto', tone: 'good', title: san(played) + ' è corretta', text: prova.successo };
    messages.set(view, note);
    showFeedback(note, true);
  } else {
    chess.undo();
    view = ply();
    showFeedback({ grade: 'Riprova', tone: 'warn', title: san(played) + ' non raggiunge l’obiettivo', text: prova.indizio }, true);
  }
  render();
}

function transfer(from, to) {
  if (!canPlay()) return;
  const legal = chess.moves({ square: from, verbose: true }).filter(move => move.to === to);
  if (!legal.length) return;
  if (legal[0].promotion) {
    pendingMove = { from, to };
    $('promotion').returnValue = '';
    $('promotion').showModal();
  } else {
    play({ from, to });
  }
}

function activate(square) {
  if (!canPlay()) return;
  focusSquare = square;
  if (selected === square) {
    selected = null;
  } else if (chess.get(square)?.color === 'w') {
    selected = square;
  } else if (selected && chess.moves({ square: selected, verbose: true }).some(move => move.to === square)) {
    transfer(selected, square);
    return;
  } else {
    selected = null;
  }
  render();
}

async function hint() {
  stopLine();
  if (explore) { jump(view); return; }
  if (busy) return;
  if (mode === 'guide') {
    if (!canPlay()) return;
    const { prova } = guide[lesson];
    const code = prova.soluzioni[0];
    showFeedback(clues++ ? { grade: 'Soluzione', tone: 'neutral', title: 'Muovi da ' + code.slice(0, 2) + ' a ' + code.slice(2, 4),
      text: 'Segui la freccia e fai la mossa.', frecce: [[code.slice(0, 2), code.slice(2, 4)]] }
      : { grade: 'Indizio', tone: 'neutral', title: prova.obiettivo, text: prova.indizio }, true);
    render();
    return;
  }
  if (mode === 'errors') {
    if (!canPlay()) return;
    assisted = true;
    const note = clues++ ? { ...consiglio(chess.fen(), current.linea), grade: 'Soluzione' }
      : { grade: 'Indizio', tone: 'neutral', title: temi[current.tema].nome, text: temi[current.tema].indizio, guida: temi[current.tema].guida };
    messages.set(view, note);
    showFeedback(note, true);
    render();
    return;
  }
  if (engineState === 'error' && chess.turn() === 'b') {
    const last = chess.history({ verbose: true }).at(-1);
    if (last) await analyze(last, generation);
    return;
  }
  if (!canPlay()) return;
  const token = generation;
  busy = true;
  engineStatus('loading', 'Analisi in corso');
  render();
  try {
    const { lines } = await createEngine().search(position(), { depth: DEPTH });
    if (token !== generation) return;
    const note = lines[0] && consiglio(chess.fen(), lines[0]);
    if (!note) throw new Error('Nessuna variante disponibile.');
    scores.set(view, valutazione(lines[0], chess.turn()));
    showFeedback(note, true);
    engineStatus('ready', 'Stockfish 19');
  } catch (error) {
    if (token === generation) engineError(error);
  } finally {
    endTurn(token);
  }
}

$('board').addEventListener('click', event => {
  const square = event.target.closest('[data-square]')?.dataset.square;
  if (square) activate(square);
});
$('board').addEventListener('keydown', event => {
  const square = event.target.dataset.square;
  const shift = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
  if (!square || !shift) return;
  event.preventDefault();
  const file = Math.min(7, Math.max(0, files.indexOf(square[0]) + shift[0]));
  const rank = Math.min(8, Math.max(1, Number(square[1]) + shift[1]));
  event.target.tabIndex = -1;
  focusSquare = files[file] + rank;
  const next = $('board').querySelector('[data-square="' + focusSquare + '"]');
  next.tabIndex = 0;
  next.focus();
});
$('board').addEventListener('dragstart', event => {
  const square = event.target.closest('[data-square]')?.dataset.square;
  if (!canPlay() || !square || chess.get(square)?.color !== 'w') {
    event.preventDefault();
    return;
  }
  dragged = square;
  event.dataTransfer.setData('text/plain', square);
  event.dataTransfer.effectAllowed = 'move';
});
$('board').addEventListener('dragover', event => { if (dragged) event.preventDefault(); });
$('board').addEventListener('drop', event => {
  event.preventDefault();
  const target = event.target.closest('[data-square]')?.dataset.square;
  if (dragged && target) transfer(dragged, target);
  dragged = null;
});
$('board').addEventListener('dragend', () => { dragged = null; });
$('promotion').addEventListener('close', () => {
  const move = pendingMove;
  pendingMove = null;
  if (move && /^[qrbn]$/.test($('promotion').returnValue)) play({ ...move, promotion: $('promotion').returnValue });
});
for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => {
    if (mode === button.dataset.mode) return;
    mode = button.dataset.mode;
    reset(true);
  });
}
$('errors-clear').addEventListener('click', () => $('clear-errors').showModal());
$('clear-errors').addEventListener('close', () => {
  if ($('clear-errors').returnValue !== 'cancella') return;
  $('clear-errors').returnValue = '';
  errori.cancella();
  reset();
});
$('plan').addEventListener('click', () => {
  if (!canPlay()) return;
  const punti = piano(chess);
  showFeedback({ grade: 'Strategia', tone: 'neutral', title: 'Che cosa guardare adesso', text: '', punti, case: punti.flatMap(point => point.case) }, true);
  render();
});
$('bar-toggle').addEventListener('click', () => {
  salvataggio.dati.barra = salvataggio.dati.barra === false;
  salvataggio.scrivi();
  render();
});
// Torna a prima della mossa che si sta guardando. La partita di partenza resta da parte finché non se ne comincia un'altra.
$('retry-move').addEventListener('click', () => {
  if (busy || mode !== 'game' || review?.active || !feedback?.giudizio) return;
  const end = view - (view % 2 ? 1 : 2);
  const played = chess.history({ verbose: true })[end];
  if (!played) return;
  salvataggio.dati.ramo ??= structuredClone(salvataggio.dati.partita);
  gameId = nuovoId();
  review = null;
  while (ply() > end) chess.undo();
  for (const map of [scores, messages, qualities]) for (const key of map.keys()) if (key > end) map.delete(key);
  saveGame();
  jump(end);
  showFeedback({ grade: 'Rigioca', tone: 'neutral', title: 'Prova un’altra mossa', text: 'Avevi giocato ' + san(played) + '. Cerca di meglio: la partita di prima resta da parte.' });
  render();
  $('board').scrollIntoView({ block: 'nearest' });
});
$('branch-back').addEventListener('click', () => {
  if (!salvataggio.dati.ramo) return;
  salvataggio.dati.partita = salvataggio.dati.ramo;
  salvataggio.dati.ramo = null;
  salvataggio.scrivi();
  reset(true);
});
$('open-guide').addEventListener('click', () => { if (feedback.guida) openGuide(feedback.guida); });
$('guide-next').addEventListener('click', () => {
  if (solved) {
    lesson = (lesson + 1) % guide.length;
    step = 0;
  } else step++;
  reset();
});
$('guide-prev').addEventListener('click', () => { step = Math.max(0, step - 1); reset(); });
$('level').addEventListener('change', saveGame);
$('hint').addEventListener('click', hint);
$('review-toggle').addEventListener('click', toggleReview);
$('chart').addEventListener('click', event => jump(passoGrafico($('chart'), event.clientX, review.history.length)));
$('chart-seek').addEventListener('input', event => jump(Number(event.target.value)));
$('review-count').addEventListener('change', () => jump(view));
$('review-return').addEventListener('click', () => {
  jump(view);
  $('review-count').focus({ preventScroll: true });
});
$('review-retry').addEventListener('click', () => {
  review.open(view, Number($('review-count').value));
  updateChart();
  updateComparison();
});
new ResizeObserver(() => { if (review?.active) updateChart(); }).observe($('chart'));
$('reset').addEventListener('click', () => {
  if (mode === 'errors' && current && !solved) errori.salta(current);
  reset();
});
$('first').addEventListener('click', () => jump(0));
$('prev').addEventListener('click', () => jump(explore ? view : view - 1));
$('next').addEventListener('click', () => jump(explore ? view : view + 1));
$('last').addEventListener('click', () => jump(ply()));
$('undo').addEventListener('click', () => {
  if (busy || !ply() || review?.active) return;
  review = null;
  if (chess.turn() === 'w') chess.undo();
  chess.undo();
  solved = false;
  const end = ply();
  for (const key of scores.keys()) if (key > end) scores.delete(key);
  for (const key of messages.keys()) if (key > end) messages.delete(key);
  for (const key of qualities.keys()) if (key > end) qualities.delete(key);
  saveGame();
  jump(end);
});
$('export').addEventListener('click', () => {
  const result = chess.isCheckmate() ? chess.turn() === 'w' ? '0-1' : '1-0' : chess.isDraw() ? '1/2-1/2' : '*';
  chess.setHeader('White', 'Allenamento');
  chess.setHeader('Black', 'Stockfish 19');
  chess.setHeader('Result', result);
  const url = URL.createObjectURL(new Blob([chess.pgn({ maxWidth: 75 }) + '\n'], { type: 'application/x-chess-pgn' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'scacco-lab.pgn';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$('voice').disabled = !riproduzione;
$('replay').disabled = !riproduzione;
if (!riproduzione) $('voice').textContent = 'Voce non disponibile';
$('voice').addEventListener('click', () => {
  voice = !voice;
  $('voice').setAttribute('aria-pressed', String(voice));
  $('voice').textContent = voice ? 'Voce attiva' : 'Voce spenta';
  if (voice) speech(spoken(feedback));
  else speechSynthesis.cancel();
});
$('replay').addEventListener('click', () => speech(spoken(feedback)));
reset(true);
void Promise.allSettled([...pieces.values()].map(([image]) => image.decode())).then(() => render());
cloud = collegaConto(errori, () => {
  // Dati arrivati da un altro dispositivo: si aggiornano conteggi ed elenchi senza toccare ciò che si sta facendo.
  if (mode === 'errors' && !current && errori.coda.length) reset();
  else render();
});
if (CONTO) $('data-where').textContent = 'I dati restano su questo dispositivo, oppure anche online se usi il conto.';
