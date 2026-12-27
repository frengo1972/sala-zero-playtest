// Immagini proposte per lo schedario: una per ogni numero, e soggetto, azione e oggetto per ogni carta.
// Ogni parola rispetta la conversione fonetica del suo numero. I disegni stanno nei fogli figure/N.webp, 5 per riga,
// nello stesso ordine di ELENCO: i numeri da 00 a 99, le parole delle carte che non sono già tra i numeri, le cifre da 0 a 9.
import { h } from './ui.js';
import { SCHEDARIO, CIFRE } from './fonetica.js';

const SCENE = `una pietra rotonda coperta di muschio
una sedia di legno rossa
uno zaino da montagna stracolmo
un inalatore che soffia una nuvoletta
uno schermidore mascherato che traccia un segno a zigzag
una sella di cuoio lucida
due soci in giacca si stringono la mano
un sacco di iuta pieno di patate
una zuffa: una nuvola di polvere con pugni e piedi
una zuppiera fumante
una tazza di cioccolata che trabocca
un grande dado rosso con i punti bianchi
una tana scavata sotto un albero, con due occhi che brillano
un duomo con una cupola enorme
una torre di pietra merlata
una tela da pittore sul cavalletto
una doccia aperta che spruzza
una scarpa rossa con il tacco altissimo
un tuffo da un trampolino altissimo
un topo grigio con un pezzo di formaggio
un naso gigante con i baffi
un nido con tre uova azzurre
una nonna con gli occhiali che lavora a maglia
uno gnomo con il cappello rosso a punta
un barattolo di vernice nera che si rovescia
un anello con un diamante enorme
una noce aperta a metà
le ossa dell’anca, bianche e lucide
una nave a vela tra le onde
una nube scura con un fulmine
una mazza chiodata medievale
una moto rossa da corsa
una mano aperta gigante
una mummia avvolta nelle bende
un muro di mattoni rossi
una mela rossa con un verme che saluta
una miccia che brucia
un mago con il cappello a stelle e la bacchetta
un formaggio coperto di muffa verde
una mappa del tesoro con una croce rossa
un razzo che vola verso Marte
una rete da pesca con un pesce dentro
una rana verde su una ninfea
un ramo fiorito con un uccellino
un’auto di lusso d’epoca, lucidissima
un rullo da imbianchino che gocciola blu
un riccio appallottolato
un righello giallo lunghissimo
un rovo pieno di more
un’arpa che suona da sola
un cane collie che torna a casa
un letto con una montagna di cuscini
una luna piena con i crateri
un coltello con la lama affilatissima
una vecchia moneta d’oro
un lupo blu notte che ulula alla luna piena da una roccia
una lampadina accesa
un lago tra le montagne
un vulcano che erutta lava
un lupo grigio travestito da pecora
un braccio ingessato pieno di scarabocchi
una bottiglia di aceto
la Grande Muraglia cinese
una gemma verde sfaccettata
una candela di cera che si scioglie
un cielo con le nuvole
una ciotola di ceci
un uomo con gli occhiali scuri e il bastone bianco
un grande ciuffo rockabilly
un fuoristrada sporco di fango
una maschera antigas
un gatto nero con stivali e cappello con la piuma
un cane marrone con un osso
una ruota di gomma nera
un carro di legno carico di fieno
un gallo che canta all’alba
una cuccia rossa a forma di casetta
un cuoco con il cappello bianco e il mestolo
una tazzina di caffè fumante
un cubo rompicapo colorato
una fossa con una pala piantata accanto
una foto appena uscita dalla macchina istantanea
una fune robusta con un nodo
un camino che fa fumo nero
un faro a strisce bianche e rosse
una grande foglia verde
una foce: un fiume che entra nel mare
un falò acceso
un baccello aperto pieno di fave
una fibbia d’oro su una cintura
un pesce arancione che salta
un piede scalzo gigante
una pagnotta appena sfornata
una grande piuma bianca che scende leggera
una pera gialla
un pallone da calcio
un barile di pece nera appiccicosa
un pacco chiuso con lo spago
due baffi neri arricciati
una pipa di legno che fuma`.split('\n');

// numero, poi soggetto, azione e oggetto. Dove si può, una delle tre parole è quella dello schedario dei numeri.
const TERNE = `10|Teseo|un eroe greco con la spada e un gomitolo di filo|tosa|la tosa con le cesoie, come una pecora|tazza
11|tata|una tata con un bebè in braccio e un orsacchiotto|tatua|la tatua con la macchinetta|dado
12|Diana|la dea cacciatrice con l’arco e un cervo|dona|la offre legata con un fiocco rosso|tana
13|dama|una dama con la parrucca bianca e il ventaglio|doma|la doma con frusta e sgabello, come al circo|duomo
14|toro|un toro furioso che sbuffa|tira|la tira con una corda|torre
15|Attila|Attila, il capo degli Unni, a cavallo|taglia|la taglia con una sega|tela
16|doge|il doge di Venezia con il berretto a corno|adagia|la adagia su un cuscino di velluto|doccia
17|duca|un duca con il monocolo e il mantello|attacca|la attacca al muro con la colla|tacco
18|diva|una diva dell’opera che canta|attiva|la accende con un pulsante rosso|tufo|un blocco di tufo giallo pieno di buchi
19|topo||tappa|la chiude con un tappo di sughero|tuba|un cappello a tuba nero
20|Nessie|il mostro di Loch Ness con il collo lungo|annusa|la annusa a occhi chiusi|naso
21|notaio|un notaio con il timbro e la pergamena|annoda|la lega con un grande nodo|nido
22|nonna||ninna|la culla in una carrozzina|neon|un’insegna al neon rosa
23|gnomo||anima|la muove con i fili, come una marionetta|nome|una targhetta con il nome
24|nuora|una sposa con il velo e il bouquet|annera|la dipinge di nero con un pennello|nero
25|agnello|un agnellino bianco e lanoso|annulla|la cancella con una grande X rossa|anello
26|Angie|una cantante rock con la chitarra elettrica|unge|la unge con l’oliera|noce
27|Inca|un re inca con le piume e l’oro|annega|la spinge sott’acqua in una vasca|anca
28|neve|un pupazzo di neve con la carota|innaffia|la bagna con l’annaffiatoio|nave
29|Anubi|il dio egizio con la testa di sciacallo|annebbia|la nasconde nella nebbia|nube
30|mozzo|un giovane marinaio con lo spazzolone|ammassa|ne fa un mucchio con la pala|mazza
31|Mida|il re Mida, che trasforma tutto in oro|miete|la taglia con la falce, come il grano|moto
32|mugnaio|un mugnaio coperto di farina|mena|la colpisce con un guantone da boxe|mano
33|mummia||mima|la imita, vestito da mimo|memo|un foglietto adesivo giallo
34|Amore|Cupido con le ali e l’arco|mira|la prende di mira con la fionda|muro
35|mulo|un mulo carico di sacchi|ammalia|la ipnotizza con un pendolo|mela
36|micio|un gattino arancione che gioca con un gomitolo|omaggia|le fa un inchino con un mazzo di fiori|miccia|
37|mago||macchia|la sporca con schizzi di inchiostro|moka|una moka che fischia
38|Maffeo|lo zio di Marco Polo su un cammello|muove|la sposta con una gru|muffa
39|ameba|un’ameba verde e gelatinosa con un occhio|empie|la riempie con un imbuto|mappa
40|orso|un orso bruno in piedi|arrossa|la dipinge di rosso con un pennello|razzo
41|Artù|re Artù che estrae la spada dalla roccia|ruota|la fa girare su un dito|rete
42|rana||orna|la decora con una ghirlanda di luci|urna|un’urna greca dipinta
43|Remo|un antico romano con un remo in spalla|arma|le mette elmo e scudo|ramo
44|orrore|un mostro viola peloso con tanti denti|irrora|la spruzza con lo spruzzino|aurora|un’aurora boreale verde
45|Aurelio|un imperatore romano con la corona d’alloro|urla|le urla contro con il megafono|rullo
46|riccio||regge|la regge sulle spalle, come Atlante|reggia|un palazzo reale dorato
47|orca|un’orca che salta fuori dall’acqua|reca|la porta su un vassoio d’argento|riga
48|Orfeo|un poeta greco con la lira|arruffa|la spettina con tutte e due le mani|rovo
49|arpia|una donna uccello con gli artigli|ruba|la infila nel sacco, con la maschera da ladro|arpa
51|Leda|una regina greca con un cigno bianco|allatta|le dà il biberon|letto
52|alieno|un alieno viola con i tentacoli nel disco volante|allena|la allena con fischietto e cronometro|luna
53|lamia|la donna serpente della mitologia greca|lima|la leviga con una lima|lama|
54|Lear|un vecchio re nella tempesta|laurea|le mette il tocco e le dà il diploma|lira
61|Giotto|un pittore medievale che disegna un cerchio perfetto|agita|la scuote in uno shaker|aceto
62|cigno|un cigno bianco con la corona|accenna|la saluta con un cenno della mano|cena|un piatto di spaghetti fumanti
63|gemma||geme|geme sotto il suo peso|cima|la cima di un monte con la bandiera
64|Ciro|un pizzaiolo che fa volare la pizza|giura|ci giura sopra con la mano alzata|cera
71|gatto||guida|la guida con volante e casco|chiodo|un grosso chiodo storto
72|cane||agogna|la desidera, con gli occhi a cuore|cono|un cono gelato a tre gusti
73|Chioma|una ragazza con le trecce lunghissime|chiama|le telefona con una vecchia cornetta|gomma
74|Icaro|Icaro con le ali di piume, vicino al sole|cura|la cura con bende e cerotti|carro`;

export const RUOLI = [['s', 'Soggetto'], ['a', 'Azione'], ['o', 'Oggetto']];
export const CARTE = {}; // '11' → { s: 'tata', a: 'tatua', o: 'dado' }
export const ELENCO = SCHEDARIO.map((p, i) => ({ p, scena: SCENE[i], k: String(i).padStart(2, '0') }));
for (const r of TERNE.split('\n')) {
  const v = r.split('|'), k = v[0]; CARTE[k] = { s: v[1], a: v[3], o: v[5] };
  [['s', 1], ['a', 3], ['o', 5]].forEach(([ruolo, i]) => { if (v[i] !== SCHEDARIO[+k]) ELENCO.push({ p: v[i], scena: v[i + 1], k, ruolo }); });
}
const SCENE_CIFRE = `un paio di sci rossi piantati nella neve
una tazza di tè verde con la bustina
uno gnu con le corna curve e la barba
un amo da pesca con un vermetto
un re con la corona d’oro e lo scettro
una testa d’aglio con uno spicchio staccato
un bambino che fa ciao dal finestrino del treno
un’oca bianca che starnazza
un grappolo d’uva viola
un’ape gialla e nera che vola`.split('\n');
CIFRE.forEach((p, i) => ELENCO.push({ p, scena: SCENE_CIFRE[i], k: String(i) }));
const DOVE = new Map(ELENCO.map((x, i) => [x.k + ' ' + x.p, i]));
export const scenaDi = (k, p) => ELENCO[DOVE.get(k + ' ' + p)]?.scena || '';
// Il disegno c'è solo per le parole proposte: chi mette la propria parola usa la propria immagine.
export function figura(k, p, classe = '') {
  const i = DOVE.get(k + ' ' + p); if (i == null) return null;
  const c = i % 25; return h('span', { class: 'figura ' + classe, role: 'img', 'aria-label': ELENCO[i].scena, style: { 'background-image': `url(figure/${Math.floor(i / 25)}.webp)`, 'background-position': `${c % 5 * 25}% ${Math.floor(c / 5) * 25}%` } });
}
