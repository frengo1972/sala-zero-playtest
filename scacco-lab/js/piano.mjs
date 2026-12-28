import { nomi, pesi } from './coach.mjs';

const colonne = 'abcdefgh';
const articolo = { p: 'Il tuo pedone', n: 'Il tuo cavallo', b: 'Il tuo alfiere', r: 'La tua torre', q: 'La tua donna' };

// Consigli di strategia ricavati dalla posizione, senza motore: indicano che cosa guardare, non la mossa da fare.
export function piano(chess) {
  const pezzi = chess.board().flat().filter(Boolean);
  const miei = pezzi.filter(pezzo => pezzo.color === 'w');
  const suoi = pezzi.filter(pezzo => pezzo.color === 'b');
  const conta = lista => lista.reduce((somma, pezzo) => somma + (pezzo.type === 'k' ? 0 : pesi[pezzo.type]), 0);
  const minimo = case_ => Math.min(...case_.map(casa => pesi[chess.get(casa).type]));
  const inPresa = (pezzo, nemico) => {
    if (pezzo.type === 'k') return false;
    const attacco = chess.attackers(pezzo.square, nemico);
    if (!attacco.length) return false;
    return !chess.attackers(pezzo.square, pezzo.color).length || minimo(attacco) < pesi[pezzo.type];
  };
  const mosse = chess.moves({ verbose: true });
  const punti = [];
  const aggiungi = (testo, guida, case_ = []) => punti.push({ testo, guida, case: case_ });
  const perValore = (a, b) => pesi[b.type] - pesi[a.type];

  if (chess.isCheck()) aggiungi('Sei sotto scacco. Puoi catturare il pezzo che attacca, metterne uno in mezzo o spostare il re.', 'metodo', chess.findPiece({ type: 'k', color: 'w' }));
  const deboli = miei.filter(pezzo => inPresa(pezzo, 'b')).sort(perValore);
  if (deboli.length) {
    const [primo] = deboli;
    aggiungi(articolo[primo.type] + ' in ' + primo.square + ' è in pericolo. Difendi, sposta o rispondi con una minaccia più grande.', 'indifesi', [primo.square]);
  }
  const prede = suoi.filter(pezzo => inPresa(pezzo, 'w') && mosse.some(mossa => mossa.to === pezzo.square)).sort(perValore);
  if (prede.length) aggiungi('Guarda il pezzo nero in ' + prede[0].square + ' (' + nomi[prede[0].type] + '): conta chi lo attacca e chi lo difende.', 'indifesi', [prede[0].square]);

  const donne = pezzi.some(pezzo => pezzo.type === 'q');
  const inizio = donne && chess.moveNumber() <= 14;
  if (inizio) {
    const fermi = miei.filter(({ type, square }) => (type === 'n' && ['b1', 'g1'].includes(square)) || (type === 'b' && ['c1', 'f1'].includes(square)));
    if (!miei.some(({ type, square }) => type === 'p' && ['d4', 'e4'].includes(square))) aggiungi('Occupa il centro con un pedone, in d4 o in e4, se la casa è sicura.', 'sviluppo', ['d4', 'e4']);
    if (fermi.length) aggiungi('Fai uscire cavalli e alfieri ancora fermi prima di attaccare.', 'sviluppo', fermi.map(pezzo => pezzo.square));
    const { k, q } = chess.getCastlingRights('w');
    if (k || q) aggiungi(mosse.some(mossa => mossa.san.startsWith('O-O')) ? 'Puoi arroccare subito e mettere il re al sicuro.' : 'Prepara l’arrocco: libera le case tra re e torre.', 'arrocco', ['e1']);
  }
  const vantaggio = conta(miei) - conta(suoi);
  const pezziNeri = suoi.some(({ type }) => !'pk'.includes(type));
  if (vantaggio >= 3 && pezziNeri) aggiungi('Hai più materiale: cerca scambi di pezzi alla pari.', 'scambi');
  if (vantaggio <= -3) aggiungi('Hai meno materiale: evita gli scambi e cerca minacce contro il re nero.', 'scambi');

  const pedoni = pezzi.filter(pezzo => pezzo.type === 'p');
  const passati = pedoni.filter(({ color, square }) => color === 'w' && !pedoni.some(altro => altro.color === 'b'
    && Math.abs(colonne.indexOf(altro.square[0]) - colonne.indexOf(square[0])) <= 1 && altro.square[1] > square[1]));
  if (passati.length) aggiungi('Hai un pedone passato: sostienilo e fallo avanzare quando è sicuro.', 'passato', passati.map(pezzo => pezzo.square));
  const finale = [miei, suoi].every(lista => conta(lista.filter(pezzo => pezzo.type !== 'p')) <= 8);
  if (finale) aggiungi('Siamo nel finale: porta il re verso il centro e verso i pedoni.', 're', chess.findPiece({ type: 'k', color: 'w' }));
  const aperte = [...colonne].filter(colonna => !pedoni.some(pezzo => pezzo.square[0] === colonna));
  const torri = miei.filter(pezzo => pezzo.type === 'r' && !aperte.includes(pezzo.square[0]));
  const libera = aperte.find(colonna => mosse.some(mossa => mossa.piece === 'r' && mossa.to[0] === colonna && !chess.attackers(mossa.to, 'b').length));
  if (torri.length && libera && !finale) aggiungi('La colonna ' + libera + ' è aperta: portaci una torre.', 'colonna', torri.map(pezzo => pezzo.square));
  if (!punti.length) {
    const mobili = miei.filter(({ type }) => 'nbrq'.includes(type))
      .map(pezzo => ({ ...pezzo, libere: mosse.filter(mossa => mossa.from === pezzo.square).length })).sort((a, b) => a.libere - b.libere);
    if (mobili.length) aggiungi('Migliora il pezzo meno attivo: ' + articolo[mobili[0].type].toLowerCase() + ' in ' + mobili[0].square + ' ha poche mosse.', 'avamposto', [mobili[0].square]);
    else aggiungi('Cerca prima scacchi, catture e minacce, poi la mossa più sicura.', 'metodo');
  }
  return punti.slice(0, 3);
}
