const ENGINE_URL = new URL('./vendor/stockfish-19-lite-single.js', import.meta.url);

export class Motore {
  constructor() {
    this.worker = new Worker(ENGINE_URL);
    this.job = null;
    this.failure = null;
    this.worker.addEventListener('message', ({ data }) => {
      for (const line of String(data).split('\n')) this.receive(line.trim());
    });
    this.worker.addEventListener('error', () => this.close(new Error('Impossibile caricare Stockfish.')));
    this.ready = this.request('readyok', () => this.worker.postMessage('uci'), 12000);
    this.ready.catch(() => {});
  }

  request(until, send, timeout) {
    if (this.failure) return Promise.reject(this.failure);
    if (this.job) return Promise.reject(new Error('Il motore sta già eseguendo una ricerca.'));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.close(new Error('Stockfish non ha risposto in tempo.')), timeout);
      this.job = { until, resolve, reject, timer, lines: new Map() };
      send();
    });
  }

  receive(line) {
    const job = this.job;
    if (!job) return;
    if (line === 'uciok' && job.until === 'readyok') {
      this.worker.postMessage('setoption name Hash value 16');
      this.worker.postMessage('isready');
    }
    const info = /^info depth (\d+).*? multipv (\d+) score (cp|mate) (-?\d+) (.*)$/.exec(line);
    if (info) {
      const [, depth, rank, kind, value, rest] = info;
      const pv = /(?:^| )pv (.+)$/.exec(rest);
      if (pv && !/^(lowerbound|upperbound)\b/.test(rest)) {
        const previous = job.lines.get(+rank);
        if (!previous || +depth >= previous.depth) {
          job.lines.set(+rank, { depth: +depth, kind, value: +value, pv: pv[1].split(' ') });
        }
      }
    }
    if (line === job.until || line.startsWith(job.until + ' ')) {
      clearTimeout(job.timer);
      this.job = null;
      const best = line.startsWith('bestmove') ? line.split(' ')[1] : null;
      job.resolve({ best, lines: [...job.lines.entries()].sort(([a], [b]) => a - b).map(([, item]) => item) });
    }
  }

  async search(position, { depth, candidates = 1, move = '' }) {
    await this.ready;
    return this.request('bestmove', () => {
      this.worker.postMessage('setoption name MultiPV value ' + candidates);
      const played = position.moves.length ? ' moves ' + position.moves.join(' ') : '';
      this.worker.postMessage('position fen ' + position.fen + played);
      this.worker.postMessage('go depth ' + depth + (move ? ' searchmoves ' + move : ''));
    }, 14000);
  }

  close(error = new Error('Analisi annullata.')) {
    this.failure = error;
    this.worker.terminate();
    if (this.job) {
      clearTimeout(this.job.timer);
      this.job.reject(error);
      this.job = null;
    }
  }
}
