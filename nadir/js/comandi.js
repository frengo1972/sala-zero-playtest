// Mouse: il puntatore è mirino e guida, senza tenere premuto. Tocco: a sinistra si guida, a destra si mira e si spara.
import { cl, sign, abs } from './mat.js';
export class Comandi {
  constructor(tela, giu) {
    Object.assign(this, { tela, tasti: {}, mira: [0, 0], guida: [0, 0], fuoco: false, blocca: false, marcia: 1, tocco: matchMedia('(pointer: coarse)').matches, dita: new Map(), eventi: [], attivo: false, inverti: false, ultimo: {} });
    const pos = e => [cl(e.clientX / innerWidth * 2 - 1, -1, 1), cl(1 - e.clientY / innerHeight * 2, -1, 1)];
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') return this.dito(e); if (!this.attivo) return; this.tocco = false; this.tastiera = false; this.mira = pos(e); });
    tela.addEventListener('pointerdown', e => {
      if (!this.attivo) return; e.preventDefault(); if (e.pointerType !== 'touch') { this.tocco = false; this.mira = pos(e); if (e.button === 0) this.fuoco = true; if (e.button === 2) this.blocca = true; if (e.button === 1) this.eventi.push('avvita'); return; }
      this.tocco = true; const lato = e.clientX < innerWidth * 0.45 ? 'sx' : 'dx', ora = performance.now(); if ([...this.dita.values()].some(d => d.lato === lato)) return;
      if (lato === 'sx') { if (ora - (this.ultimoTocco || 0) < 300) this.eventi.push('avvita'); this.ultimoTocco = ora; } else this.fuoco = true;
      this.dita.set(e.pointerId, { lato, x: e.clientX, y: e.clientY, g: lato === 'sx' ? [...this.guida] : [...this.mira] });
    });
    const su = e => { if (e.pointerType === 'touch') { const d = this.dita.get(e.pointerId); if (d) { this.dita.delete(e.pointerId); if (d.lato === 'dx') this.fuoco = false; else this.lascia = true; } return; } if (e.button === 0) this.fuoco = false; if (e.button === 2) { if (this.blocca) this.eventi.push('lancia'); this.blocca = false; } };
    addEventListener('pointerup', su); addEventListener('pointercancel', su); addEventListener('contextmenu', e => { if (this.attivo) e.preventDefault(); });
    addEventListener('keydown', e => { if (giu(e)) return; if (!this.attivo) return; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; this.tasti[e.code] = true;
      if (e.code === 'KeyQ') this.eventi.push('avvitaS'); if (e.code === 'KeyE') this.eventi.push('avvitaD'); if (e.code === 'KeyR') this.eventi.push('orbita'); if (e.code === 'KeyC') this.eventi.push('diversivo'); if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') this.marcia = +e.code[5] - 1;
      for (const [a, b, v] of [['KeyA', 'ArrowLeft', 'avvitaS'], ['KeyD', 'ArrowRight', 'avvitaD']]) if (e.code === a || e.code === b) { const o = performance.now(); if (o - (this.ultimo[v] || 0) < 260) this.eventi.push(v); this.ultimo[v] = o; } });
    addEventListener('wheel', e => { if (!this.attivo) return; const o = performance.now(); if (abs(e.deltaY) < 4 || o - (this.tRuota || 0) < 180) return; this.tRuota = o; this.cambia(e.deltaY < 0 ? 1 : -1); }, { passive: true });
    addEventListener('keyup', e => { if (e.code === 'KeyF' && this.tasti.KeyF) this.eventi.push('lancia'); this.tasti[e.code] = false; });
    addEventListener('blur', () => this.azzera());
  }
  cambia(d) { this.marcia = cl(this.marcia + d, 0, 2); }
  dito(e) { const d = this.dita.get(e.pointerId); if (!d) return; const k = 2.6 / Math.min(innerWidth, innerHeight), x = cl(d.g[0] + (e.clientX - d.x) * k, -1, 1), y = cl(d.g[1] - (e.clientY - d.y) * k, -1, 1); if (d.lato === 'sx') this.guida = [x, y]; else this.mira = [x, y]; }
  azzera() { this.tasti = {}; this.fuoco = this.blocca = false; this.dita.clear(); this.eventi = []; }
  centra() { this.guida = [0, 0]; if (this.tocco || this.tastiera) this.mira = [0, 0]; }
  // libero: volo attorno alla stazione. Restituisce lo stato del fotogramma
  leggi(dt, libero) {
    const t = this.tasti, x = +!!(t.KeyD || t.ArrowRight) - +!!(t.KeyA || t.ArrowLeft), y = (+!!(t.KeyW || t.ArrowUp) - +!!(t.KeyS || t.ArrowDown)) * (this.inverti ? -1 : 1);
    if (x || y) this.tastiera = true;
    if (this.tastiera) { const k = libero && !x ? Math.exp(-3 * dt) : 1, kk = libero && !y ? Math.exp(-3 * dt) : 1; this.mira = [cl(this.mira[0] * k + x * 1.9 * dt, -0.95, 0.95), cl(this.mira[1] * kk + y * 1.9 * dt, -0.95, 0.95)]; }
    if (!this.tocco) { // la nave segue il mirino solo nel riquadro centrale; oltre, si continua a mirare
      const z = 0.62, f = v => libero ? (q => sign(q) * Math.max(0, abs(q) - 0.05) ** 1.35 * 1.08)(cl(v / 0.85, -1, 1)) : cl(v / z, -1, 1); this.guida = [f(this.mira[0]), f(this.mira[1]) * (this.inverti && !this.tastiera ? -1 : 1)];
    } else if (libero && ![...this.dita.values()].some(d => d.lato === 'sx')) this.guida = this.guida.map(v => v * Math.exp(-4 * dt));
    const ev = this.eventi; this.eventi = [];
    return { mira: this.mira, guida: this.guida, fuoco: this.fuoco || !!t.Space, blocca: this.blocca || !!t.KeyF, marcia: t.ShiftLeft || t.ShiftRight ? 2 : t.KeyX ? 0 : this.marcia, ev };
  }
}
