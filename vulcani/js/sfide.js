// Sfide con un obiettivo. I luoghi sono veri, gli eventi inventati.
const conta = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// Difesa di un luogo dalla colata con gli argini, come si fece davvero sull'Etna nel 1983, 1992 e 2001.
const difesa = (nome, durata) => (s, g) => {
  const [x, z, r] = s.meta, resta = durata - s.t, h = g.lava.vicino(x, z, r);
  g.scrivi(`Terra per <i>${Math.max(0, Math.round(s.metri))} m</i> · resisti <i>${conta(Math.max(0, resta))}</i>`);
  if (h > 0.25) g.finisci(false, `La lava ha raggiunto ${nome}. Prova a deviarla prima, di lato: un argine di traverso si riempie e viene scavalcato.`);
  else if (resta <= 0) { s.punti = 1 + Math.round(s.metri); g.finisci(true, `${nome} è salvo. Terra avanzata: ${Math.round(s.metri)} metri di argine.`); }
};
export const SFIDE = [
  { id: 'sapienza', nome: 'Salva il Rifugio Sapienza', testo: 'Etna. Una bocca si apre sul versante sud: alza argini e devia la lava.', sito: 2, tipo: 'l', ora: 19.75, spenta: true, fase: 'Colata sul versante sud', campo: [300, 4300], bocche: [[250, 3500, 28, 0.1, 1]], meta: [350, 5700, 170], metri: 1100, mu: -0.8,
    vista: { p: [300, 2050, 4900], yaw: 0.5, alza: 0.62, meta: 2600 }, avvio: 'Scegli «Alza argine» e trascina sul terreno, di traverso alla colata e in discesa', passo: difesa('il rifugio', 130) },
  { id: 'massa', nome: 'Difendi Massa di Somma', testo: 'Vesuvio. La colata scende verso ovest, come nel 1944.', sito: 0, tipo: 'l', ora: 19.3, spenta: true, fase: 'Colata verso ovest', campo: [-3300, -1500], bocche: [[-2350, -1300, 32, 0.2, 1]], meta: [-4120, -3060, 230], metri: 1300, mu: -1,
    vista: { p: [-3350, 380, -2150], yaw: -1.3, alza: 0.66, meta: 3000 }, avvio: 'Guarda dove punta la lava e guidala verso un vallone vuoto', passo: difesa('Massa di Somma', 140) },
  { id: 'colonna', nome: 'Tieni in piedi la colonna', testo: 'Vesuvio. Porta la colonna sopra 4,5 km e tienila lì 40 secondi: la bocca si allarga, regola forza e gas prima che crolli.', sito: 0, tipo: 'p', ora: 17.5, avvio: 'Apri «Regola» e bilancia forza e gas: la riserva di energia non è infinita', riserva: 100, alta: 0, giu: 0,
    vista: { p: [-90, 3300, -60], yaw: 2.5, alza: 0.04, meta: 11500 },
    passo(s, g) {
      const e = g.val('energia'), k = g.val('gas'); g.raggio(1 + Math.max(0, s.t - 15) * 0.0105); s.riserva -= g.dt * (e / 100) ** 1.5 * (0.45 + 0.35 * k / 100) * 0.62;
      const pesante = g.miscela() > 0.62; if (g.nube.quota > 4500 && !pesante) s.alta += g.dt; s.giu = g.nube.sotto > 0.02 && s.t > 25 ? s.giu + g.dt : Math.max(0, s.giu - g.dt);
      g.scrivi(`Sopra 4,5 km <i>${Math.floor(s.alta)} / 40 s</i> · miscela <i>${pesante ? 'troppo pesante' : 'leggera'}</i> · energia <i>${Math.max(0, Math.round(s.riserva))}%</i>`);
      if (s.alta >= 40) { s.punti = 1 + Math.round(s.riserva); g.finisci(true, `Colonna stabile per 40 secondi, con ${Math.round(s.riserva)}% di energia ancora nel serbatoio.`); }
      else if (s.giu > 7) g.finisci(false, 'La colonna è crollata: troppo magma per l’aria che riusciva a scaldare. Più gas la alleggerisce, più forza le fa inglobare più aria.');
      else if (s.riserva <= 0) g.finisci(false, 'Il serbatoio si è svuotato prima di arrivare a 40 secondi.');
    } },
];
