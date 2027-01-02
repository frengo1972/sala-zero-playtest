// Foto vere accanto alla simulazione: una finestra che si sposta e si ridimensiona, e per ogni foto la stessa scena in pausa.
// posa(t, x) dà la macchina fotografica: da dove guarda, verso dove e con che apertura verticale (fov, in gradi, per l'altezza intera della foto).
import { FOTO } from './foto-elenco.js';
const $ = s => document.getElementById(s), { min, max, tan, atan, PI, round } = Math, lim = (v, a, b) => max(a, min(b, v));
export { FOTO };
export class Foto {
  // mostra(f): porta la scena nel punto della foto. chiusa(): avvisa che la finestra è sparita.
  constructor({ mostra, chiusa }) {
    Object.assign(this, { mostra, chiusa, f: null, mossa: false }); const el = this.el = $('foto');
    let gruppo = ''; for (const f of FOTO) {
      if (f.gruppo !== gruppo) { const h = document.createElement('h3'); h.textContent = gruppo = f.gruppo; $('f-elenco').append(h); }
      const b = document.createElement('button'), i = f.solo ? document.createElement('i') : new Image(); b.dataset.id = f.id; if (!f.solo) { i.loading = 'lazy'; i.alt = ''; i.src = `foto/p/${f.id}.webp`; } else i.textContent = 'solo link'; const s = document.createElement('span'); s.textContent = f.nome; b.append(i, s); b.onclick = () => this.apri(f); $('f-elenco').append(b);
    }
    $('f-chiudi').onclick = () => this.chiudi(); $('f-tutte').onclick = () => this.f && this.el.classList.contains('elenco') ? this.apri(this.f) : this.elenco();
    $('f-prima').onclick = () => this.passo(-1); $('f-poi').onclick = () => this.passo(1); $('f-allinea').onclick = () => this.mostra(this.f);
    el.addEventListener('keydown', e => { if (e.key === 'Escape') this.chiudi(); });
    // si trascina dalla barra o dalla foto stessa; l'angolo in basso a destra la ridimensiona
    const tira = (da, fa) => { da.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,a')) return; e.preventDefault(); const r = el.getBoundingClientRect(), i = $('f-img').getBoundingClientRect(), x = e.clientX, y = e.clientY; da.setPointerCapture(e.pointerId); const m = v => { if (v.pointerId === e.pointerId) { this.mossa = true; fa(r, i, v.clientX - x, v.clientY - y); } }, fine = () => { da.removeEventListener('pointermove', m); da.removeEventListener('pointerup', fine); da.removeEventListener('pointercancel', fine); }; da.addEventListener('pointermove', m); da.addEventListener('pointerup', fine); da.addEventListener('pointercancel', fine); }); };
    const sposta = (r, i, dx, dy) => this.metti(r.left + dx, r.top + dy); tira($('f-barra'), sposta); tira($('f-img'), sposta);
    tira($('f-angolo'), (r, i, dx, dy) => { this.misura(lim(r.width + dx, 300, innerWidth - r.left), lim(i.height + dy, 90, innerHeight - i.top - 50)); });
    addEventListener('resize', () => { if (el.hidden) return; if (this.mossa) { const r = el.getBoundingClientRect(); this.metti(r.left, r.top); } else this.disponi(); });
  }
  get aperta() { return !this.el.hidden; }
  metti(x, y) { const r = this.el.getBoundingClientRect(); this.el.style.left = round(lim(x, 60 - r.width, innerWidth - 60)) + 'px'; this.el.style.top = round(lim(y, 0, innerHeight - 50)) + 'px'; }
  misura(w, h) { this.el.style.width = round(w) + 'px'; this.el.style.setProperty('--alta', round(h) + 'px'); }
  // posto di partenza: a destra sul computer e sul telefono girato, in alto sul telefono dritto
  disponi() {
    const W = innerWidth, H = innerHeight, k = this.f?.lati || 1.4; if (this.el.classList.contains('elenco')) { this.misura(min(W - 12, 420), 200); }
    else if (W < H) this.misura(W - 12, min((W - 14) / k, H * 0.3, H * 0.72 - 340)); else { const h = min(H * (H < 500 ? 0.46 : 0.58), W * 0.4 / k); this.misura(lim(h * k, 330, max(330, W * 0.45)), h); }
    const y = W < H ? 58 : H < 500 ? 56 : 68, t = this.el.getBoundingClientRect().height - $('f-img').offsetHeight, a = H - y - (H < 500 ? 58 : 106) - t; if (W >= H && $('f-img').offsetHeight > a) this.misura(max(330, min(this.el.offsetWidth, a * k)), max(a, 90));
    const r = this.el.getBoundingClientRect(); this.metti(W - r.width - (W < H ? 6 : 12), y);
  }
  // la parte di schermo che la finestra lascia libera: centro (da -1 a 1) e altezza a cui la foto intera ci sta
  libero(k) {
    const W = innerWidth, H = innerHeight, su = H < 500 ? 50 : 60, giu = H - (H < 500 ? 56 : 104), r = this.el.getBoundingClientRect(), P = this.aperta ? [[0, su, r.left, giu], [r.right, su, W, giu], [0, r.bottom, W, giu], [0, su, W, r.top]] : [[0, su, W, giu]];
    let m = [0, 0, 0]; for (const [a, b, c, d] of P) { const h = min(d - b, (c - a) / k); if (h > m[2]) m = [(a + c) / W - 1, 1 - (b + d) / H, h]; } return m[2] < H * 0.15 ? [0, 0, H * 0.6] : m;
  }
  elenco() { this.el.hidden = false; this.el.classList.add('elenco'); $('f-titolo').textContent = 'Foto reali'; $('f-tutte').hidden = !this.f; $('f-tutte').textContent = 'Foto'; if (!this.mossa) this.disponi(); }
  passo(d) { const i = FOTO.indexOf(this.f); this.apri(FOTO[(i + d + FOTO.length) % FOTO.length]); }
  apri(f) {
    this.f = f; const i = $('f-img'); this.el.hidden = false; this.el.classList.remove('elenco'); this.el.classList.toggle('solo', !!f.solo); $('f-tutte').hidden = false; $('f-tutte').textContent = 'Tutte'; $('f-titolo').textContent = f.nome;
    if (f.solo) i.removeAttribute('src'); else i.src = `foto/${f.id}.webp`; i.alt = f.nome; $('f-chi').textContent = `${f.data}. ${f.autore}, ${f.licenza}.`; $('f-nota').textContent = f.nota; $('f-fonte').href = f.fonte;
    if (!this.mossa) this.disponi(); this.mostra(f);
  }
  scena(x) { $('f-scena').textContent = x; }
  chiudi() { this.el.hidden = true; this.f = null; this.chiusa(); }
}
export const apre = (fov, quota) => 2 * atan(tan(fov * PI / 360) * quota) * 180 / PI;
