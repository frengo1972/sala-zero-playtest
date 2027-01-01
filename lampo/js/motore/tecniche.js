// Sala Zero, motore 1.6.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Interruttori delle tecniche grafiche. Ogni tecnica si accende e si spegne da sola; un profilo è una combinazione
// di interruttori e di misure (campioni, passi, risoluzione). Le scelte a mano valgono sopra il profilo.
// Non conosce gli shader: il gioco chiede accesa('riflessi') o misura('riflessi') a ogni fotogramma.
export class Tecniche {
  // elenco: { id: { nome, nota } } · profili: { nome: { id: 0 (spenta) oppure numero di campioni, passi o 1 } } · scelte: { id: true/false }
  constructor(elenco, profili, profilo, scelte = {}) { Object.assign(this, { elenco, profili, scelte }); this.usa(profilo); }
  usa(profilo) { this.profilo = this.profili[profilo] ? profilo : Object.keys(this.profili)[0]; }
  accesa(id) { return this.scelte[id] ?? !!this.profili[this.profilo][id]; }
  // misura della tecnica nel profilo; se il profilo la tiene spenta e chi gioca la accende, vale la più piccola degli altri profili
  misura(id) {
    if (!this.accesa(id)) return 0;
    return this.profili[this.profilo][id] || Math.min(...Object.values(this.profili).map(p => p[id]).filter(Boolean)) || 1;
  }
  imposta(id, v) { if (v === !!this.profili[this.profilo][id]) delete this.scelte[id]; else this.scelte[id] = v; }
  ripristina() { for (const k in this.scelte) delete this.scelte[k]; }
  // Riempie un contenitore con una casella per tecnica. `cambiata` riceve l'id dopo ogni scelta.
  pannello(dove, cambiata = () => {}) {
    const fai = () => dove.replaceChildren(...Object.entries(this.elenco).map(([id, t]) => {
      const r = document.createElement('label'), c = document.createElement('input'), s = document.createElement('span');
      c.type = 'checkbox'; c.checked = this.accesa(id); c.dataset.tecnica = id; s.textContent = t.nome; if (t.nota) r.title = t.nota;
      c.onchange = () => { this.imposta(id, c.checked); cambiata(id); }; r.append(c, s); return r;
    }));
    fai(); return fai;
  }
}
