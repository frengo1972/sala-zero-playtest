// Luoghi veri. New York è una città vuota: nessuna persona nella scena. tinta: guadagno dei colori del satellite e spessore degli strati di roccia (m); polvere: colore del suolo sollevato.
export const SITI = {
  arizona: { nome: 'Deserto dell’Arizona', file: 'arizona', lat: 35.066, lon: -111.078, suolo: 'roccia', tinta: [0.36, 0.36, 0.36, 420], polvere: [0.4, 0.29, 0.2], fondale: 0, umido: 0.5, ora: 16.6, giorno: 80, vento: 5 },
  tunguska: { nome: 'Taiga di Tunguska', file: 'tunguska', lat: 60.886, lon: 101.894, suolo: 'roccia', tinta: [0.62, 0.56, 0.5, 300], polvere: [0.27, 0.235, 0.19], fondale: 0, umido: 1.2, ora: 7.6, giorno: 181, vento: 4, alberi: true },
  newyork: { nome: 'New York', file: 'newyork', citta: true, riva: -1.27, lat: 40.7725, lon: -73.9735, suolo: 'roccia', tinta: [0.5, 0.5, 0.5, 260], polvere: [0.31, 0.29, 0.265], fondale: 0, umido: 0.6, ora: 16.4, giorno: 150, vento: 5 },
  oceano: { nome: 'Atlantico aperto', file: null, lat: 28, lon: -40, suolo: 'mare', tinta: [1, 1, 1, 500], polvere: [0.62, 0.64, 0.66], fondale: 4500, umido: 1.6, ora: 17.2, giorno: 120, vento: 8 },
};
// Eventi veri. I valori sono quelli delle stime più citate; gli altri sono scenari.
export const EVENTI = [
  { id: 'barringer', nome: 'Meteor Crater', quando: '50.000 anni fa', sito: 'arizona', L: 48, materia: 'ferro', v: 12.8, ang: 45, testo: 'Ferro, circa 50 metri. Il cratere vero è nel paesaggio, sei chilometri più a sud-est.' },
  { id: 'tunguska', nome: 'Tunguska', quando: '30 giugno 1908', sito: 'tunguska', L: 60, materia: 'roccia', v: 15, ang: 45, testo: 'Scoppiò in aria: oltre duemila chilometri quadrati di foresta abbattuti e nessun cratere.' },
  { id: 'celjabinsk', nome: 'Čeljabinsk', quando: '15 febbraio 2013', sito: 'tunguska', L: 19, materia: 'roccia', v: 19.2, ang: 18, testo: 'Un sasso di 19 metri. Qui cade sulla taiga disabitata, non sulla città.' },
  { id: 'newyork', nome: 'New York', quando: 'scenario', sito: 'newyork', L: 50, materia: 'ferro', v: 13, ang: 45, dist: 4, testo: 'Lo stesso ferro di Meteor Crater su Central Park. La città è vuota: si vede fin dove reggono case e grattacieli.' },
  { id: 'newyork-aria', nome: 'Tunguska su New York', quando: 'scenario', sito: 'newyork', L: 60, materia: 'roccia', v: 15, ang: 45, dist: 12, testo: 'Lo scoppio del 1908 sopra una città vuota: nessun cratere, ma l’onda arriva molto più lontano.' },
  { id: 'chicxulub', nome: 'Chicxulub', quando: '66 milioni di anni fa', sito: 'oceano', mare: 100, L: 12000, materia: 'roccia', v: 20, ang: 60, testo: 'L’asteroide dei dinosauri, su un mare poco profondo come quello di allora.' },
  { id: 'oceano300', nome: 'Trecento metri in mare', quando: 'scenario', sito: 'oceano', L: 300, materia: 'roccia', v: 18, ang: 50, testo: 'Apre nell’acqua una cavità larga sei chilometri.' },
];
