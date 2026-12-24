// Sala Zero, motore 1.2.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Risoluzione adattiva. Misura il lavoro della scheda grafica, non solo la cadenza: a 60 Hz un fotogramma dura
// sempre almeno 16,7 ms, quindi la cadenza da sola non dice mai che c'è margine per salire.
const FINESTRA = 24;
const mediana = v => [...v].sort((a, b) => a - b)[v.length >> 1];

export class Qualita {
  constructor(gl, { min = 0.5, max = 1, inizio = max, obiettivo = 1000 / 60 } = {}) {
    Object.assign(this, { gl, min, max, scala: inizio, obiettivo, fissa: 0, ms: 0, attese: [], prova: null, tetto: max, sblocco: 0 });
    this.ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2') || null;
    this.azzera();
  }
  azzera() { this.cad = []; this.gpu = []; this.stabile = 0; this.salta = 4; }
  // Tra inizio() e fine() va il disegno del fotogramma.
  inizio() {
    const { gl, ext } = this;
    this.q = null;
    if (!ext || this.attese.length > 3) return;
    this.q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, this.q);
  }
  fine() { if (this.q) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.attese.push(this.q); this.q = null; } }
  leggi() {
    const { gl, ext } = this;
    if (!ext) return;
    const rotto = gl.getParameter(ext.GPU_DISJOINT_EXT);
    while (this.attese.length && (rotto || gl.getQueryParameter(this.attese[0], gl.QUERY_RESULT_AVAILABLE))) {
      const q = this.attese.shift();
      if (!rotto && this.salta <= 0) this.gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(q);
    }
  }
  // Una volta per fotogramma, con l'intervallo in ms dal precedente. Restituisce la scala da usare.
  passo(ms) {
    this.leggi();
    if (this.fissa) return this.fissa;
    if (ms > 250) { this.azzera(); return this.scala; }        // scheda sospesa o pagina appena tornata
    if (this.salta > 0) { this.salta--; return this.scala; }   // i primi fotogrammi dopo un cambio non contano
    this.cad.push(ms);
    if (this.cad.length < FINESTRA) return this.scala;
    const cadenza = mediana(this.cad), gpu = this.gpu.length >= 8 ? mediana(this.gpu) : 0;
    this.ms = gpu; this.cad = []; this.gpu = []; this.stabile += cadenza * FINESTRA; this.sblocco -= cadenza * FINESTRA;
    this.decidi(cadenza, gpu);
    return this.scala;
  }
  cambia(s) {
    s = Math.round(Math.min(this.max, Math.max(this.min, s)) * 20) / 20;
    if (s === this.scala) return false;
    this.scala = s; this.azzera(); return true;
  }
  decidi(cadenza, gpu) {
    const { obiettivo: o, scala: s } = this, lento = cadenza > o * 1.2;
    if (this.prova) {
      // Dopo una riduzione senza timer: se in tre passi la cadenza non migliora, il limite non è la grafica
      // (per esempio 30 Hz imposti dal sistema). Un passo solo può non bastare, perché il vsync va a scalini.
      const { da, prima, passi } = this.prova; this.prova = null;
      if (cadenza > prima * 0.92) {
        if (passi < 3 && this.cambia(s * 0.85)) this.prova = { da, prima, passi: passi + 1 };
        else { this.tetto = this.max; this.cambia(da); this.sblocco = 20000; }
        return;
      }
    }
    if (lento) {
      if (gpu) { if (gpu > o * 0.8) this.cambia(Math.min(s - 0.05, s * Math.sqrt(o * 0.7 / gpu))); }
      else if (this.sblocco <= 0) { this.tetto = Math.max(this.min, s - 0.05); this.dalTetto = 0; if (this.cambia(s * 0.85)) this.prova = { da: s, prima: cadenza, passi: 1 }; }
      return;
    }
    if (s >= this.max) return;
    if (gpu) { const su = Math.min(this.max, s * Math.sqrt(o * 0.6 / gpu)); if (su >= s + 0.05) this.cambia(Math.min(su, s + 0.2)); }
    else if (this.stabile > 4000) {
      // Senza timer si sale a piccoli passi; oltre un livello già risultato lento si riprova solo dopo 30 secondi.
      this.dalTetto = (this.dalTetto || 0) + this.stabile;
      if (this.dalTetto > 30000) this.tetto = this.max;
      if (s + 0.1 <= this.tetto + 1e-6) this.cambia(s + 0.1); else this.stabile = 0;
    }
  }
}
