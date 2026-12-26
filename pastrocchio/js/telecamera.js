// Telecamera come sfondo del controluce. I fotogrammi restano in memoria il tempo di disegnarli: niente file, niente rete, niente audio.
export class Telecamera {
  constructor(cambiata) { this.cambiata = cambiata; this.accesa = false; this.lato = 'environment'; this.giro = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) this.ferma('sfondo'); }); addEventListener('pagehide', () => this.ferma('uscita')); }
  // Va chiamata solo dopo un tocco del giocatore. Dà '' se è accesa, altrimenti il motivo.
  async accendi(lato = this.lato, scelta = null) {
    this.ferma('riparte'); if (!navigator.mediaDevices?.getUserMedia) return 'assente'; const giro = ++this.giro; let s;
    const misura = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } };
    try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...misura, ...(scelta ? { deviceId: { exact: scelta } } : { facingMode: { ideal: lato } }) } }); } catch (e) { return ['NotAllowedError', 'SecurityError'].includes(e.name) ? 'negata' : ['NotReadableError', 'AbortError'].includes(e.name) ? 'occupata' : 'assente'; }
    if (giro !== this.giro || document.hidden) { for (const t of s.getTracks()) t.stop(); return 'annullata'; } // nel frattempo si è usciti
    const v = document.createElement('video'); v.muted = v.playsInline = true; v.srcObject = s; this.flusso = s; this.video = v; const t = s.getVideoTracks()[0], q = t.getSettings(); this.id = q.deviceId; this.lato = lato; this.specchio = (q.facingMode || lato) === 'user'; t.onended = () => { if (this.flusso === s) this.ferma('persa'); };
    try { await v.play(); } catch { /* parte al primo fotogramma */ } if (this.flusso !== s) return 'annullata'; this.accesa = true; this.nuovo = true; this.cambiata(true); return '';
  }
  // Posteriore e frontale. Dove il browser non distingue i lati si passa alla telecamera successiva.
  async cambia() {
    const lato = this.lato === 'user' ? 'environment' : 'user', prima = this.id, e = await this.accendi(lato); if (e || this.id !== prima) return e;
    const l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); if (l.length < 2) return 'una'; return this.accendi(lato, l[(l.findIndex(d => d.deviceId === prima) + 1) % l.length].deviceId);
  }
  ferma(perche = '') { this.giro++; const era = this.accesa; if (this.flusso) for (const t of this.flusso.getTracks()) { t.onended = null; t.stop(); } if (this.video) { this.video.pause(); this.video.srcObject = null; } this.flusso = this.video = null; this.accesa = false; if (era && perche !== 'riparte') this.cambiata(false, perche); }
  // Un fotogramma nuovo, se c'è.
  pronto() { const v = this.video; if (!this.accesa || v.readyState < 2 || !v.videoWidth || v.currentTime === this.ultimo) return null; this.ultimo = v.currentTime; return v; }
}
