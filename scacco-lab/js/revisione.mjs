import { Chess } from './vendor/chess.mjs';
import { Motore } from './motore.mjs';
import { punteggio, uci } from './coach.mjs';

export function valutazione(line, turn) {
  if (!line) return null;
  const white = punteggio(line) * (turn === 'w' ? 1 : -1);
  const fill = Math.min(98, Math.max(2, 100 / (1 + Math.exp(-white / 300))));
  const prefix = white > 0 ? '+' : white < 0 ? '−' : '';
  const label = line.kind === 'mate'
    ? prefix + 'M' + (Math.abs(line.value) || '')
    : prefix + (Math.abs(white) / 100).toFixed(1).replace('.', ',');
  return { white, fill, label };
}

function snapshot(fen, history) {
  const board = new Chess(fen);
  const moves = history.map(uci);
  return [null, ...history].map((move, index) => {
    if (move) board.move(move.san);
    let terminale = null;
    if (board.isCheckmate()) terminale = { kind: 'mate', value: 0 };
    else if (board.isDraw()) terminale = { kind: 'cp', value: 0 };
    return {
      fen: board.fen(),
      turn: board.turn(),
      position: { fen, moves: moves.slice(0, index) },
      terminale,
    };
  });
}

export class Revisione {
  constructor(fen, history, update) {
    this.history = history;
    this.positions = snapshot(fen, history);
    this.scores = new Map();
    this.details = new Map();
    this.update = update;
    this.active = false;
    this.error = null;
    this.session = 0;
    this.engine = null;
    this.running = false;
    this.positions.forEach((state, index) => {
      if (state.terminale) this.scores.set(index, valutazione(state.terminale, state.turn));
    });
  }

  select(step, count) {
    this.step = step;
    this.count = count;
    if (this.active && !this.running && !this.error) void this.run();
  }

  open(step, count) {
    this.active = true;
    this.error = null;
    this.select(step, count);
  }

  close() {
    this.active = false;
    this.session++;
    this.engine?.close();
    this.engine = null;
    this.running = false;
  }

  get detail() {
    return this.details.get(this.step + ':' + this.count);
  }

  async run() {
    this.running = true;
    const session = this.session;
    try {
      while (this.active && session === this.session) {
        const step = this.step;
        const count = this.count;
        if (!this.detail) {
          const detail = await this.analyze(step, count, session);
          if (session !== this.session) return;
          this.details.set(step + ':' + count, detail);
          this.update('detail');
          continue;
        }
        // Render the selected assessment first, then fill the remaining graph in move order.
        const index = this.scores.has(step)
          ? this.positions.findIndex((_, position) => !this.scores.has(position))
          : step;
        if (index < 0) break;
        const state = this.positions[index];
        const { lines } = await this.worker().search(state.position, { depth: 10 });
        if (session !== this.session) return;
        this.scores.set(index, valutazione(this.firstLine(lines), state.turn));
        this.update('score', index);
      }
    } catch (error) {
      if (session !== this.session) return;
      this.error = error;
      this.engine?.close();
      this.engine = null;
      this.update('error');
    } finally {
      if (session === this.session) this.running = false;
    }
  }

  worker() {
    this.engine ??= new Motore();
    return this.engine;
  }

  firstLine(lines) {
    if (!lines[0]) throw new Error('Stockfish non ha restituito una valutazione.');
    return lines[0];
  }

  async analyze(step, count, session) {
    const state = this.positions[Math.max(0, step - 1)];
    const move = this.history[step - 1];
    if (state.terminale) return { state, move, lines: [], played: null };
    const worker = this.worker();
    const result = await worker.search(state.position, { depth: 12, candidates: count });
    if (session !== this.session) return null;
    this.firstLine(result.lines);
    const playedCode = move && uci(move);
    let played = result.lines.find(line => line.pv[0] === playedCode);
    if (playedCode && !played) {
      const forced = await worker.search(state.position, { depth: 12, move: playedCode });
      if (session !== this.session) return null;
      played = this.firstLine(forced.lines);
    }
    const lines = result.lines.filter((line, index, list) =>
      list.findIndex(candidate => candidate.pv[0] === line.pv[0]) === index);
    return { state, move, lines, played };
  }
}

const INSET = 12;

export function passoGrafico(canvas, clientX, length) {
  const rect = canvas.getBoundingClientRect();
  const fraction = (clientX - rect.left - INSET) / Math.max(1, rect.width - INSET * 2);
  return Math.round(Math.max(0, Math.min(1, fraction)) * length);
}

export function disegnaGrafico(canvas, scores, length, selected) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  const x = step => INSET + step / Math.max(1, length) * (width - INSET * 2);
  const y = centipawns => height / 2 - Math.max(-500, Math.min(500, centipawns)) / 500 * (height / 2 - INSET);
  const middle = y(0);
  ctx.fillStyle = '#eaf0ff';
  ctx.fillRect(INSET, INSET, width - INSET * 2, middle - INSET);
  ctx.fillStyle = '#f0f3f8';
  ctx.fillRect(INSET, middle, width - INSET * 2, height - middle - INSET);
  ctx.strokeStyle = '#8a9cb7';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(INSET, middle);
  ctx.lineTo(width - INSET, middle);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#3159c7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  let joined = false;
  for (let step = 0; step <= length; step++) {
    const score = scores.get(step);
    if (!score) {
      joined = false;
      continue;
    }
    if (joined) ctx.lineTo(x(step), y(score.white));
    else ctx.moveTo(x(step), y(score.white));
    joined = true;
  }
  ctx.stroke();
  for (const [step, score] of scores) {
    ctx.fillStyle = '#3159c7';
    ctx.beginPath();
    ctx.arc(x(step), y(score.white), length > 80 ? 1.4 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#445878';
  ctx.beginPath();
  ctx.moveTo(x(selected), INSET);
  ctx.lineTo(x(selected), height - INSET);
  ctx.stroke();
  const score = scores.get(selected);
  if (!score) return;
  ctx.fillStyle = '#2047a7';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x(selected), y(score.white), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
