# Sala Zero Playtest

Qui si raccolgono le versioni candidate e gli esiti delle prove. Il catalogo giocabile è su [Sala Zero](https://frengo1972.github.io/sala-zero/).

## Versioni da provare

### Tempeste di Giove · versione 0.2.1

[Gioca a Tempeste di Giove](https://frengo1972.github.io/sala-zero-playtest/tempeste-di-giove/?v=0.2.1) (lab `1ce32a0`, ramo di prova `6bf860c`). La banda scura del getto verso ovest entra da est attorno a 20° S. Una sorgente parametrizzata preleva pigmento dal bordo della Macchia e lo immette nel flusso verso est attorno a 25°–26° S. Il preset Hubble, la mappa a 360° e la sezione verticale introdotti nella 0.2.0 restano disponibili. Salvataggio delle stelle compatibile.

Verificati desktop e viewport da 390 px con Chromium. Nel sito pubblicato sono visibili la banda scura e il filamento rossastro. Verificato anche il caricamento dell’immagine Hubble nella guida. Il percorso e la durata del rilascio del pigmento restano una rappresentazione semplificata dei fenomeni osservati.

### Orizzonte · versione 0.2.0

[Gioca a Orizzonte](https://frengo1972.github.io/sala-zero-playtest/orizzonte/), aggiornata il 7 dicembre 2026 (lab `5ae8369`, playtest `d9fb295`; la 0.1.0 era lab `3a0f075`, playtest `aee1764`). Novità della 0.2.0: Osservatorio con il simulatore libero, menu di lato che lasciano visibile il buco nero, sezione “Come funziona” con matematica e laboratorio interattivo dei raggi. Salvataggi della 0.1.0 compatibili. Arcade per tutti (10+) attorno a un buco nero, con la luce calcolata sulle geodetiche di Schwarzschild in WebGL2. Quattro modalità a livelli: Orbita (6), Tiro curvo (8), Fionda (6), Sentinella (6). Pubblicati solo `orizzonte/index.html` e l’aggiornamento dell’indice. Salvataggio dedicato `orizzonte-v1-playtest`.

Su decisione del proprietario del 7 dicembre 2026 la stessa versione è pubblicata anche nel [catalogo](https://frengo1972.github.io/sala-zero/orizzonte/) prima dell’esito della prova; le correzioni che emergono qui passeranno al catalogo con una nuova versione. Verifica tecnica locale con Chromium/Playwright su desktop e telefono senza errori JavaScript; tutti i livelli di Tiro curvo e Fionda risultano risolvibili con una ricerca automatica. Da provare: leggibilità della sezione “Come funziona” su telefono, fluidità sui telefoni (la risoluzione si adatta da sola), chiarezza delle manovre in Orbita, difficoltà degli ultimi due livelli di Tiro curvo, comprensione del “colpo di lente” in Sentinella.

### Bella Pizza · versione 0.1.0

[Gioca a Bella Pizza](https://frengo1972.github.io/sala-zero-playtest/bella-pizza/), inviata il 28 novembre 2026 (lab `3486253`, playtest `bd57330`). Pizzeria in tempo reale per tutti (10+), quattro ricette, mance, miglioramenti serali e musica originale gratuita. Pubblicati solo `bella-pizza/index.html` e l’aggiornamento dell’indice. Salvataggio dedicato `bella-pizza-v1-playtest`, tra un turno e l’altro.

Verifica tecnica locale con Chromium/Playwright: desktop 1440×1050 e telefono touch 390×844, 360×740 e 844×390; servizio corretto/errato, mance, chiusura e costi, salvataggio, acquisti, pausa, tastiera, touch e audio superati senza errori JavaScript. Pagina pubblicata verificata anche online con Playwright su desktop e telefono: primo servizio e raccolta mance superati senza errori JavaScript. Le ricette fuori menù sono bloccate prima della cottura e possono essere corrette. Da provare: chiarezza del primo minuto, difficoltà delle giornate, gradimento di grafica e musica. Il turno in corso riparte da zero alla ricarica della pagina.


### Bolle di Pelo · prototipo 0.1.0

[Gioca a Bolle di Pelo](https://frengo1972.github.io/sala-zero-playtest/bolle-di-pelo/), inviato il 22 novembre 2026 (laboratorio `3b1f055`, ramo `playtest` `1fc7aef`). Gestionale a turni per tutti: un negozio di toelettatura per cani, gatti e coniglietti. Grafica provvisoria, niente audio: si prova solo la meccanica. Da provare in particolare: se si capisce perché un giorno si guadagna o si perde, se i consigli aiutano a cambiare prezzi e squadra, se crescere (aiutanti, postazioni, trasloco) è una scelta interessante e se la partita da 30 giornate ha la durata giusta. Salvataggio dedicato `bolle-di-pelo-v1-playtest`.

### Impero a luci rosse V2 · 18+

[Gioca a Impero a luci rosse V2](https://frengo1972.github.io/sala-zero-playtest/impero-luci-rosse-v2/) e prova la classifica ospite. Il sito di test viene pubblicato dal ramo `playtest`. Le partite e i profili ospite di prova hanno chiavi di salvataggio dedicate.

## Esiti

### Tempeste di Giove 0.1.3 · rilasciata il 9 dicembre 2026

[Gioca a Tempeste di Giove su Sala Zero](https://frengo1972.github.io/sala-zero/tempeste-di-giove/), commit pubblico `6bda1f0`. Il candidato resta raggiungibile nel sito di prova.

Provata il 9 dicembre 2026 (lab `92567f2`, ramo di prova `1762af6`). La suite su Chromium desktop e viewport iPhone 13 ha verificato l’avvio, il ricentramento e il cambio vista. Sul sito di prova sono stati verificati il raccordo delle nubi nel primo piano e sul disco intero e il comando Apporto in quota, senza errori di console. Nella replica numerica il vortice è rimasto misurabile a 90 giorni su griglia 256 × 54. I progressi del playtest restano nella chiave `tempeste-di-giove-v1-playtest`. Nessuna segnalazione bloccante aperta. La scia a nord-ovest e il meccanismo della pigmentazione restano oggetto di confronto scientifico. Rilascio approvato dal proprietario.

### Pettea 0.3.0 · rilasciata il 22 novembre 2026

Provata dal 22 novembre 2026 (laboratorio `32696b0`, ramo `playtest` `569c2cc`). Nessuna segnalazione aperta; rilascio approvato dal proprietario. Pubblicata nel [catalogo](https://frengo1972.github.io/sala-zero/pettea/) con il commit `961053f` di `sala-zero`, con la chiave di salvataggio definitiva `pettea-v1`. Resta provabile qui fino al prossimo aggiornamento del ramo `playtest`.

## Segnalazioni

Apri una [segnalazione](https://github.com/frengo1972/sala-zero-playtest/issues/new) indicando gioco, versione, dispositivo, browser e passaggi per riprodurre il problema. Uno screenshot è utile quando il problema è visivo.

## Controlli prima del rilascio

- Avvio dal catalogo e accesso diretto al gioco.
- Comandi, orientamento e leggibilità su telefono e computer.
- Partita nuova, salvataggio, ripresa e compatibilità dichiarata con la versione precedente.
- Conclusione di una sessione e classifica, se presente.
- Collegamenti, crediti degli asset e corrispondenza tra la versione provata e quella destinata alla pubblicazione.
