// Guide di strategia: passi da osservare sulla scacchiera e una prova finale. Muove sempre il Bianco.
// Frecce: [da, a]. Case: caselle da evidenziare. Soluzioni: mosse accettate, in notazione da-a.
export const gruppi = ['Le basi', 'Tattica', 'Strategia', 'Finali'];

export const guide = [
  {
    id: 'metodo', gruppo: 0, titolo: 'Che cosa guardare prima di muovere',
    passi: [
      { fen: 'rnb1k1nr/pppp1ppp/5q2/2b1p3/4P3/P1N5/1PPP1PPP/R1BQKBNR w KQkq - 1 4', testo: 'Prima domanda: che cosa minaccia l’ultima mossa del Nero? Qui donna e alfiere puntano insieme su f2, accanto al tuo re.', frecce: [['f6', 'f2'], ['c5', 'f2']], case: ['f2'] },
      { fen: 'rnb1k1nr/pppp1ppp/5q2/2b1p3/4P3/P1N5/1PPP1PPP/R1BQKBNR w KQkq - 1 4', testo: 'Seconda domanda: quali scacchi, catture e minacce hai tu? Terza domanda: dopo la tua mossa, tutti i tuoi pezzi sono al sicuro?', case: ['f2'] },
    ],
    prova: { fen: 'rnb1k1nr/pppp1ppp/5q2/2b1p3/4P3/P1N5/1PPP1PPP/R1BQKBNR w KQkq - 1 4', obiettivo: 'Il Nero minaccia matto in f2. Fermalo senza perdere pedoni.', indizio: 'Puoi chiudere la strada alla donna nera o difendere f2 con un altro pezzo.', successo: 'Il matto in f2 non c’è più. Fatti sempre le tre domande prima di muovere.', soluzioni: ['g1f3', 'g1h3', 'd1e2', 'd1f3'] },
  },
  {
    id: 'sviluppo', gruppo: 0, titolo: 'Centro e sviluppo',
    passi: [
      { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', testo: 'Le quattro case centrali sono le più importanti: da lì i pezzi arrivano ovunque. Occupale con i pedoni e o d.', frecce: [['e2', 'e4'], ['d2', 'd4']], case: ['d4', 'e4', 'd5', 'e5'] },
      { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', testo: 'Poi fai uscire cavalli e alfieri, uno per mossa. Non muovere due volte lo stesso pezzo e non portare fuori presto la donna.', case: ['f3', 'c4'] },
    ],
    prova: { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', obiettivo: 'Sviluppa un cavallo e attacca il pedone in e5.', indizio: 'Il cavallo in g1 può raggiungere una casa da cui controlla e5.', successo: 'Hai fatto due cose con una mossa: un pezzo in gioco e una minaccia.', soluzioni: ['g1f3'] },
  },
  {
    id: 'arrocco', gruppo: 0, titolo: 'Metti il re al sicuro',
    passi: [
      { fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', testo: 'Al centro il re è esposto, perché lì si aprono le colonne. Con l’arrocco il re va al riparo dietro i pedoni e la torre entra in gioco.', frecce: [['e1', 'g1'], ['h1', 'f1']] },
      { fen: 'r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQ1RK1 w - - 1 6', testo: 'Dopo l’arrocco lascia fermi i pedoni f, g e h, se puoi. Sono il muro del tuo re.', case: ['f2', 'g2', 'h2'] },
    ],
    prova: { fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', obiettivo: 'Arrocca dal lato corto.', indizio: 'Seleziona il re e spostalo di due case verso la torre in h1.', successo: 'Il re è al sicuro e la torre è pronta.', soluzioni: ['e1g1'] },
  },
  {
    id: 'indifesi', gruppo: 1, titolo: 'Pezzi indifesi',
    passi: [
      { fen: '4k3/pp3ppp/2p5/3n4/6b1/8/PPP2PPP/3QK3 w - - 0 1', testo: 'Prima di catturare, conta: quanti attaccano quella casa e quanti la difendono? Il cavallo in d5 è difeso dal pedone c6: se lo prendi con la donna, la perdi.', frecce: [['d1', 'd5'], ['c6', 'd5']], case: ['d5'] },
      { fen: '4k3/pp3ppp/2p5/3n4/6b1/8/PPP2PPP/3QK3 w - - 0 1', testo: 'Un pezzo attaccato e senza difesa si dice «in presa». Cercalo a ogni mossa, tra i pezzi del Nero e tra i tuoi.' },
    ],
    prova: { fen: '4k3/pp3ppp/2p5/3n4/6b1/8/PPP2PPP/3QK3 w - - 0 1', obiettivo: 'Cattura il pezzo nero senza difesa.', indizio: 'Guarda la diagonale della donna, da d1 verso h5.', successo: 'L’alfiere in g4 non era difeso: hai guadagnato un pezzo intero.', soluzioni: ['d1g4'] },
  },
  {
    id: 'forchetta', gruppo: 1, titolo: 'La forchetta',
    passi: [
      { fen: '4k3/8/8/2r1q3/3P4/2P5/8/6K1 b - - 0 1', testo: 'Una forchetta attacca due pezzi con una mossa sola. Qui il pedone in d4 attacca torre e donna: il Nero ne salva uno e tu prendi l’altro.', frecce: [['d4', 'c5'], ['d4', 'e5']], case: ['c5', 'e5'] },
      { fen: 'q3k3/8/8/3N4/8/8/8/6K1 w - - 0 1', testo: 'Il cavallo è il maestro della forchetta. Cerca una casa da cui dà scacco e attacca anche un altro pezzo.', case: ['e8', 'a8'] },
    ],
    prova: { fen: 'q3k3/8/8/3N4/8/8/8/6K1 w - - 0 1', obiettivo: 'Attacca re e donna con la stessa mossa.', indizio: 'Dal cavallo in d5 prova le case raggiungibili sulla settima traversa.', successo: 'Il Nero deve rispondere allo scacco e tu catturi la donna.', soluzioni: ['d5c7'] },
  },
  {
    id: 'inchiodatura', gruppo: 1, titolo: 'L’inchiodatura',
    passi: [
      { fen: 'r1bqkbnr/ppp2ppp/2np4/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 1 4', testo: 'Il cavallo in c6 è inchiodato: se si muove, il re finisce sotto scacco. Un pezzo inchiodato al re non può spostarsi e difende male.', frecce: [['b5', 'e8']], case: ['c6'] },
    ],
    prova: { fen: 'r1bqkbnr/ppp2ppp/2np4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 4', obiettivo: 'Inchioda il cavallo in c6 al suo re.', indizio: 'Serve un pezzo sulla diagonale da a4 a e8.', successo: 'Il cavallo in c6 non può più muoversi. Ora puoi attaccarlo ancora.', soluzioni: ['f1b5'] },
  },
  {
    id: 'infilata', gruppo: 1, titolo: 'L’infilata',
    passi: [
      { fen: '3q4/8/8/3k4/8/8/8/3RK3 b - - 0 1', testo: 'Nell’infilata attacchi il pezzo più importante, che deve spostarsi. Dietro di lui, sulla stessa linea, ce n’è un altro da catturare.', frecce: [['d1', 'd8']], case: ['d5', 'd8'] },
    ],
    prova: { fen: '3q4/8/8/3k4/8/8/8/R3K3 w - - 0 1', obiettivo: 'Dai scacco e preparati a catturare la donna.', indizio: 'Re e donna neri sono sulla colonna d. Porta lì la torre, vicino al tuo re.', successo: 'Il re deve lasciare la colonna o avvicinarsi, e la torre punta alla donna.', soluzioni: ['a1d1'] },
  },
  {
    id: 'traversa', gruppo: 1, titolo: 'Il matto sull’ultima traversa',
    passi: [
      { fen: '4R1k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', testo: 'Il re nero è chiuso dai suoi stessi pedoni. Una torre sull’ottava traversa dà scacco matto.', frecce: [['e8', 'g8']], case: ['f7', 'g7', 'h7'] },
      { fen: '4r1k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', testo: 'Vale anche contro di te. Se le torri possono arrivare sulla tua prima traversa, muovi un pedone, per esempio in h3, e dai aria al re.', frecce: [['h2', 'h3']], case: ['h2'] },
    ],
    prova: { fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', obiettivo: 'Dai scacco matto in una mossa.', indizio: 'Nessun pezzo nero difende l’ottava traversa.', successo: 'I pedoni neri hanno bloccato la fuga del loro re.', soluzioni: ['e1e8'] },
  },
  {
    id: 'colonna', gruppo: 2, titolo: 'Torri sulle colonne aperte',
    passi: [
      { fen: 'r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1', testo: 'Una colonna senza pedoni è aperta: qui lo sono d ed e. Dietro un pedone la torre è ferma, su una colonna aperta controlla tutta la scacchiera.', case: ['d1', 'e1'] },
      { fen: 'r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/3RR1K1 w - - 0 1', testo: 'Dalla colonna aperta la torre può entrare in settima traversa e attaccare i pedoni da vicino.', frecce: [['d1', 'd7'], ['e1', 'e7']] },
    ],
    prova: { fen: 'r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1', obiettivo: 'Porta una torre su una colonna aperta.', indizio: 'Le colonne d ed e non hanno pedoni.', successo: 'La torre controlla la colonna. Se puoi, aggiungi l’altra torre.', soluzioni: ['a1d1', 'a1e1', 'f1d1', 'f1e1'] },
  },
  {
    id: 'avamposto', gruppo: 2, titolo: 'Un avamposto per il cavallo',
    passi: [
      { fen: 'r4rk1/pp3ppp/3p1b2/8/4P3/2N5/PPP2PPP/R4RK1 w - - 0 1', testo: 'La casa d5 è un avamposto: il pedone e4 la difende e nessun pedone nero può attaccarla. Un cavallo lì vale molto di più.', frecce: [['e4', 'd5']], case: ['d5'] },
    ],
    prova: { fen: 'r4rk1/pp3ppp/3p1b2/8/4P3/2N5/PPP2PPP/R4RK1 w - - 0 1', obiettivo: 'Porta il cavallo sull’avamposto.', indizio: 'Cerca la casa centrale difesa dal pedone e4 e libera da pedoni nemici.', successo: 'Il cavallo domina il centro e attacca anche l’alfiere in f6.', soluzioni: ['c3d5'] },
  },
  {
    id: 'scambi', gruppo: 2, titolo: 'Quando cambiare i pezzi',
    passi: [
      { fen: '6k1/5ppp/4p3/3q4/8/1N1Q4/5PPP/6K1 w - - 0 1', testo: 'Conta il materiale: pedone 1, cavallo e alfiere 3, torre 5, donna 9. Qui hai un cavallo in più.', case: ['b3'] },
      { fen: '6k1/5ppp/4p3/3q4/8/1N1Q4/5PPP/6K1 w - - 0 1', testo: 'Se sei in vantaggio, cambia i pezzi: con meno pezzi sulla scacchiera il tuo vantaggio pesa di più. Se sei in svantaggio, evita gli scambi.' },
    ],
    prova: { fen: '6k1/5ppp/4p3/3q4/8/1N1Q4/5PPP/6K1 w - - 0 1', obiettivo: 'Sei in vantaggio: cambia le donne.', indizio: 'Le due donne sono sulla stessa colonna.', successo: 'Senza le donne, il cavallo in più decide la partita con meno rischi.', soluzioni: ['d3d5'] },
  },
  {
    id: 'passato', gruppo: 3, titolo: 'Il pedone passato',
    passi: [
      { fen: '8/4P3/8/7k/8/8/8/K7 w - - 0 1', testo: 'Un pedone passato non ha pedoni nemici davanti né ai lati. Se arriva in fondo diventa donna, e il Nero deve usare i suoi pezzi per fermarlo.', frecce: [['e7', 'e8']] },
      { fen: '8/8/8/7P/3k4/8/8/K7 w - - 0 1', testo: 'In un finale di soli pedoni ogni mossa conta. Chiediti se il re nero arriva in tempo a fermare il pedone.', frecce: [['h5', 'h8'], ['d4', 'h8']] },
    ],
    prova: { fen: '8/8/8/7P/3k4/8/8/K7 w - - 0 1', obiettivo: 'Vinci la corsa con il pedone.', indizio: 'Se muovi il re, il Nero guadagna una mossa e raggiunge il pedone.', successo: 'Il re nero non arriva in tempo: il pedone diventerà donna.', soluzioni: ['h5h6'] },
  },
  {
    id: 're', gruppo: 3, titolo: 'Il re attivo nel finale',
    passi: [
      { fen: '6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', testo: 'Senza donne e torri il re non corre più pericoli e diventa un pezzo forte. Portalo verso il centro, vicino ai pedoni.', frecce: [['g1', 'f1'], ['f1', 'e2'], ['e2', 'd3']] },
    ],
    prova: { fen: '6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', obiettivo: 'Avvicina il re al centro.', indizio: 'Il centro è verso la colonna e.', successo: 'Nel finale chi attiva prima il re ha spesso la meglio.', soluzioni: ['g1f1'] },
  },
  {
    id: 'torre', gruppo: 3, titolo: 'Matto con re e torre',
    passi: [
      { fen: '6k1/R7/6K1/8/8/8/8/8 w - - 0 1', testo: 'La torre chiude il re nero su un bordo. Il tuo re gli sta di fronte e gli toglie le case di fuga.', case: ['f7', 'g7', 'h7'] },
    ],
    prova: { fen: '6k1/R7/6K1/8/8/8/8/8 w - - 0 1', obiettivo: 'Dai scacco matto in una mossa.', indizio: 'Il tuo re controlla f7, g7 e h7. Usa la torre per togliere anche l’ultima traversa.', successo: 'La torre controlla l’ottava traversa e il tuo re chiude le altre case.', soluzioni: ['a7a8'] },
  },
];
export const guida = id => guide.find(item => item.id === id);
