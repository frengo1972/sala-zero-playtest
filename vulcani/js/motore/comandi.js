// Sala Zero, motore 1.2.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Pulsante che nasconde tutti i comandi e li riporta, per lasciare lo schermo alla simulazione. Tasto N.
// dove: selettore dei contenitori in cui mettere il pulsante; nascondi: selettore di ciò che sparisce.
// attivo(): vero quando c'è una simulazione da guardare; quando diventa falso (menu, esito) i comandi tornano da soli.
// cambia(nascosti): avviso al gioco, per esempio per ricentrare la vista.
// Si usa visibility, non display: il pulsante resta esattamente dov'era anche se il suo contenitore sparisce.
export function comandi({ dove, nascondi, attivo = () => true, cambia = () => {} }) {
  const radice = document.documentElement, TESTI = { it: ['Nascondi i comandi', 'Mostra i comandi'], en: ['Hide controls', 'Show controls'] };
  let nascosti = false;
  const stile = document.createElement('style');
  stile.textContent = `.sz-comandi{flex:none;display:inline-grid;place-items:center;width:44px;min-width:44px;height:44px;min-height:44px;padding:0;pointer-events:auto;touch-action:manipulation}
.sz-comandi svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sz-comandi .dentro,.senza-comandi .sz-comandi .fuori{display:none}.senza-comandi .sz-comandi .dentro{display:inline}
.senza-comandi :is(${nascondi}){visibility:hidden!important}
.senza-comandi .sz-comandi{visibility:visible!important;opacity:.6}.senza-comandi .sz-comandi:is(:hover,:focus-visible){opacity:1}`;
  document.head.append(stile);
  const bottoni = [...document.querySelectorAll(dove)].map(el => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sz-comandi';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fuori" d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/><path class="dentro" d="M4 7h9M18 7h2M4 17h2M11 17h9M15.5 4.5v5M8.5 14.5v5"/></svg>';
    // Dopo un tocco il pulsante lascia il fuoco: altrimenti la barra spaziatrice lo premerebbe di nuovo durante il gioco.
    b.addEventListener('click', e => { imposta(!nascosti); if (e.detail) b.blur(); });
    el.append(b);
    return b;
  });
  const scrivi = () => { const t = (TESTI[radice.lang] || TESTI.it)[+nascosti]; for (const b of bottoni) { b.title = t + ' (N)'; b.setAttribute('aria-label', t); } };
  function imposta(v) {
    v = v && attivo();
    if (v === nascosti) return;
    nascosti = v; radice.classList.toggle('senza-comandi', v); scrivi(); cambia(v);
  }
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'n' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input:not([type=range],[type=checkbox]),select,textarea') || document.querySelector('dialog[open]') || !attivo()) return;
    e.preventDefault(); imposta(!nascosti);
  });
  new MutationObserver(() => { if (nascosti && !attivo()) imposta(false); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(scrivi).observe(radice, { attributes: true, attributeFilter: ['lang'] });
  scrivi();
  return { get nascosti() { return nascosti; }, imposta };
}
