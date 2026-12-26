// Inchiostri, nemici, pagine, testi. I numeri di gioco stanno qui.
export const INCHIOSTRI = {
  punte: { nome: 'Punte', col: '#ff4f4a', testo: 'Graffiano chi le tocca, dal lato dove le disegni.', piccolo: 'corte: più forti', grande: 'lunghe: più riparo', gesto: 'Traccia una linea sul bordo' },
  occhio: { nome: 'Occhio', col: '#ffc21a', testo: 'Spara al nemico più vicino, da solo.', piccolo: 'piccolo: tanti colpi', grande: 'grande: colpi enormi', gesto: 'Disegna un cerchio' },
  tentacolo: { nome: 'Tentacolo', col: '#a35bff', testo: 'Frusta chi si avvicina.', piccolo: 'corto: veloce', grande: 'lungo: arriva lontano', gesto: 'Traccia una linea verso fuori' },
  guscio: { nome: 'Guscio', col: '#2f7df6', testo: 'Para i colpi dal lato dove sta e respinge.', piccolo: 'corto: si ripara in fretta', grande: 'lungo: copre di più', gesto: 'Traccia un arco sul bordo' },
  fulmine: { nome: 'Antenna', col: '#19b7e6', testo: 'Scarica un fulmine che salta da un nemico all’altro.', piccolo: 'corta: scariche rapide', grande: 'lunga: più salti', gesto: 'Traccia una linea verso fuori' },
  satellite: { nome: 'Satellite', col: '#ff8a1f', testo: 'Quello che disegni ti gira intorno e colpisce.', piccolo: 'piccolo: gira veloce', grande: 'grande: picchia duro', gesto: 'Disegna una forma staccata dal corpo' },
  bocca: { nome: 'Bocca', col: '#ff5fa2', testo: 'Morde e ti ridà vita.', piccolo: 'piccola: mastica in fretta', grande: 'grande: ingoia di tutto', gesto: 'Disegna un ovale sul corpo', dopo: 1 },
  melma: { nome: 'Coda di melma', col: '#39b54a', testo: 'Lascia pozze che bruciano chi ti insegue.', piccolo: 'corta: pozze fitte', grande: 'lunga: pozze larghe', gesto: 'Traccia una coda', dopo: 2 },
  uovo: { nome: 'Uovo', col: '#f7a6c8', testo: 'Ne escono sgorbietti uguali a te.', piccolo: 'piccolo: tanti e svelti', grande: 'grande: pochi e robusti', gesto: 'Disegna un ovale sul corpo', dopo: 3 },
  megafono: { nome: 'Megafono', col: '#00a99a', testo: 'Un urlo a tempo di musica spinge via tutti.', piccolo: 'piccolo: urla spesso', grande: 'grande: urla lontano', gesto: 'Disegna un cerchio', dopo: 4 },
  ala: { nome: 'Ala', col: '#7cc6ff', testo: 'Corri di più e lo scatto torna prima.', piccolo: 'corta: scatti frequenti', grande: 'lunga: più corsa', gesto: 'Traccia una linea verso fuori', dopo: 5 },
  cuore: { nome: 'Cuore', col: '#e0245e', testo: 'Più vita, che piano piano ricresce.', piccolo: 'piccolo: guarisce in fretta', grande: 'grande: tanta vita', gesto: 'Disegna un cerchio sul corpo', dopo: 6 },
};
export const MISCELE = {
  frusta: { di: ['tentacolo', 'fulmine'], nome: 'Frusta elettrica', testo: 'Ogni frustata lancia una scintilla.' },
  riccio: { di: ['punte', 'guscio'], nome: 'Riccio', testo: 'Ogni colpo parato spara aculei.' },
  sguardo: { di: ['occhio', 'punte'], nome: 'Sguardo pungente', testo: 'I colpi degli occhi trapassano.' },
  lingua: { di: ['bocca', 'tentacolo'], nome: 'Lingua lunga', testo: 'Il tentacolo tira i nemici verso la bocca.' },
  coro: { di: ['megafono', 'occhio'], nome: 'Coro', testo: 'A ogni urlo tutti gli occhi sparano in cerchio.' },
  pianeta: { di: ['satellite', 'fulmine'], nome: 'Pianeta in tempesta', testo: 'Il satellite dà la scossa.' },
  scivolo: { di: ['melma', 'ala'], nome: 'Scivolo', testo: 'Lo scatto lascia una scia di melma.' },
  famiglia: { di: ['uovo', 'cuore'], nome: 'Famiglia', testo: 'Gli sgorbietti ti curano quando colpiscono.' },
};
export const COLORI = ['#ff6b57', '#ffb52e', '#58c46b', '#29b6c9', '#5a83ff', '#b06bff', '#ff7fb6', '#a8d93a'];
// v vita, s velocità, r raggio, d danno, x esperienza
export const NEMICI = {
  briciola: { v: 9, s: 1.75, r: .3, d: 6, x: 1 }, gommina: { v: 30, s: 1.3, r: .52, d: 13, x: 3 }, errore: { v: 15, s: 2.7, r: .36, d: 7, x: 2 },
  puntina: { v: 24, s: 0, r: .42, d: 11, x: 2 }, graffetta: { v: 20, s: 4, r: .4, d: 9, x: 2 }, gessetto: { v: 24, s: 1.9, r: .36, d: 8, x: 3 },
  temperino: { v: 95, s: 1, r: .66, d: 14, x: 6 }, foglietto: { v: 18, s: 2.3, r: .46, d: 16, x: 3 },
};
export const CAPI = {
  gomma: { nome: 'La Gomma', v: 400, s: 1.5, r: 1.5, d: 18, frase: 'Cancella tutto quello che tocca.' },
  compasso: { nome: 'Il Compasso', v: 1000, s: 1.5, r: 1, d: 17, frase: 'Quando pianta la punta, gira.' },
  spillatrice: { nome: 'La Spillatrice', v: 1900, s: 1.5, r: 1.45, d: 20, frase: 'Salta, atterra e spara punti.' },
  penna: { nome: 'La Penna Rossa', v: 3400, s: 2.2, r: 1.1, d: 20, frase: 'Corregge senza pietà.' },
};
export const PAGINE = [
  { nome: 'Quaderno a quadretti', stile: 'quadretti', durata: 46, capo: 'gomma', ondate: [[0, 'briciola', 1.5], [12, 'gommina', .22], [26, 'errore', .7]] },
  { nome: 'Atlante', stile: 'atlante', durata: 50, capo: 'compasso', ondate: [[0, 'briciola', 1.7], [0, 'puntina', .45], [14, 'graffetta', .5], [30, 'gommina', .4]] },
  { nome: 'Lavagna', stile: 'lavagna', durata: 52, capo: 'spillatrice', ondate: [[0, 'briciola', 2], [0, 'gessetto', .42], [14, 'errore', 1], [26, 'temperino', .16], [36, 'puntina', .5]] },
  { nome: 'Registro', stile: 'registro', durata: 56, capo: 'penna', ondate: [[0, 'errore', 1.5], [0, 'foglietto', .6], [14, 'graffetta', .8], [24, 'gessetto', .4], [34, 'temperino', .25], [40, 'gommina', .5]] },
];
export const TEMI = ['un drago che ha dormito male', 'la tua materia preferita, ma viva', 'un panino arrabbiato', 'il mostro sotto il banco', 'un gatto fatto di nuvole', 'una patata con un segreto', 'il re dei calzini spaiati', 'un pesce che ha paura dell’acqua', 'un robot costruito di fretta', 'la merenda che scappa', 'un fantasma timido', 'il cugino strano della luna', 'un cactus in vacanza', 'una scarpa molto importante', 'un polpo in ritardo', 'il guardiano del frigorifero', 'una lumaca da corsa', 'un uovo che non vuole nascere', 'il lunedì mattina', 'un vulcano gentile', 'una stella caduta male', 'un ragno elegante', 'il telefono scarico', 'un dinosauro in miniatura', 'una zucca filosofa', 'un cane con troppe idee', 'il mostro della verifica a sorpresa', 'un ombrello in tempesta'];
export const TRAGUARDI = [
  { id: 'primo', testo: 'Finisci la prima pagina', n: 1, c: 'pagine' }, { id: 'quaderno', testo: 'Batti la Penna Rossa', n: 1, c: 'vinte' }, { id: 'cento', testo: 'Fai scoppiare 1000 nemici', n: 1000, c: 'colpiti' },
  { id: 'pittore', testo: 'Colora il 60% di una pagina', n: 60, c: 'colore' }, { id: 'miscele', testo: 'Scopri tutte le miscele', n: 8, c: 'miscele' }, { id: 'selvatici', testo: 'Batti 10 mostri selvatici', n: 10, c: 'selvatici' },
  { id: 'intatto', testo: 'Batti un capo senza farti colpire', n: 1, c: 'intatto' }, { id: 'album', testo: 'Metti 12 mostri nell’album', n: 12, c: 'album' }, { id: 'minimo', testo: 'Vinci con al massimo 5 parti', n: 1, c: 'minimo' },
];
const A = ['Gno', 'Bru', 'Zam', 'Pof', 'Squi', 'Mor', 'Tri', 'Glu', 'Ber', 'Cru', 'Fla', 'Ron', 'Stra', 'Pti', 'Uga', 'Nic'], B = ['bo', 'gola', 'pete', 'zzo', 'mela', 'tto', 'fia', 'nchio', 'rillo', 'mba', 'cco', 'spa'], C = ['', '', ' il Vago', ' da Banco', ' Terzo', ' di Sotto', ' l’Obliquo', ' Senzanome', ' il Puntuale', ' della 2ª B', ' Pesante', ' il Curioso'];
export const nomeDi = s => A[s % A.length] + B[(s >> 4) % B.length] + C[(s >> 8) % C.length];
export const caso = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
