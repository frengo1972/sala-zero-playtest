// Sala Zero, motore 1.2.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Ciclo di gioco. Chiama fotogramma(dt, ora, ms): dt in secondi con un massimo, ms l'intervallo vero.
// A pagina nascosta si ferma e al ritorno riparte da zero, senza recuperare il tempo perso.
export function ciclo(fotogramma, { massimo = 0.05 } = {}) {
  let prima = 0;
  document.addEventListener('visibilitychange', () => { prima = 0; });
  const giro = ora => {
    requestAnimationFrame(giro);
    if (document.hidden) return;
    const ms = prima ? Math.max(0, ora - prima) : 1000 / 60;
    prima = ora;
    fotogramma(Math.min(massimo, ms / 1000), ora, ms);
  };
  requestAnimationFrame(giro);
}
