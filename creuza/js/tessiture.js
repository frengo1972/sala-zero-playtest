// Tele disegnate dal codice: scritte, rete, tabella portanumero. I materiali fotografici stanno in foto.js.
import * as THREE from './vendor/three.module.js';
export function tela(w, h, disegna, { srgb = true, ripeti = false, aniso = 8 } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; disegna(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t; }
