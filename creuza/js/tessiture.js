// Materiali disegnati dal codice: per ogni fondo un'altezza, da cui escono colore, rilievo e ruvidità. Nessuna immagine esterna.
import * as THREE from './vendor/three.module.js';
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const mod = (a, b) => ((a % b) + b) % b, lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const rum = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => h2(mod(a, p), mod(b, p)); return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); };
const fbm = (x, y, p, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * rum(x, y, p); x *= 2; y *= 2; p *= 2; a *= .5; } return s / (1 - a * 2 + 1e-9 + a); };
const cella = (x, y, p, py = p) => { const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = mod(i + u, p), Y = mod(j + v, py), dx = i + u + .5 + (h2(X, Y) - .5) * .8 - x, dy = j + v + .5 + (h2(X + 40, Y) - .5) * .8 - y, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = h2(X, Y + 90); } else if (d < b) b = d; } return [a, b, id]; };
// Ogni disegno riceve u, v in 0..1 e restituisce [altezza 0..1, r, g, b, ruvidità]
const col = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function mattoni(u, v, { fx, fy, fuga, c1, c2, terra = [96, 84, 72], sfalsa = .5, muschio = .25 }) {
  const y = v * fy, r = Math.floor(y), x = u * fx + (r % 2) * sfalsa, i = mod(Math.floor(x), fx), a = x - Math.floor(x), b = y - r, w = fuga * (.7 + .8 * h2(i, r));
  const dx = Math.min(a, 1 - a) * fy / fx * (fx / fy) * 3.6, dy = Math.min(b, 1 - b), d = Math.min(dx, dy) + (rum(u * 90, v * 90, 90) - .5) * .09, m = sm(w, w + .14, d), n = fbm(u * 14, v * 14, 14), id = h2(i + 3, r + 7), l = fbm(u * 60, v * 60, 60, 3);
  const c = col([mix(c1[0], c2[0], id), mix(c1[1], c2[1], id), mix(c1[2], c2[2], id)], .66 + .34 * l + .28 * (n - .5)), mu = muschio * sm(.52, .72, n), f = col([mix(terra[0], 74, mu), mix(terra[1], 88, mu), mix(terra[2], 48, mu)], .55 + .4 * l);
  return [m * (.62 + .25 * id + .14 * l), mix(f[0], c[0], m), mix(f[1], c[1], m), mix(f[2], c[2], m), .82 + .14 * l];
}
const DISEGNI = {
  asfalto: (u, v) => { const n = fbm(u * 6, v * 6, 6, 5), g = rum(u * 170, v * 170, 170), g2 = rum(u * 85, v * 85, 85), cr = Math.abs(fbm(u * 5 + 3, v * 5, 5, 5) - .5), cre = 1 - sm(.0, .006, cr), t = 92 + 26 * (n - .5) + 34 * (g - .5) + 16 * (g2 - .5) - 38 * cre; return [.5 + .3 * g + .16 * g2 - .4 * cre, t, t * .99, t * .975, .88 - .12 * g]; },
  mattoni: (u, v) => mattoni(u, v, { fx: 9, fy: 42, fuga: .06, c1: [168, 92, 68], c2: [128, 70, 56] }),
  coste: (u, v) => { const q = mattoni(u, v, { fx: 8, fy: 32, fuga: .12, c1: [160, 88, 66], c2: [120, 68, 54], muschio: .5 }); q[0] *= .8 + .2 * Math.sin(v * 32 * Math.PI) ** 2; return q; },
  ciottoli: (u, v) => { const [a, b, id] = cella(u * 22, v * 22, 22), m = sm(.03, .22, b - a), l = fbm(u * 50, v * 50, 50, 3), t = mix(112, 196, id) * (.7 + .4 * l); return [m * (1 - a * .8), mix(70, t, m), mix(64, t * .97, m), mix(54, t * .91, m), .7 + .2 * l]; },
  gradoni: (u, v) => { const q = mattoni(u, v, { fx: 8, fy: 36, fuga: .08, c1: [150, 96, 78], c2: [112, 80, 70], muschio: .45 }); return q; },
  pietra: (u, v) => { const q = mattoni(u, v, { fx: 3, fy: 6, fuga: .015, c1: [150, 146, 138], c2: [118, 116, 112], terra: [70, 66, 60], muschio: .1 }); return q; },
  muro: (u, v) => { const [a, b, id] = cella(u * 12 + .35 * fbm(u * 12, v * 12, 12), v * 20 + .35 * fbm(u * 12 + 5, v * 12, 12), 12, 20), m = sm(.0, .2, b - a), l = fbm(u * 44, v * 44, 44, 4), n = fbm(u * 5, v * 5, 5, 4), t = mix(104, 156, id) * (.62 + .56 * l), mu = sm(.5, .72, n) * .55; let r = mix(124 * (.6 + .5 * l), t, m), g = mix(110 * (.6 + .5 * l), t * .96, m), bb = mix(96 * (.6 + .5 * l), t * .88, m); r = mix(r, 84, mu * .7); g = mix(g, 92, mu * .6); bb = mix(bb, 58, mu * .7); return [.25 + m * (.35 + .2 * id) + .2 * l, r, g, bb, .92]; },
  intonaco: (u, v) => { const n = fbm(u * 4, v * 4, 4, 5), l = fbm(u * 40, v * 40, 40, 4), cade = sm(.6, .66, fbm(u * 5 + 7, v * 5, 5, 5)), t = 205 * (.72 + .4 * n) * (.9 + .16 * l), k = 150 * (.6 + .6 * l); return [mix(.7 + .2 * l, .25 + .4 * l, cade), mix(t, k, cade), mix(t * .975, k * .93, cade), mix(t * .93, k * .83, cade), .92]; },
  legno: (u, v) => { const y = v * 7, r = Math.floor(y), b = y - r, m = sm(0, .035, Math.min(b, 1 - b)), l = fbm(u * 5 + r * 3, v * 90, 90, 4), id = h2(r, 5), t = mix(150, 186, id) * (.72 + .45 * l); return [m * (.7 + .3 * l), mix(28, t, m), mix(24, t * .8, m), mix(20, t * .58, m), .68]; },
  terra: (u, v) => { const n = fbm(u * 6, v * 6, 6, 5), l = fbm(u * 60, v * 60, 60, 4), k = .55 + .7 * l; return [l, mix(98, 74, n) * k * 1.3, mix(92, 90, n) * k * 1.3, mix(62, 44, n) * k * 1.3, .97]; },
};
export function materiale(nome, { lato = 512, forza = 2.2, metri = [1, 1], aniso = 8, ...altro } = {}) {
  const f = DISEGNI[nome], N = lato, C = new Uint8Array(N * N * 4), H = new Float32Array(N * N), R = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = f(x / N, y / N), i = y * N + x; H[i] = q[0]; C[i * 4] = lim(q[1], 0, 255); C[i * 4 + 1] = lim(q[2], 0, 255); C[i * 4 + 2] = lim(q[3], 0, 255); C[i * 4 + 3] = 255; R[i * 4 + 1] = q[4] * 255; R[i * 4 + 3] = 255; }
  const D = new Uint8Array(N * N * 4), g = (x, y) => H[mod(y, N) * N + mod(x, N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (g(x - 1, y) - g(x + 1, y)) * forza, dy = (g(x, y - 1) - g(x, y + 1)) * forza, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4; D[i] = (dx * l * .5 + .5) * 255; D[i + 1] = (dy * l * .5 + .5) * 255; D[i + 2] = (l * .5 + .5) * 255; D[i + 3] = 255; const o = lim(.62 + .6 * g(x, y)); C[i] *= o; C[i + 1] *= o; C[i + 2] *= o; }
  const T = (d, srgb) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.repeat.set(1 / metri[0], 1 / metri[1]); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return new THREE.MeshStandardMaterial({ map: T(C, true), normalMap: T(D), roughnessMap: T(R), roughness: 1, metalness: 0, ...altro });
}
export function tela(w, h, disegna, { srgb = true, ripeti = false, aniso = 8 } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; disegna(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t; }
// Facciata genovese: 4 finestre per 4 piani. Alfa 1 dove l'intonaco prende il colore della casa, 0 dove il colore è già quello vero.
export function facciata() {
  const N = 1024, P = N / 4, col = document.createElement('canvas'), mas = document.createElement('canvas'); col.width = col.height = mas.width = mas.height = N; const c = col.getContext('2d'), m = mas.getContext('2d');
  c.fillStyle = '#e4e0d8'; c.fillRect(0, 0, N, N); m.fillStyle = '#fff'; m.fillRect(0, 0, N, N);
  for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${h2(i, 1) > .5 ? '255,250,240' : '70,60,50'},${.03 * h2(i, 2)})`; const s = 4 + 60 * h2(i, 3); c.fillRect(h2(i, 4) * N, h2(i, 5) * N, s * .5, s); }
  const verdi = ['#2f5441', '#345c49', '#284a3a', '#3b5a4a'];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const id = h2(k, r + 20), x = k * P + P * .5, y = r * P + P * .5, w = P * .30, h = P * .56, X = x - w / 2, Y = y - h / 2, stato = id < .3 ? 0 : id < .72 ? 1 : 2; const R = (cl, a, b, d, e) => { c.fillStyle = cl; c.fillRect(a, b, d, e); m.fillStyle = '#000'; m.fillRect(a, b, d, e); };
    c.fillStyle = 'rgba(40,30,20,.20)'; c.fillRect(X - 13, Y + h, w + 26, 40); c.fillStyle = '#f4f1ea'; c.fillRect(X - 11, Y - 13, w + 22, h + 26); R('#cfcac0', X - 16, Y + h + 6, w + 32, 9);
    const g = c.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, '#0c1114'); g.addColorStop(.5, '#27343a'); g.addColorStop(1, '#141a1c'); R(g, X, Y, w, h); c.fillStyle = 'rgba(210,205,190,.55)'; if (id > .4) { c.fillRect(X + 4, Y + 4, w * .28, h - 8); c.fillRect(X + w * .7, Y + 4, w * .27, h - 8); } R('#e6e2d8', x - 2.5, Y, 5, h); c.fillStyle = '#e6e2d8'; c.fillRect(X, Y + h * .34, w, 4);
    const v = verdi[id * 4 | 0], per = (a, b) => { R(v, a, Y - 2, b, h + 4); for (let q = 0; q < 30; q++) { c.fillStyle = q % 2 ? 'rgba(0,0,0,.38)' : 'rgba(255,255,255,.10)'; c.fillRect(a + 5, Y + 4 + q * (h - 8) / 30, b - 10, (h - 8) / 60 + 1); } c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(a + b - 1, Y - 2, 3, h + 6); };
    if (stato === 0) { per(X, w / 2 - 1); per(x + 1, w / 2 - 1); } else { per(X - w * .52, w * .48); per(X + w + w * .04, w * .48); if (stato === 2) R(v, X, Y, w, h * .30); }
    if (r % 2 === 0) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(k * P, r * P + P - 9, P, 7); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(k * P, r * P + P - 2, P, 3); }
  }
  const mk = (q, s) => { const t = new THREE.CanvasTexture(q); if (s) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }; return { colore: mk(col, true), maschera: mk(mas) };
}
export const foglie = (tinta = [70, 98, 44]) => { const N = 256; return tela(N, N, c => { c.clearRect(0, 0, N, N); for (let i = 0; i < 420; i++) { const a = h2(i, 1) * 6.28, r = Math.sqrt(h2(i, 2)) * N * .42, x = N / 2 + Math.cos(a) * r, y = N / 2 + Math.sin(a) * r, k = .45 + .8 * h2(i, 3) * (1 - .3 * y / N), s = 6 + 9 * h2(i, 4); c.save(); c.translate(x, y); c.rotate(h2(i, 5) * 6.28); c.fillStyle = `rgb(${tinta[0] * k | 0},${tinta[1] * k | 0},${tinta[2] * k | 0})`; c.beginPath(); c.ellipse(0, 0, s, s * .42, 0, 0, 7); c.fill(); c.restore(); } }); };
