// I quattro vulcani e i tipi di eruzione. Coordinate in metri: x verso est, z verso sud, origine al centro del rilievo.
export const SITI = [
  { nome: 'Vesuvio', file: 'vesuvio', bocca: [-90, -60], raggio: 95, tipi: 'psfl', ora: 18.6, colata: [-1500, -1000], sguardo: 2.5,
    luoghi: { Napoli: [-14200, -3900, 330], Pompei: [5200, 7900, 200], 'Dal golfo': [-9500, 5600, 160], 'Torre del Greco': [-4900, 4700, 240] } },
  { nome: 'Stromboli', file: 'stromboli', bocca: [-215, -110], raggio: 26, tipi: 'bfslv', ora: 20.6, colata: [-500, -500], sguardo: -0.5,
    luoghi: { 'Sciara dal mare': [-2300, -2500, 40], 'Strombolicchio': [2700, -3000, 60], 'Pizzo sopra la Fossa': [0,25,30] } },
  { nome: 'Etna', file: 'etna', bocca: [352, 416], raggio: 55, tipi: 'flbsp', ora: 20.9, colata: [900, 1600], sguardo: 2.2,
    luoghi: { 'Valle del Bove': [5200, 1500, 260], 'Rifugio Sapienza': [160, 5900, 120], Zafferana: [9800, 6600, 420], 'Dal mare Ionio': [19000, 12500, 220] } },
  { nome: 'Campi Flegrei', file: 'flegrei', bocca: [90, -180], raggio: 110, tipi: 'mvsp', ora: 10.2, colata: [0, 400], sguardo: 0.4,
    luoghi: { Pozzuoli: [-1500, 1500, 160], Bagnoli: [3300, 1500, 130], 'Dal golfo': [-300, 5200, 220], Camaldoli: [4900, -1500, 480] } },
];

// Scala del volume calcolato (semilato, altezza, profondità sotto la bocca), getto e frammenti.
// v: velocità d'uscita m/s · q: frazione di magma nel getto · gas: frazione di gas · strat: N² · bombe: frammenti al secondo
export const TIPI = {
  p: { nome: 'Pliniana', L: 8200, H: 11500, giu: 1250, R: 200, v: 270, q: 0.34, gas: 0.055, strat: 3.4e-4, bombe: 130, vb: 175, vapore: 0, lava: 0, vista: 15500 },
  s: { nome: 'Subpliniana', L: 6000, H: 8200, giu: 950, R: 135, v: 205, q: 0.27, gas: 0.055, strat: 4e-4, bombe: 220, vb: 150, vapore: 0, lava: 0, vista: 10500 },
  b: { nome: 'Stromboliana', L: 1500, H: 2100, giu: 380, R: 17, v: 48, q: 0.07, gas: 0.3, strat: 5e-4, bombe: 0, vb: 74, vapore: 0.02, lava: 0.25, vista: 1250, colpi: 9 },
  f: { nome: 'Fontana di lava', L: 3600, H: 5600, giu: 700, R: 50, v: 85, q: 0.1, gas: 0.2, strat: 3e-4, bombe: 1500, vb: 112, vapore: 0.02, lava: 1.3, vista: 2200 },
  l: { nome: 'Effusiva', L: 2200, H: 3000, giu: 500, R: 30, v: 18, q: 0.006, gas: 0.6, strat: 3e-4, bombe: 190, vb: 38, vapore: 0.07, lava: 2, vista: 2500 },
  m: { nome: 'Freatomagmatica', L: 5200, H: 7000, giu: 330, R: 170, v: 120, q: 0.24, gas: 0.12, strat: 2.6e-4, bombe: 170, vb: 120, vapore: 0.24, lava: 0, vista: 6000, colpi: 5 },
  v: { nome: 'Fumarole', L: 1000, H: 1300, giu: 160, R: 22, v: 9, q: 0, gas: 0.9, strat: 5e-4, bombe: 0, vb: 0, vapore: 0.1, lava: 0, vista: 950 },
};
