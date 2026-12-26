// Misure della ciotola e legge del materiale, comuni alle due simulazioni e al disegno. Metri, secondi, pascal.
export const CIOTOLA = { R: 0.09, fondo: 0.009, orlo: 0.065, spessore: 0.0034 };   // sfera interna tagliata all'orlo
export const LATO = 0.192, ALTO = 0.144;
export const CY = CIOTOLA.fondo + CIOTOLA.R;
export const DITA = 4, BOLLE = 32;                  // le prime BOLLE voci dell'elenco dei corpi sono bolle d'aria, poi le perline
export const RAGGIO_PERLINA = 0.0024;
export const PIANO = { y: 0.009, r: 0.0885 };          // superficie piana: quota e raggio utile
export const PALA = { mezza: 0.031, r: 0.006, alta: 0.03 }; // spatola: mezza larghezza, raggio del bordo, altezza
export const VASCA = { x: 0.070, z: 0.050, y: 0.009, alta: 0.027 }; // vaschetta: mezze misure interne, fondo e orlo
export const PASSO_GRIGLIA = 0.020;                 // lato dei quadretti della griglia, che ha lame alte 16 mm
export const CELLA = { lato: 0.020, alta: 0.024 };  // stampo: celle dentro la vaschetta, con le pareti fino a questa quota
export const MAX_BRILLI = 4096;                     // brillantini e pagliuzze disegnati
export const MURO = { x: 0.088, su: -0.088, mensola: 0.083 }; // il muro è il piano visto di fronte: la gravità va lungo z, fino alla mensola
export const VOLUME_MAX = 330e-6;                   // slime, in metri cubi

const liscio = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// x = dose locale di attivatore: 0 colla, 1 slime (PVA e borace, arXiv 2402.19357), 2 duro e fragile.
// G è diviso per la densità (m²/s²); tau in secondi; limite è quanto può allungarsi (traccia di b) prima di strapparsi.
export function legge(x) {
  const s = liscio(x), d = Math.min(2, Math.max(0, x - 1));
  return { G: 0.012 + 0.888 * s + 1.1 * d, tau: 0.02 + 1.08 * s + 1.4 * d, limite: 60 - 38 * s - 17 * Math.min(1, d) };
}
export const LEGGE_WGSL = `
fn legge(x:f32)->vec3f{let s=smoothstep(0.,1.,x);let d=clamp(x-1.,0.,2.);return vec3f(.012+.888*s+1.1*d,.02+1.08*s+1.4*d,60.-38.*s-17.*min(1.,d));}`;

// Ogni particella porta quattro quantità tra 0 e 1: argilla, neve, metallo, cangiante. Mescolando si fa la media, quindi
// metà argilla e metà slime è burroso, metà neve e metà slime è nuvola. Argilla e neve decidono la fisica.
// Rispetto allo slime: rigidezza, tempo di rilassamento, allungamento a rottura, coesione; e 1/deformazione oltre cui
// la pasta cede e resta com'è.
export const FISICA_WGSL = `
struct Fis{G:f32,tau:f32,lim:f32,coes:f32,ced:f32}
fn conF(f:Fis,i:vec4f)->Fis{return Fis(f.G*i.x,f.tau*i.y,f.lim*i.z,f.coes,f.ced);}
fn fisica(m:vec2f)->Fis{let a=m.x;let n=m.y;let n2=n*n;let n3=n2*n;return Fis((1.+1.6*a+.6*a*a)*(1.-.7*n+1.2*n2),1.+24.*a+19.*n3,(1.-.2*a)*(1.-1.7*n+n2),(1.-.1*a)*(1.-.2*n-.7*n2),20.*smoothstep(.1,.5,a)+33.*n3);}`;
const _f = [0, 0, 0, 0, 0];
export function fisica(a, n) { const n2 = n * n, n3 = n2 * n; _f[0] = (1 + 1.6 * a + 0.6 * a * a) * (1 - 0.7 * n + 1.2 * n2); _f[1] = 1 + 24 * a + 19 * n3; _f[2] = (1 - 0.2 * a) * (1 - 1.7 * n + n2); _f[3] = (1 - 0.1 * a) * (1 - 0.2 * n - 0.7 * n2); _f[4] = 20 * liscio((a - 0.1) / 0.4) + 33 * n3; return _f; }
// Muro: quanto frena lo scorrere (1/s, da fermo e in corsa) e quanto resiste al distacco. a argilla, n neve, x posto sul muro:
// l'intonaco non è uguale dappertutto, così il lucido scende in colate e non a tendina.
export const MURO_WGSL = `
fn aderisce(m:vec2f,x:vec3f)->vec3f{let a=m.x;let n=m.y;let luc=(1.-min(1.,1.9*a))*(1.-min(1.,1.9*n));
 let onda=.5+.5*sin(x.x*230.+2.4*sin(x.x*97.+1.)+1.2*sin(x.z*41.));
 return vec3f(mix(2600.+1500.*a,mix(24000.,650.,smoothstep(.45,.95,onda)),luc),mix(9000.*(1.-.6*max(0.,2.*a-1.))*(1.-.7*n),0.,luc),mix(900.*(1.-.45*max(0.,2.*a-1.))*(1.+2.*n),6000.,luc));}`;
export function aderisce(a, n, x, z, o) { const luc = (1 - Math.min(1, 1.9 * a)) * (1 - Math.min(1, 1.9 * n)), w = 0.5 + 0.5 * Math.sin(x * 230 + 2.4 * Math.sin(x * 97 + 1) + 1.2 * Math.sin(z * 41)), q = Math.max(0, 2 * a - 1); o[0] = (2600 + 1500 * a) * (1 - luc) + (24000 - 23350 * liscio((w - 0.45) / 0.5)) * luc; o[1] = 9000 * (1 - 0.6 * q) * (1 - 0.7 * n) * (1 - luc); o[2] = 900 * (1 - 0.45 * q) * (1 + 2 * n) * (1 - luc) + 6000 * luc; return o; }
// Attrito con la superficie: si usa la composizione media della ciotola.
export const attritoDi = (a, n) => 1 + 0.4 * a + 0.4 * n ** 4;
export const LIVELLI = {
  // peso: con meno perline disponibili ognuna carica di più, così lo slime si sbriciola in ogni dettaglio
  // maglia della simulazione, distanza tra le particelle, passo di tempo, maglia del disegno
  alto:  { nx: 64, ny: 48, passo: 0.00173, dt: 4.3e-4, vx: 96, vy: 72, perline: 2200, peso: 1 },
  medio: { nx: 48, ny: 36, passo: 0.0023, dt: 5.8e-4, vx: 72, vy: 54, perline: 1300, peso: 1.5 },
  basso: { nx: 36, ny: 27, passo: 0.0031, dt: 7.7e-4, vx: 56, vy: 42, perline: 700, peso: 2.5 },
  cpu:   { nx: 32, ny: 24, passo: 0.004, dt: 1.35e-3, vx: 48, vy: 36, perline: 320, peso: 1.9 }
};
