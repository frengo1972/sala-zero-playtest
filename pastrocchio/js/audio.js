// Ponte tra gli eventi della simulazione e la sintesi, e registrazioni vere caricate dal giocatore.
const DB = 'pastrocchio-suoni' + (location.pathname.includes('playtest') ? '-playtest' : '');
const magazzino = modo => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('r'); r.onerror = () => no(r.error); r.onsuccess = () => ok(r.result.transaction('r', modo).objectStore('r')); });
const attesa = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export class Audio_ {
  constructor() { this.volume = 1; this.registrazioni = {}; }
  // Va chiamato da un gesto del giocatore.
  async accendi() {
    if (this.c) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.c = new C({ latencyHint: 'interactive' }); this.c.resume();
    await this.c.audioWorklet.addModule(new URL('./voci.js', import.meta.url));
    this.n = new AudioWorkletNode(this.c, 'pastrocchio', { outputChannelCount: [2], processorOptions: { seme: Math.random() * 1e9 | 0 } }); this.n.connect(this.c.destination);
    this.di('volume', this.volume);
    document.addEventListener('visibilitychange', () => document.hidden ? this.c.suspend() : this.c.resume());
    try { const s = await magazzino('readonly'), k = await attesa(s.getAllKeys()), v = await attesa((await magazzino('readonly')).getAll()); for (let i = 0; i < k.length; i++) await this.monta(k[i], v[i]); } catch { /* memoria negata: si resta con la sintesi */ }
  }
  di(...m) { this.n?.port.postMessage(m); }
  imposta(v) { this.volume = v; this.di('volume', v); }
  get latenza() { return this.c ? ((this.c.baseLatency || 0) + (this.c.outputLatency || 0)) * 1000 : 0; }
  // Registrazione vera: si tengono solo gli attacchi, e i grani partono da lì con velocità e durata sempre diverse.
  async monta(nome, blob) {
    const b = await this.c.decodeAudioData(await blob.arrayBuffer()), n = Math.min(b.length, b.sampleRate * 60), d = new Float32Array(n);
    for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] += x[i] / b.numberOfChannels; }
    let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m < 1e-4) throw new Error('silenzio'); for (let i = 0; i < n; i++) d[i] /= m;
    const p = b.sampleRate / 500 | 0, e = []; for (let i = 0; i + p < n; i += p) { let s = 0; for (let j = 0; j < p; j++) s += d[i + j] ** 2; e.push(Math.sqrt(s / p)); }
    const attacchi = []; for (let i = 3; i < e.length; i++) if (e[i] > 0.03 && e[i] > 1.7 * (e[i - 1] + e[i - 2] + e[i - 3]) / 3) { attacchi.push(i * p); i += 3; }
    if (attacchi.length < 3) throw new Error('nessuno schiocco');
    this.registrazioni[nome] = attacchi.length; this.di('campione', nome, { d, attacchi }); return attacchi.length;
  }
  async carica(nome, blob) { const n = await this.monta(nome, blob); try { await attesa((await magazzino('readwrite')).put(blob, nome)); } catch { /* resta per questa volta */ } return n; }
  async togli(nome) { delete this.registrazioni[nome]; this.di('campione', nome, null); try { await attesa((await magazzino('readwrite')).delete(nome)); } catch { /* niente da togliere */ } }
}
