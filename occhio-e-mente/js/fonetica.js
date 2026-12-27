// Conversione fonetica: conta il suono, non la lettera. Vocali e H valgono niente, una doppia vale una cifra.
export const SUONI = [
  ['0', 'S, Z, SC dolce', 'sci'], ['1', 'T, D', 'tè'], ['2', 'N, GN', 'gnu'], ['3', 'M', 'amo'], ['4', 'R', 're'],
  ['5', 'L, GL dolce', 'aglio'], ['6', 'C e G dolci', 'ciao'], ['7', 'C e G dure, CH, GH, Q', 'oca'], ['8', 'F, V', 'uva'], ['9', 'P, B', 'ape'],
];
// Tessere per l'esercizio cifra-suono: ogni tessera ha un solo valore.
export const TESSERE = [['s', 0], ['z', 0], ['sci', 0], ['t', 1], ['d', 1], ['n', 2], ['gn', 2], ['m', 3], ['r', 4], ['l', 5], ['gli', 5], ['ci', 6], ['ge', 6], ['ca', 7], ['go', 7], ['chi', 7], ['ghe', 7], ['qu', 7], ['f', 8], ['v', 8], ['p', 9], ['b', 9]];

const SEMPLICI = { s: 0, z: 0, t: 1, d: 1, n: 2, m: 3, r: 4, l: 5, q: 7, k: 7, f: 8, v: 8, p: 9, b: 9 };
const GL_DURA = /^(glic|glif|gliss|glipt|glia)|geroglif|neglig|angli|gangli/;
export const pulisci = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');

// Restituisce le cifre della parola, oppure null se contiene lettere senza regola (x, j, w, y) o è vuota.
export function inCifre(testo) {
  const p = pulisci(testo);
  if (!p || /[xjwy]/.test(p)) return null;
  let r = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if ('aeiouh'.includes(c)) continue;
    if (c === p[i + 1] || (c === 'c' && p[i + 1] === 'q')) continue; // la doppia si legge una volta sola, sulla seconda lettera
    const s = p[i + 1] || '', dolce = s === 'i' || s === 'e';
    if (c === 's' && s === 'c' && (p[i + 2] === 'i' || p[i + 2] === 'e')) { r += '0'; i++; }
    else if (c === 'g' && s === 'n') { r += '2'; i++; }
    else if (c === 'g' && s === 'l' && p[i + 2] === 'i' && !GL_DURA.test(p)) { r += '5'; i++; }
    else if (c === 'c' || c === 'g') r += dolce ? '6' : '7';
    else r += SEMPLICI[c];
  }
  return r;
}

// Schedario di partenza da 00 a 99: parole concrete, facili da vedere.
export const SCHEDARIO = `sasso sedia zaino asma zorro sella socio sacco zuffa zuppa
tazza dado tana duomo torre tela doccia tacco tuffo topo
naso nido nonna gnomo nero anello noce anca nave nube
mazza moto mano mummia muro mela miccia mago muffa mappa
razzo rete rana ramo rolls-royce rullo riccio riga rovo arpa
lassie letto luna lama lira ulula luce lago lava lupo
gesso aceto cina gemma cera cielo ceci cieco ciuffo geep
gas gatto cane gomma carro gallo cuccia cuoco caffè cubo
fossa foto fune fumo faro foglia foce fuoco fava fibbia
pesce piede pane piuma pera palla pece pacco baffo pipa`.split(/\s+/);

// Una cifra sola: le stesse parole degli esempi della tavola dei suoni.
export const CIFRE = SUONI.map(x => x[2]);
export const CHIAVI = [...CIFRE.keys()].map(String).concat(SCHEDARIO.map((_, i) => String(i).padStart(2, '0')));
export const proposta = k => (k.length === 1 ? CIFRE : SCHEDARIO)[+k]; // '5' e '05' sono schede diverse
