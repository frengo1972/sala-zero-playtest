// Sala Zero, motore 1.5.1. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Conto Sala Zero, facoltativo: accesso con Google o con email e password, e un salvataggio per gioco su Supabase.
// Un solo accesso vale per tutti i giochi dello stesso sito. Senza accesso non parte nessuna richiesta, salvo quella di
// disponibile(), che il gioco chiama solo quando il giocatore apre la pagina del conto.
// Database e regole: conto/README.md.
const tecnico = async email => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email.trim().toLowerCase())))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 40) + '@frengo1972.github.io';
// 16 segni senza quelli che si confondono (i, l, o, 0, 1): circa 79 bit.
export function nuovaPassword() { const s = 'abcdefghjkmnpqrstuvwxyz23456789', r = []; while (r.length < 16) for (const x of crypto.getRandomValues(new Uint8Array(32))) if (x < 248 && r.length < 16) r.push(s[x % 31]); return r.join('').replace(/(.{4})(?=.)/g, '$1-'); }
export function conto({ url, chiave, gioco, libreria, leggi, unisci, stato = () => {} }) {
  const POSTO = 'sala-zero-conto';
  let promessa, revisione = 0, utente = null, timer = 0, inCorso = null, sporco = false;
  const ricorda = () => { try { return !!localStorage.getItem(POSTO); } catch { return false; } };
  const cliente = () => promessa ??= new Promise((ok, no) => {
    const crea = () => { try { ok(window.supabase.createClient(url, chiave, { auth: { storageKey: POSTO, flowType: 'pkce', detectSessionInUrl: true, persistSession: true } })); } catch (e) { no(e); } };
    if (window.supabase) return crea();
    const s = document.createElement('script'); s.src = libreria; s.onload = crea; s.onerror = () => no(new Error('rete')); document.head.append(s);
  }).catch(e => { promessa = null; throw e; });
  const rpc = async (nome, dati) => { const r = await (await cliente()).rpc(nome, dati); if (r.error) { if (r.error.code === '42501') await chiudi(); throw r.error; } return r.data; };
  // Il database rifiuta chi non ha più una sessione valida, per esempio dopo l'eliminazione del conto da un altro dispositivo.
  async function chiudi() { await esci(); stato('chiuso'); }
  async function esci() { clearTimeout(timer); utente = null; revisione = 0; try { await (await cliente()).auth.signOut({ scope: 'local' }); } catch { /* il servizio può non rispondere: l'accesso si toglie comunque da qui */ } try { localStorage.removeItem(POSTO); } catch { /* memoria negata */ } stato('fuori'); }

  // Legge, unisce e riscrive. Se nel frattempo un altro dispositivo ha salvato, ricomincia dalla sua versione.
  async function giro() {
    for (let i = 0; i < 4; i++) {
      sporco = false;
      const r = (await rpc('sz_leggi', { p_gioco: gioco }))?.[0];
      revisione = r?.revisione || 0;
      if (r) unisci(r.dati);
      const nuova = await rpc('sz_salva', { p_gioco: gioco, p_dati: leggi(), p_revisione: revisione });
      if (nuova > 0) { revisione = nuova; return; }
    }
    throw new Error('conflitto');
  }
  function sincronizza() {
    if (!utente) return Promise.resolve(false);
    if (inCorso) { sporco = true; return inCorso; }
    stato('salvo');
    return inCorso = giro().then(() => { stato('salvato'); return true; }, () => { if (utente) stato('errore'); return false; }).finally(() => { inCorso = null; if (sporco) cambiato(); });
  }
  function cambiato() { if (!utente) return; clearTimeout(timer); timer = setTimeout(sincronizza, 4000); }

  async function entra(sessione) { utente = sessione?.user && !sessione.user.is_anonymous ? { id: sessione.user.id, email: sessione.user.user_metadata?.email_dichiarata || sessione.user.email, google: sessione.user.app_metadata?.provider === 'google' } : null; stato(utente ? 'dentro' : 'fuori'); if (utente) await sincronizza(); return utente; }
  const via = () => location.origin + location.pathname;
  return {
    get utente() { return utente; },
    // Da chiamare all'avvio: carica la libreria solo se c'è già un accesso o si torna da Google.
    async avvia() {
      const q = new URLSearchParams(location.search), torna = q.has('code') || q.has('error_description');
      if (!torna && !ricorda()) return null;
      try { const c = await cliente(), r = await c.auth.getSession(); if (torna) history.replaceState(null, '', via() + location.hash); if (!torna && !r.data.session) { if (r.error?.name === 'AuthRetryableFetchError') throw r.error; await chiudi(); return null; } return await entra(r.data.session); } catch { stato('errore'); return null; }
    },
    // Quali accessi sono accesi nel progetto: il gioco mostra solo quelli.
    async disponibile() { const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: chiave }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('rete'); const j = await r.json(), e = j.external || {}; return { google: !!e.google, email: !!e.email && !!j.mailer_autoconfirm }; },
    async conGoogle() { const r = await (await cliente()).auth.signInWithOAuth({ provider: 'google', options: { redirectTo: via() } }); if (r.error) throw r.error; },
    // Finché il sito non manda email, l'indirizzo non è verificato: chiunque potrebbe scrivere quello di un altro. Per questo non
    // diventa l'indirizzo dell'utente su Supabase, che lo unirebbe da solo all'accesso Google del vero titolare: si usa un
    // indirizzo tecnico ricavato dall'originale, e l'originale resta nei metadati come "dichiarato".
    async registra(email) {
      const password = nuovaPassword(), r = await (await cliente()).auth.signUp({ email: await tecnico(email), password, options: { data: { email_dichiarata: email.trim() } } });
      if (r.error) throw r.error; if (!r.data.session) throw new Error('conferma');
      return { password, entra: () => entra(r.data.session) };
    },
    async conPassword(email, password) { const r = await (await cliente()).auth.signInWithPassword({ email: await tecnico(email), password: password.trim() }); if (r.error) throw r.error; return entra(r.data.session); },
    async cambiaPassword(password) { const r = await (await cliente()).auth.updateUser({ password }); if (r.error) throw r.error; },
    esci,
    async elimina() { await rpc('sz_elimina_conto', {}); await esci(); },
    sincronizza, cambiato,
  };
}
