// Le foto vere e la scena che corrisponde a ognuna: caso, istante (s dallo scoppio), ora del giorno e macchina fotografica.
// Gli istanti delle foto quasi mai sono documentati: dove non lo sono, sono stimati dalla forma della nube.
const { sin, cos, atan2, asin, hypot, PI } = Math, G = PI / 180;
const piu = (a, b, k) => a.map((v, i) => v + b[i] * k), trova = (x, t, k) => x.film.attori(t, 'Segui l’ordigno').find(a => a.k === k);
// attorno a un mezzo: quanto davanti, sopra e di lato sta la macchina fotografica (in metri, negli assi del mezzo) e quale punto guarda
const mezzo = (k, [a, b, c], [p, q, r], fov, oriz) => (t, x) => { const m = trova(x, t, k); if (!m) return null; const l = oriz ? [m.f[2], 0, -m.f[0]] : [m.f[1] * m.u[2] - m.f[2] * m.u[1], m.f[2] * m.u[0] - m.f[0] * m.u[2], m.f[0] * m.u[1] - m.f[1] * m.u[0]], o = piu(piu(piu([0, 0, 0], m.f, a), m.u, b), l, c), P = piu(piu(piu(m.p, m.f, p), m.u, q), l, r), d = hypot(...o); return { p: P, yaw: atan2(o[0], o[2]), alza: asin(o[1] / d), dist: d, fov, libera: 1, segue: 1 }; };
// attorno a un punto fisso sopra lo zero, oppure da un posto preciso a terra o in volo
const gira = (h, gradi, alza, dist, fov, altro) => () => ({ p: [0, h, 0], yaw: gradi * G, alza: alza * G, dist, fov, ...altro });
const posto = (x, z, h, verso, fov) => () => ({ tipo: 'guarda', q: [x, z], h, verso, fov });
const PD = 'pubblico dominio', C = 'https://commons.wikimedia.org/wiki/File:';
export const FOTO = [
  { gruppo: 'New York e il missile', id: 'portelli', caso: 'newyork', t: -892.1, lati: 1.51, nome: 'Portelli dei missili aperti', data: '1981', autore: 'PH1 Anderson, U.S. Navy', licenza: PD, fonte: C + 'USS_Ohio_(SSBN-726)_hatches.jpg', vista: 'Segui l’ordigno',
    posa: mezzo('sottomarino', [-15.5, 2.3, -0.6], [2, 10.3, 0.5], 44), nota: 'La foto è in porto, sull’Ohio, con tutti i portelli aperti. Nella simulazione il sottomarino è a 30 metri di profondità e ne apre uno solo.' },
  { gruppo: 'New York e il missile', id: 'uscita', caso: 'newyork', t: -888.02, lati: 0.8, nome: 'Il missile esce dal mare', data: '11 ottobre 2005', autore: 'Lt Stuart Antrobus RN, © Crown copyright', licenza: 'Open Government Licence v1.0', fonte: C + 'A_Trident_Missile_Breaks_the_Surface_After_Being_Fired_from_HMS_Vanguard_MOD_45151581.jpg', vista: 'Segui l’ordigno',
    posa: (t, x) => { const m = trova(x, t, 'st1'); return m && { tipo: 'guarda', q: [330, 420], h: 6, verso: [m.p[0], m.p[1] - 13, m.p[2]], fov: 4.9 }; }, nota: 'Lancio di prova di un Trident II dal Vanguard. L’istante è quello della prima fiamma.' },
  { gruppo: 'New York e il missile', id: 'accensione', caso: 'newyork', t: -888.08, lati: 1.33, nome: 'Accensione sopra l’acqua', data: '2 giugno 2014', autore: 'U.S. Navy', licenza: PD, fonte: C + 'UGM-133A_Trident_II_launch_in_June_2014.JPG', vista: 'Segui l’ordigno',
    posa: posto(700, 900, 14, [0, 19, 0], 3.3), nota: 'Trident II in prova nell’Atlantico. Gli spruzzi veri sono meno regolari.' },
  { gruppo: 'New York e il missile', id: 'volo', caso: 'newyork', t: -887.3, lati: 1.5, nome: 'Il missile sale', data: '26 marzo 2018', autore: 'National Museum of the U.S. Navy', licenza: PD, fonte: C + '180326-N-UK333-189_(41145118741).jpg', vista: 'Segui l’ordigno',
    posa: posto(900, 1500, 14, [0, 36, 0], 4.1), nota: 'Lancio dal Nebraska, al largo della California. La foto ha il Sole di lato e il missile già più inclinato.' },
  { gruppo: 'New York e il missile', id: 'manhattan', caso: 'newyork', t: -3, lati: 1.33, nome: 'Lower Manhattan dall’alto', data: '19 luglio 2009', autore: 'Ibagli', licenza: PD, fonte: C + 'Lower_Manhattan_Aerial.JPG', vista: 'Panorama',
    posa: posto(-4000, 8350, 850, [-3200, 60, 7380], 32), nota: 'La città prima dello scoppio. I volumi vengono da OpenStreetMap; le facciate sono ricostruite, non fotografate una per una.' },
  { gruppo: 'New York e il missile', id: 'spazio', caso: 'newyork', t: -3, ora: 12.5, lati: 1.59, nome: 'New York dalla Stazione spaziale', data: '18 maggio 2016', autore: 'NASA, Jeffrey Williams', licenza: PD, fonte: C + 'ISS-47_New_York_City.jpg', vista: 'Dallo spazio',
    posa: () => ({ p: [3000, 0, 16000], yaw: -10 * G, alza: 56 * G, dist: 480000, fov: 9 }), nota: 'Stessa direzione e stessa apertura stimate dalla costa. Nella simulazione la zona è ritratta da un satellite, in un giorno diverso.' },
  { gruppo: 'Hiroshima', id: 'b29', caso: 'hiroshima', t: -52, lati: 1.3, nome: 'B-29 in volo', data: 'Anni Quaranta', autore: 'Autore non indicato', licenza: PD, fonte: C + 'Boeing_B-29_Superfortress_USAF.JPG', vista: 'Segui l’ordigno',
    posa: mezzo('b29', [13, 30, -44], [-1.5, 0, 0], 38), nota: 'Un B-29 con le torrette. Quelli delle missioni atomiche ne erano privi, tranne la coda.' },
  { gruppo: 'Hiroshima', id: 'hiroshima', caso: 'hiroshima', t: 210, lati: 0.849, nome: 'La nube vista dall’Enola Gay', data: '6 agosto 1945', autore: 'George R. Caron', licenza: PD, fonte: C + 'Atomic_cloud_over_Hiroshima_-_NARA_542192_-_Edit.jpg', vista: 'Panorama', pellicola: 1,
    posa: gira(5800, 160, 12, 24000, 39), nota: 'Istante stimato: pochi minuti dopo lo scoppio. Nella foto la nube è spezzata e piegata dal vento, quella simulata resta più regolare.' },
  { gruppo: 'Hiroshima', id: 'kure', caso: 'hiroshima', t: 600, lati: 0.78, nome: 'La nube vista da Kure', data: '6 agosto 1945', autore: 'Masami Oki', licenza: PD, fonte: C + 'Atomic_cloud_over_Hiroshima_from_the_Kure_Naval_Arsenal.jpg', vista: 'Testimone', pellicola: 1,
    posa: posto(7600, 18300, 30, [0, 8000, 0], 48), luce: 1.25, nota: 'Da circa 20 km a sud-est. La foto è più tarda: la simulazione si ferma a dodici minuti dallo scoppio.' },
  { gruppo: 'Hiroshima', id: 'rovine', caso: 'hiroshima', dopo: 24, lati: 1.43, nome: 'La città dopo', data: '1945', autore: 'U.S. Navy', licenza: PD, fonte: C + 'Hiroshima_aftermath.jpg', vista: 'Il giorno dopo', pellicola: 1,
    posa: posto(620, 420, 110, [-420, 0, -60], 38), nota: 'Copia firmata da Paul Tibbets, pilota dell’Enola Gay. Strade ed edifici simulati sono verosimili, non una pianta storica.' },
  { gruppo: 'Nagasaki', id: 'palla', caso: 'nagasaki', t: 3, lati: 1.081, nome: 'La palla di fuoco', data: '9 agosto 1945', autore: 'Autore ignoto', licenza: PD, fonte: C + 'Nagasaki_mushroom_cloud.jpg', vista: 'Dall’aereo', pellicola: 1,
    posa: gira(900, 200, 50, 12000, 11), nota: 'Fotogramma ripreso dall’alto poco dopo lo scoppio. Istante stimato.' },
  { gruppo: 'Nagasaki', id: 'nagasaki', caso: 'nagasaki', t: 240, lati: 0.837, nome: 'La nube vista dal B-29', data: '9 agosto 1945', autore: 'Charles Levy', licenza: PD, fonte: C + 'Nagasakibomb.jpg', vista: 'Panorama', pellicola: 1,
    posa: gira(7600, -45, 3, 21000, 33), luce: 1.15, nota: 'Da nord-ovest, pochi minuti dopo lo scoppio. Istante stimato dall’altezza della nube.' },
  { gruppo: 'Nagasaki', id: 'koyagi', caso: 'nagasaki', t: 680, lati: 1.293, nome: 'La nube vista da Koyagi-jima', data: '9 agosto 1945', autore: 'Hiromichi Matsuda', licenza: PD, fonte: C + 'Atomic_cloud_over_Nagasaki_from_Koyagi-jima.jpeg', vista: 'Testimone', pellicola: 1,
    posa: posto(-14500, 24500, 60, [0, 8300, 0], 44), luce: 1.3, nota: 'Circa un quarto d’ora dopo lo scoppio. Il fotografo era a una decina di chilometri; qui la camera è arretrata a 28, perché la nube simulata è più alta e larga di quella vera. Il velo di nebbia sotto la testa non è simulato.' },
  { gruppo: 'Bikini', id: 'bravo', caso: 'bravo', t: 44, lati: 1.33, nome: 'Castle Bravo', data: '1 marzo 1954', autore: 'U.S. Department of Energy', licenza: PD, fonte: C + 'Castle_Bravo_Blast.jpg', vista: 'Dall’aereo', pellicola: 1,
    posa: gira(7000, 130, 5.5, 80000, 34), nota: 'Istante stimato. Il rosso è quello della pellicola e del filtro, che la simulazione imita.' },
  { gruppo: 'Bikini', id: 'romeo', caso: 'bravo', kt: 11000, t: 62, lati: 0.796, nome: 'Castle Romeo', data: '27 marzo 1954', autore: 'U.S. Department of Energy', licenza: PD, fonte: C + 'Castle_Romeo.jpg', vista: 'Panorama', pellicola: 1,
    posa: gira(9500, 130, 2.5, 90000, 31), nota: 'Romeo scoppiò su una chiatta nel cratere di Bravo: qui è la scena di Bravo portata a 11 megatoni. Istante stimato.' },
  { gruppo: 'Bikini', id: 'baker', caso: 'baker', t: 4.2, lati: 1.272, nome: 'Baker, sott’acqua', data: '25 luglio 1946', autore: 'U.S. Army Signal Corps', licenza: PD, fonte: C + 'Crossroads_baker_explosion.jpg', vista: 'Dall’aereo', pellicola: 1,
    posa: gira(480, 150, 21, 7000, 24), luce: 0.5, nota: 'La cupola bianca è nebbia di condensa dietro l’onda d’urto e dura pochi secondi. Istante stimato.' },
  { gruppo: 'Nevada', id: 'sedan', caso: 'sedan', t: 18, lati: 1.264, nome: 'Sedan, sottoterra', data: '6 luglio 1962', autore: 'Governo degli Stati Uniti', licenza: PD, fonte: C + 'Storax_Sedan_nuke.jpg', vista: 'Testimone',
    posa: posto(2950, 1450, 20, [0, 430, 0], 24), nota: 'Istante stimato. I getti simulati sono distribuiti in modo più regolare.' },
  { gruppo: 'Nevada', id: 'cratere', caso: 'sedan', t: 355, ora: 6.9, pulita: 1, lati: 1.26, nome: 'Il cratere di Sedan', data: '1962 o dopo', autore: 'Governo degli Stati Uniti', licenza: PD, fonte: C + 'Sedan_Plowshare_Crater.jpg', vista: 'Cratere',
    posa: gira(-30, 10, 33, 950, 32), nota: 'Largo 390 metri e profondo 100. La foto è stata scattata quando la polvere era ormai posata, quindi qui la nube è tolta.' },
  { gruppo: 'Bomba Zar', id: 'tu95', caso: 'zar', t: -196, lati: 1.567, nome: 'Tu-95 in volo', data: '1984', autore: 'U.S. Navy', licenza: PD, fonte: C + 'Tupolev_Tu-95_Bear_side_view_1984.jpg', vista: 'Segui l’ordigno',
    posa: mezzo('tu95', [8, -3, 95], [0, 0, 0], 22), nota: 'Un Tu-95 di serie. Quello della prova del 1961 era modificato e dipinto di bianco.' },
  { gruppo: 'Bomba Zar', id: 'tu95alto', caso: 'zar', t: -196, lati: 1.262, nome: 'Tu-95 dall’alto', data: 'Non indicata', autore: 'Autore non indicato', licenza: PD, fonte: C + 'Tu-95_wingspan.jpg', vista: 'Segui l’ordigno',
    posa: mezzo('tu95', [0, 108, 20], [0, 0, 0], 32), nota: 'Per confrontare ala a freccia, motori ed eliche controrotanti.' },
  { gruppo: 'Bomba Zar', id: 'zar', solo: 1, caso: 'zar', t: 10, lati: 1.3, nome: 'La palla di fuoco della Zar', data: '30 ottobre 1961', autore: 'Ministero sovietico della costruzione di macchine medie', licenza: 'diritti non chiari: la foto si apre solo dalla fonte', fonte: C + 'Tsar_Bomba_fireball_1961.jpg', vista: 'Dall’aereo',
    posa: gira(4500, 30, 2, 160000, 11), nota: 'Istante stimato. L’arancio e il cielo scuro della foto dipendono dalla pellicola e dall’esposizione, che qui non sono imitate.' },
];
