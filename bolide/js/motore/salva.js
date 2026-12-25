// Sala Zero, motore 1.2.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Salvataggi in localStorage. Il sito di prova e il catalogo stanno sulla stessa origine: la chiave di prova
// prende il suffisso -playtest, così le prove non toccano i progressi veri. La chiave pubblica non cambia.
export function archivio(chiave, base = {}) {
  const k = chiave + (location.pathname.includes('playtest') ? '-playtest' : '');
  let letto = null;
  try { letto = JSON.parse(localStorage.getItem(k)); } catch { /* assente, illeggibile o memoria negata */ }
  const dati = Object.assign(base, letto && typeof letto === 'object' && !Array.isArray(letto) ? letto : {});
  return { chiave: k, dati, scrivi() { try { localStorage.setItem(k, JSON.stringify(dati)); return true; } catch { return false; } } };
}
