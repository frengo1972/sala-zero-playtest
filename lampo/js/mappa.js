// Mappa degli effetti: un punto, una potenza, una quota, e gli anelli con i raggi calcolati in anelli.js.
// La mappa stradale è di OpenStreetMap e si scarica solo quando il giocatore la apre: una tessera alla volta, solo ciò che si vede.
import { anelli, quotaMassima, quotaMigliore, quotaContatto, crateri } from './anelli.js';
const TESSERE = { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', zoom: 19, firma: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>' };
const ESEMPI = [['Hiroshima, 1945', 15, 580], ['Nagasaki, 1945', 21, 503], ['Testata da sottomarino', 455, 1500], ['Castle Bravo, 1954', 15000, 0], ['Bomba Zar, 1961', 50000, 4000]];
const $ = k => document.getElementById(k), { log10, round, abs, min, max, cos, PI } = Math;
const it = (v, c) => v.toLocaleString('it', { maximumFractionDigits: c }), lungo = m => m >= 1e4 ? it(m / 1000, 1) + ' km' : m >= 1000 ? it(m / 1000, 2) + ' km' : it(m, 0) + ' m', area = r => { const a = PI * r * r / 1e6; return it(a, a < 10 ? 1 : 0) + ' km²'; };
const potenza = k => k < 1000 ? it(k, k < 10 ? 2 : 0) + ' kt' : it(k / 1000, 1) + ' Mt', piano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ').trim();
const carica = (t, a) => new Promise((ok, no) => { const e = Object.assign(document.createElement(t), a); e.onload = ok; e.onerror = () => { e.remove(); no(Error('file mancante: ' + (a.src || a.href))); }; document.head.append(e); });

export class Mappa {
  constructor({ dati, scrivi, usa, scena }) { Object.assign(this, { dati, scrivi, usa, scena, kt: 15, quota: 580, punto: [41.893, 12.483], nome: 'Roma', spenti: new Set(), cerchi: new Map(), scritte: [] }); this.comandi(); }
  // da: { kt, quota, lat, lon, nome } della scena da cui si arriva
  async apri(da) {
    $('mappa').showModal(); if (!this.carta) { this.kt = +da.kt.toPrecision(3); this.quota = min(max(0, da.quota), quotaMassima(da.kt)); this.punto = [da.lat, da.lon]; this.nome = da.nome; }
    this.mostra(); if (this.dati.mappa) await this.avvia(); else $('m-invito').hidden = false;
  }
  async avvia() {
    $('m-invito').hidden = true; if (this.carta) { this.carta.invalidateSize(); return; } if (this.parte) return; this.parte = true;
    try {
      // in prova il gioco usa già il nome globale L: noConflict lo rimette a posto
      await Promise.all([carica('link', { rel: 'stylesheet', href: 'js/vendor/leaflet.css' }), carica('script', { src: 'js/vendor/leaflet.js' })]); const M = this.M = window.L.noConflict(), c = this.carta = M.map('m-carta', { zoomControl: false, worldCopyJump: true, minZoom: 2, center: this.punto, zoom: 11 });
      c.attributionControl.setPrefix(false); M.control.zoom({ position: 'topright', zoomInTitle: 'Avvicina', zoomOutTitle: 'Allontana' }).addTo(c); M.control.scale({ imperial: false, position: 'bottomleft' }).addTo(c);
      let male = 0; M.tileLayer(TESSERE.url, { maxZoom: TESSERE.zoom, attribution: TESSERE.firma, keepBuffer: 1, updateWhenIdle: true }).on('tileerror', () => { if (++male === 3) $('m-avviso').hidden = false; }).on('tileload', () => { male = 0; $('m-avviso').hidden = true; }).addTo(c);
      this.segno = M.marker(this.punto, { draggable: true, keyboard: false, icon: M.divIcon({ className: 'mirino', iconSize: [44, 44] }), zIndexOffset: 1000 }).on('drag', e => this.sposta(e.target.getLatLng(), '', true)).on('dragend', e => this.sposta(e.target.getLatLng(), '')).addTo(c);
      c.on('click', e => this.sposta(e.latlng, '')); c.on('zoomend moveend', () => this.scrivi_()); this.disegna(); this.inquadra();
    } catch (e) { console.error(e); $('m-avviso').hidden = false; } this.parte = false;
  }
  sposta(p, nome, trascina) { const lon = ((p.lng + 180) % 360 + 360) % 360 - 180; this.punto = [max(-85, min(85, p.lat)), lon]; this.nome = nome; if (!trascina) this.segno?.setLatLng(this.punto); this.disegna(); this.luogo(); }
  luogo() { $('m-luogo').textContent = (this.nome ? this.nome + ' · ' : '') + it(this.punto[0], 4) + '; ' + it(this.punto[1], 4); }
  calcola() { this.righe = anelli(this.kt, this.quota); }
  mostra() {
    this.calcola(); this.luogo(); const q = quotaMassima(this.kt); $('m-kt').value = log10(this.kt); $('m-nkt').value = +this.kt.toPrecision(4); $('m-okt').value = this.kt >= 1000 ? potenza(this.kt) : this.kt < 1 ? it(this.kt * 1000, 0) + ' tonnellate' : ''; $('m-q').max = q; $('m-q').value = this.quota; $('m-nq').value = round(this.quota); $('m-nq').max = q; $('m-oq').value = this.quota < 1 ? 'al suolo' : this.quota < quotaContatto(this.kt) ? 'la palla tocca terra' : 'in aria';
    $('m-esempi').value = String(ESEMPI.findIndex(e => abs(e[1] / this.kt - 1) < 0.01 && abs(e[2] - this.quota) < 6));
    $('m-scena').textContent = `Simula in 3D su ${this.scena(this.quota).nome.split(',')[0]}`; const c = crateri(this.kt, this.quota); $('m-nota').textContent = this.quota < quotaContatto(this.kt) ? 'La palla di fuoco tocca il terreno: si forma anche una ricaduta radioattiva che il vento porta lontano. Qui non è disegnata.' + (c ? ` Cratere profondo ${lungo(c.h)}.` : '') : 'Scoppio in aria: la palla di fuoco non tocca il terreno, quindi niente cratere.';
    $('m-anelli').replaceChildren(...[...this.righe].reverse().map(e => { const r = document.createElement('label'), v = e.raggio > 0; r.className = 'anello' + (v ? '' : ' nullo'); r.innerHTML = '<input type="checkbox"><svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="10" fill-opacity=".18" stroke-width="3"/></svg><span><b></b><small></small></span><output></output>';
      const i = r.firstChild, s = r.querySelector('circle'); i.checked = !this.spenti.has(e.id); i.onchange = () => { i.checked ? this.spenti.delete(e.id) : this.spenti.add(e.id); this.disegna(); }; s.setAttribute('stroke', e.colore); s.setAttribute('fill', e.colore); if (e.tratto) s.setAttribute('stroke-dasharray', e.tratto); r.querySelector('b').textContent = e.nome; r.querySelector('small').textContent = e.nota + (v && e.raggio > 500 ? ' · ' + area(e.raggio) : ''); r.lastChild.value = v ? lungo(e.raggio) : e.id === 'cratere' ? 'nessuno' : 'non arriva a terra'; return r; }));
    this.disegna();
  }
  disegna() {
    const { M, carta } = this; if (!carta) return;
    for (const e of [...this.righe].sort((a, b) => b.raggio - a.raggio)) { let c = this.cerchi.get(e.id); if (!c) this.cerchi.set(e.id, c = M.circle(this.punto, { radius: 1, color: e.colore, weight: 3, dashArray: e.tratto, fillColor: e.colore, fillOpacity: e.tratto ? 0.05 : 0.13, interactive: false })); if (!(e.raggio > 0) || this.spenti.has(e.id)) { c.remove(); continue; } c.setLatLng(this.punto); c.setRadius(e.raggio); c.addTo(carta); c.bringToFront(); }
    this.scrivi_();
  }
  // raggi scritti in cima agli anelli, saltando quelli che si coprirebbero
  scrivi_() {
    const { M, carta } = this; if (!carta) return; for (const s of this.scritte) s.remove(); this.scritte = []; const c = carta.latLngToContainerPoint(this.punto), occupati = [c.y];
    for (const e of [...this.righe].filter(e => e.raggio > 0 && !this.spenti.has(e.id)).sort((a, b) => b.raggio - a.raggio)) { const p = carta.latLngToContainerPoint([this.punto[0] + e.raggio / 111320, this.punto[1]]); if (occupati.some(y => abs(y - p.y) < 21)) continue; occupati.push(p.y); const q = carta.containerPointToLatLng([c.x, p.y]), d = document.createElement('span'); d.textContent = lungo(e.raggio); d.style.color = e.colore; this.scritte.push(M.marker(q, { interactive: false, keyboard: false, icon: M.divIcon({ className: 'raggio', html: d, iconSize: [90, 18], iconAnchor: [45, 9] }) }).addTo(carta)); }
  }
  inquadra() { if (!this.carta) return; const r = max(...this.righe.filter(e => !this.spenti.has(e.id)).map(e => e.raggio), 300), a = r / 111320, b = a / max(0.05, cos(this.punto[0] * PI / 180)); this.carta.fitBounds([[max(-85, this.punto[0] - a), this.punto[1] - b], [min(85, this.punto[0] + a), this.punto[1] + b]], { padding: [14, 14], animate: false }); }
  // dopo un cambio di potenza o quota: si tocca lo zoom solo se gli anelli escono dallo schermo o diventano minuscoli
  adatta() { if (!this.carta) return; const s = this.carta.getSize(), m = 40075016 * cos(this.punto[0] * PI / 180) / 256 / 2 ** this.carta.getZoom(), q = max(...this.righe.filter(e => !this.spenti.has(e.id)).map(e => e.raggio), 300) / m / (min(s.x, s.y) / 2); if (q > 1.05 || q < 0.3) this.inquadra(); }
  async cerca(testo) {
    const q = piano(testo), L = $('m-trovati'), m = testo.trim().match(/^(-?\d+(?:[.,]\d+)?)\s*[;,\s]\s*(-?\d+(?:[.,]\d+)?)$/); let trovati = [];
    if (m && abs(+m[1].replace(',', '.')) <= 85 && abs(+m[2].replace(',', '.')) <= 180) trovati = [['Coordinate ' + m[1] + '; ' + m[2], '', +m[1].replace(',', '.'), +m[2].replace(',', '.')]];
    else if (q.length > 1) { this.luoghi ||= fetch('dati/luoghi.json').then(r => r.json()).then(d => d.l.map(x => [x[0], d.p[x[2]], x[3], x[4], piano(x[0]), piano(x[1])])); let d; try { d = await this.luoghi; } catch { this.luoghi = null; return; } if (piano($('m-cerca').value) !== q) return; const inizia = d.filter(x => x[4].startsWith(q) || x[5].startsWith(q)), dentro = d.filter(x => !inizia.includes(x) && (x[4] + ' ' + x[5]).includes(' ' + q)); trovati = [...inizia.filter(x => x[4] === q), ...inizia.filter(x => x[4] !== q), ...dentro].slice(0, 6); }
    L.replaceChildren(...trovati.map(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x[0] + (x[1] ? ', ' + x[1] : ''); b.onclick = () => { $('m-cerca').value = ''; L.replaceChildren(); L.hidden = true; this.sposta({ lat: x[2], lng: x[3] }, x[1] ? x[0] : ''); this.inquadra(); }; return b; }));
    if (!trovati.length && q.length > 1) { const p = document.createElement('p'); p.textContent = 'Non è tra le città in elenco. Cerca la più vicina, poi sposta il punto sulla mappa.'; L.append(p); } L.hidden = !L.children.length;
  }
  comandi() {
    const cambia = (kt, quota) => { this.kt = max(0.01, min(1e5, kt)); this.quota = max(0, min(quotaMassima(this.kt), quota)); this.mostra(); };
    $('m-esempi').replaceChildren(new Option('Esempi', '-1'), ...ESEMPI.map((e, i) => new Option(`${e[0]}, ${potenza(e[1])}`, i))); $('m-esempi').onchange = () => { const e = ESEMPI[$('m-esempi').value]; if (e) { cambia(e[1], e[2]); this.adatta(); } };
    $('m-kt').oninput = () => cambia(+(10 ** +$('m-kt').value).toPrecision(3), this.quota); $('m-q').oninput = () => cambia(this.kt, +$('m-q').value); for (const k of ['m-kt', 'm-q']) $(k).onchange = () => this.adatta();
    $('m-nkt').onchange = () => { const v = +$('m-nkt').value; cambia(v > 0 ? v : this.kt, this.quota); this.adatta(); }; $('m-nq').onchange = () => { cambia(this.kt, +$('m-nq').value || 0); this.adatta(); };
    $('m-suolo').onclick = () => { cambia(this.kt, 0); this.adatta(); }; $('m-largo').onclick = () => { cambia(this.kt, round(quotaMigliore(this.kt) / 10) * 10); this.adatta(); };
    $('m-tutti').onclick = () => this.inquadra(); $('m-apri').onclick = () => { this.dati.mappa = true; this.scrivi(); this.avvia(); }; $('m-scena').onclick = () => { $('mappa').close(); this.usa(this.kt, this.quota); };
    $('m-riduci').onclick = () => { const v = $('mappa').classList.toggle('largo'); $('m-riduci').textContent = v ? 'Mostra i dati' : 'Solo mappa'; this.carta?.invalidateSize(); };
    $('m-cerca').oninput = () => this.cerca($('m-cerca').value); $('m-cerca').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('m-trovati').querySelector('button')?.click(); } };
  }
}
