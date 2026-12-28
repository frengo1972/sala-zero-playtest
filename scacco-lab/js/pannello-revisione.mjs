import { leggiVariante, san } from './coach.mjs';
import { valutazione } from './revisione.mjs';

const $ = id => document.getElementById(id);

export function etichettaMossa(step, history) {
  const move = history[step - 1];
  if (!move) return 'Posizione iniziale';
  const suffix = move.color === 'w' ? '. ' : '… ';
  return Math.ceil(step / 2) + suffix + san(move);
}

export function confronto(revisione, explore, onMove) {
  const { step, detail, history, error } = revisione;
  const lines = $('review-lines');
  const box = $('review-comparison');
  $('review-focus').textContent = step
    ? etichettaMossa(step, history) + ' · ' + (history[step - 1].color === 'w' ? 'Bianco' : 'Nero')
    : 'Posizione iniziale · Bianco';
  $('review-return').hidden = !explore;
  const focused = lines.contains(document.activeElement) ? document.activeElement.dataset.variationKey : null;
  box.replaceChildren();
  lines.replaceChildren();
  if (!detail) {
    box.textContent = error ? 'Analisi interrotta. Puoi riprenderla dal grafico.' : 'Stockfish sta confrontando le mosse.';
    return;
  }
  const { state, played, move } = detail;
  const options = detail.lines.map(line => ({
    line, moves: leggiVariante(state.fen, line.pv), actual: line === played,
  }));
  const playedMoves = played ? leggiVariante(state.fen, played.pv) : [];
  const best = options[0];
  if (move && played) {
    const score = valutazione(played, state.turn).label;
    const subject = move.color === 'w' ? 'Hai giocato ' : 'Il Nero ha giocato ';
    appendParagraph(box, subject + san(move) + ' (' + score + ').'
      + (playedMoves[1] ? ' Nella linea del motore segue ' + san(playedMoves[1]) + '.' : ''));
  }
  if (best?.moves[0] && best.line !== played) {
    const score = valutazione(best.line, state.turn).label;
    appendParagraph(box, (move ? 'Prima alternativa ' : 'Prima proposta ') + san(best.moves[0]) + ' (' + score + ').'
      + (best.moves[1] ? ' Nella linea del motore segue ' + san(best.moves[1]) + '.' : ''));
  } else if (best?.actual) {
    appendParagraph(box, 'La mossa giocata è la prima scelta del motore.');
  }
  if (played && best && best.line !== played && played.kind === 'cp' && best.line.kind === 'cp'
    && Math.abs(played.value - best.line.value) <= 25) {
    appendParagraph(box, 'Le due mosse hanno valutazioni vicine in questa analisi.');
  }
  if (!box.childNodes.length) appendParagraph(box, 'La posizione è conclusa.');
  if (played && !options.some(option => option.actual)) {
    options.push({ line: played, moves: playedMoves, actual: true });
  }
  options.forEach(({ line, moves, actual }, index) => {
    if (!moves.length) return;
    const card = document.createElement('div');
    card.className = 'review-line';
    const title = document.createElement('div');
    title.className = 'review-line-head';
    const name = document.createElement('span');
    const score = document.createElement('span');
    const playedFirst = actual && index === 0;
    name.textContent = playedFirst ? 'Prima scelta · giocata' : actual ? 'Mossa giocata' : index === 0 ? 'Prima scelta' : 'Variante ' + (index + 1);
    score.textContent = valutazione(line, state.turn).label;
    score.title = 'Valutazione per il Bianco';
    title.append(name, score);
    const buttons = document.createElement('div');
    buttons.className = 'review-line-moves';
    moves.forEach((move, offset) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'review-variation-move';
      button.dataset.variationKey = index + '-' + offset;
      button.textContent = san(move);
      button.setAttribute('aria-label', name.textContent + ', mostra ' + san(move));
      button.setAttribute('aria-pressed', String(explore?.key === button.dataset.variationKey));
      button.addEventListener('click', () => onMove({ ...move, key: button.dataset.variationKey }));
      buttons.append(button);
    });
    card.append(title, buttons);
    lines.append(card);
  });
  if (focused) lines.querySelector('[data-variation-key="' + focused + '"]')?.focus({ preventScroll: true });
}

function appendParagraph(container, text) {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  container.append(paragraph);
}
