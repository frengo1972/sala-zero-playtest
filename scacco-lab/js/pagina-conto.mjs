import { conto } from './motore/conto.js';

// Conto acceso anche nel catalogo pubblico per decisione del proprietario, 28 dicembre 2026. Con false si spegne solo lì.
// Senza conto non parte nessuna richiesta.
const CATALOGO = true;
export const CONTO = CATALOGO || !location.pathname.startsWith('/sala-zero/');
const $ = id => document.getElementById(id);
const CHIUSO = 'L’accesso non è più valido, forse perché il conto è stato eliminato da un altro dispositivo. I progressi restano qui.';

// Finestra del conto Sala Zero: registrazione, accesso, stato del salvataggio, eliminazione.
export function collegaConto(errori, aggiorna) {
  if (!CONTO) return { cambiato() {} };
  let stato = 'fuori';
  let anni = null;
  const servizio = conto({
    url: 'https://tgmwoabfbucvmbqtjilh.supabase.co', chiave: 'sb_publishable_aAWdgTZFYd6tsCqR0H8gtQ_XlDUm7Ez',
    gioco: 'scacco-lab' + (location.pathname.includes('playtest') ? '-playtest' : ''), libreria: 'js/vendor/supabase.js',
    leggi: () => errori.daSalvare(), unisci: dati => errori.unisci(dati),
    stato: nuovo => { stato = nuovo; mostra(); if (nuovo === 'salvato') aggiorna(); },
  });
  const avviso = testo => { $('account-error').textContent = testo; };
  const spiega = errore => {
    const messaggio = String(errore?.message || '').toLowerCase();
    if (errore?.code === 'user_already_exists' || messaggio.includes('already')) avviso('Questo indirizzo è già registrato. Scrivi la password e tocca «Entra».');
    else if (errore?.code === 'invalid_credentials' || messaggio.includes('invalid login')) avviso('Indirizzo o password non corretti.');
    else if (errore?.status === 429 || messaggio.includes('rate')) avviso('Troppi tentativi. Riprova tra qualche minuto.');
    else avviso('Il servizio non risponde. Riprova tra poco: i progressi restano su questo dispositivo.');
  };
  const prova = azione => async () => {
    avviso('');
    try { await azione(); } catch (errore) { spiega(errore); }
  };
  const consenso = () => {
    if ($('account-consent').checked) return true;
    avviso(anni === null ? 'Prima rispondi: hai almeno 14 anni?' : anni ? 'Conferma di aver letto come vengono trattati i dati.' : 'Serve la conferma di un genitore.');
    return false;
  };
  const indirizzo = () => {
    const email = $('account-email').value.trim();
    if (/^\S+@\S+\.\S+$/.test(email)) return email;
    avviso('Scrivi un indirizzo email completo.');
    return null;
  };

  function mostra() {
    const utente = servizio.utente;
    $('account').textContent = utente ? stato === 'errore' ? 'Non salvato' : 'Conto attivo' : 'Conto';
    $('account-in').hidden = !utente;
    $('account-out').hidden = Boolean(utente) || !$('account-password-box').hidden;
    if (utente) $('account-who').textContent = 'Sei dentro come ' + utente.email + '.';
    $('account-status').textContent = {
      salvo: 'Sto salvando.', salvato: 'Errori e progressi salvati online.', chiuso: CHIUSO,
      errore: 'Salvataggio non riuscito. I progressi restano su questo dispositivo.',
    }[stato] || '';
  }

  async function apri() {
    avviso('');
    $('account-password-box').hidden = true;
    mostra();
    $('account-dialog').showModal();
    if (servizio.utente) return;
    $('account-form').hidden = true;
    $('account-wait').hidden = false;
    $('account-wait').textContent = 'Controllo il servizio.';
    try {
      const accessi = await servizio.disponibile();
      $('account-google').hidden = !accessi.google;
      $('account-mail').hidden = !accessi.email;
      const aperto = accessi.google || accessi.email;
      $('account-form').hidden = !aperto;
      $('account-wait').hidden = aperto;
      $('account-wait').textContent = 'La registrazione non è ancora aperta.';
    } catch {
      $('account-wait').textContent = 'Il servizio non risponde. Riprova tra poco: i progressi restano su questo dispositivo.';
    }
  }

  for (const radio of document.querySelectorAll('[name=account-age]')) {
    radio.addEventListener('change', () => {
      anni = radio.value === 'si';
      $('account-consent').checked = false;
      $('account-consent-row').hidden = false;
      $('account-consent-text').textContent = anni ? 'Ho letto come vengono trattati i dati.'
        : 'Sono il genitore: ho letto come vengono trattati i dati e do il consenso.';
      avviso('');
    });
  }
  $('account').hidden = false;
  $('account').addEventListener('click', () => void apri());
  $('account-google').addEventListener('click', prova(async () => { if (consenso()) await servizio.conGoogle(); }));
  $('account-register').addEventListener('click', prova(async () => {
    const email = consenso() && indirizzo();
    if (!email) return;
    const nuovo = await servizio.registra(email);
    $('account-new-password').value = nuovo.password;
    $('account-password-box').hidden = false;
    $('account-saved').onclick = prova(async () => {
      await nuovo.entra();
      $('account-new-password').value = '';
      $('account-password-box').hidden = true;
      mostra();
    });
    mostra();
  }));
  $('account-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('account-new-password').value);
      avviso('Password copiata.');
    } catch {
      $('account-new-password').select();
      avviso('Copia a mano la password selezionata.');
    }
  });
  $('account-login').addEventListener('submit', event => {
    event.preventDefault();
    void prova(async () => {
      const email = indirizzo();
      if (!email) return;
      await servizio.conPassword(email, $('account-password').value);
      $('account-password').value = '';
    })();
  });
  $('account-sync').addEventListener('click', () => void servizio.sincronizza());
  $('account-exit').addEventListener('click', prova(() => servizio.esci()));
  $('account-delete').addEventListener('click', prova(async () => {
    if (!confirm('Eliminare il conto Sala Zero e i progressi salvati online, per tutti i giochi? Non puoi annullare. I progressi su questo dispositivo restano.')) return;
    await servizio.elimina();
    avviso('Conto eliminato.');
  }));
  // Se la password non è ancora stata salvata, la finestra non si chiude per sbaglio con Esc.
  $('account-dialog').addEventListener('cancel', event => { if (!$('account-password-box').hidden) event.preventDefault(); });
  void servizio.avvia();
  return servizio;
}
