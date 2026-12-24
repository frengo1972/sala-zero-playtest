// Discesa di Genova. Le distanze sono metri lungo la pista di dati/genova.json.
// tratti: fondo, larghezza e cosa c'è ai lati (muro, rete, transenna, ringhiera, casa, niente), prima a sinistra poi a destra.
// strutture: rampe e sponde. Posizioni di massima dal video, misure decise per il gioco: non sono quelle della gara.
export default {
  id: 'genova', nome: 'Genova, dalle Mura al Largo', dati: 'dati/genova.json',
  testo: 'Dalle mura del Peralto al centro: gradoni, creuze di mattoni, asfalto e vicoli stretti.',
  sole: [-.52, .862, .58], partenza: 6, arrivo: 2105, mostra: 694, // mostra: punto largo dove la bici posa nel menu
  tratti: [
    { a: 0, nome: 'Mura del Peralto', fondo: 'asfalto', largo: 4.2, lati: ['muro', 'rete'], alti: [3.2, 1.6] },
    { a: 163, nome: 'Salita San Simone', fondo: 'gradoni', passo: 1.35, largo: 2.7, lati: ['muro', 'muro'], alti: [2.1, 2.6] },
    { a: 375, nome: 'Mattoni di San Simone', fondo: 'coste', largo: 3.1, lati: ['rete', 'muro'], alti: [2.2, 1.9] },
    { a: 452, nome: 'Curva del Chiodo', fondo: 'asfalto', largo: 5, lati: ['muro', 'materassi'], alti: [2.4, 1.1] },
    { a: 500, nome: 'Via Chiodo', fondo: 'asfalto', largo: 5, lati: ['transenna', 'ringhiera'], alti: [1.1, 1] },
    { a: 640, nome: 'Belvedere', fondo: 'asfalto', largo: 6.4, lati: ['muro', 'striscione'], alti: [3, 1.1] },
    { a: 800, nome: 'Tornante dei cipressi', fondo: 'asfalto', largo: 5.4, lati: ['transenna', 'ringhiera'], alti: [1.1, 1] },
    { a: 878, nome: 'Creuza del Cavallo', fondo: 'mattoni', largo: 3.4, lati: ['muro', 'muro'], alti: [2.2, 3.2] },
    { a: 1080, nome: 'Creuza di mezzo', fondo: 'mattoni', largo: 3.2, lati: ['muro', 'muro'], alti: [1.3, 2.6] },
    { a: 1290, nome: 'Fra le case', fondo: 'cordoli', largo: 3.6, lati: ['ringhiera', 'muro'], alti: [1, .9] },
    { a: 1392, nome: 'San Gerolamo', fondo: 'asfalto', largo: 5, lati: ['transenna', 'muro'], alti: [1.1, 1.2] },
    { a: 1590, nome: 'Piazza Villa', fondo: 'asfalto', largo: 6.4, lati: ['transenna', 'transenna'], alti: [1.1, 1.1] },
    { a: 1738, nome: 'Incarnazione', fondo: 'ciottoli', largo: 2.9, lati: ['muro', 'muro'], alti: [1.2, 1.5] },
    { a: 1792, nome: 'Gradoni dell’Incarnazione', fondo: 'gradoni', passo: 1.5, largo: 2.9, lati: ['muro', 'muro'], alti: [2.6, 1.4] },
    { a: 1850, nome: 'San Nicolosio', fondo: 'ciottoli', largo: 3.1, lati: ['muro', 'ringhiera'], alti: [2.4, 1] },
    { a: 1945, nome: 'Via Raggio', fondo: 'asfalto', largo: 5.4, lati: ['transenna', 'transenna'], alti: [1.1, 1.1] },
    { a: 2030, nome: 'Largo della Zecca', fondo: 'pietra', largo: 6, lati: ['striscione', 'striscione'], alti: [1.1, 1.1] },
  ],
  strutture: [
    { t: 'lancio', a: 6, lung: 16, alto: 2.4 },
    { t: 'salto', a: 112, lung: 4, alto: .55, vuoto: 3, scende: 5, giu: .5 },
    { t: 'sponda', a: 138, b: 160, lato: 1, alto: 1.1 },
    { t: 'salto', a: 392, lung: 3.4, alto: .45, vuoto: 4, scende: 6, giu: .4 },
    { t: 'sponda', a: 458, b: 486, lato: -1, alto: 1.3 },
    { t: 'salto', a: 545, lung: 4.5, alto: .8, vuoto: 6, scende: 8, giu: .8 },
    { t: 'salto', a: 735, lung: 4.5, alto: .7, vuoto: 7, scende: 9, giu: .7 },
    { t: 'sponda', a: 850, b: 882, lato: 1, alto: 1.2 },
    { t: 'salto', a: 1010, lung: 3.6, alto: .5, vuoto: 5, scende: 8, giu: .5 },
    { t: 'salto', a: 1225, lung: 3.4, alto: .4, vuoto: 5, scende: 8, giu: .35 },
    { t: 'salto', a: 1470, lung: 4.5, alto: .8, vuoto: 6, scende: 8, giu: .8 },
    { t: 'sponda', a: 1586, b: 1607, lato: 1, alto: 1.1 },
    { t: 'sponda', a: 1728, b: 1750, lato: -1, alto: 1 },
    { t: 'tappeto', a: 1826, b: 1856 },
    { t: 'sponda', a: 1857, b: 1880, lato: -1, alto: 1.3 },
    { t: 'sponda', a: 1916, b: 1940, lato: 1, alto: 1.5 },
    { t: 'balcone', a: 2026, lung: 5, alto: 1.7, vuoto: 7, scende: 10, giu: 1.3 },
  ],
  // Riferimento: secondi e metri letti dall'orologio nel video della gara e riportati su questa linea. Stima, un punto ogni 10 secondi circa.
  riferimento: [[0, 6], [7, 85], [11, 165], [19, 290], [25, 385], [31, 470], [41, 615], [54, 790], [60, 862], [66, 925], [77, 1075], [90, 1265], [106, 1420], [119, 1530], [135, 1670], [143, 1750], [150, 1830], [165, 1938], [173, 1995], [180, 2045], [186, 2105]],
};
