// Sala Zero, motore 1.7.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Materiali fotografici: colore, rilievo e ruvidità in due tessiture a strati, con copie ridotte e filtro anisotropico.
// Le foto stanno in un solo foglio a caselle quadrate. Il foglio del colore è normalizzato: la media di ogni casella vale 0,22
// in luce lineare, così il gioco moltiplica il suo colore per `foto.rgb / .22` e la foto porta solo le variazioni.
// Il foglio dei rilievi ha la normale tangente in rosso e verde (verso l'alto: OpenGL) e la ruvidità in blu.
export async function materiali(gl, { colore, rilievi, colonne = 4, lato = 512, strati, anisotropia = 16 }) {
  const e = gl.getExtension('EXT_texture_filter_anisotropic'), massimo = e ? gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;
  const carica = async (url, interno) => {
    const im = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = gl.createTexture(), passo = im.width / colonne, tela = document.createElement('canvas'), c = tela.getContext('2d', { willReadFrequently: true });
    tela.width = tela.height = lato; gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(lato) + 1 | 0, interno, lato, lato, strati);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    for (let i = 0; i < strati; i++) { c.drawImage(im, i % colonne * passo, Math.floor(i / colonne) * passo, passo, passo, 0, 0, lato, lato); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, lato, lato, 1, gl.RGBA, gl.UNSIGNED_BYTE, c.getImageData(0, 0, lato, lato)); }
    im.close(); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    return t;
  };
  const [uFoto, uRilF] = await Promise.all([carica(colore, gl.SRGB8_ALPHA8), carica(rilievi, gl.RGBA8)]), m = { uFoto, uRilF, massimo, campioni: 0,
    // campioni anisotropi: 1 lo spegne. Si può cambiare a ogni fotogramma.
    nitidi(n) { n = e ? Math.max(1, Math.min(n, massimo)) : 1; if (n === m.campioni) return; m.campioni = n; if (e) for (const t of [uFoto, uRilF]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texParameterf(gl.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, n); } },
    elimina() { gl.deleteTexture(uFoto); gl.deleteTexture(uRilF); } };
  m.nitidi(anisotropia); return m;
}
// Nello shader. foto(): colore relativo su un piano. rilievo(): inclinazione (x, y) e ruvidità (z).
// fotoTri() proietta la foto lungo i tre assi dell'oggetto: nessuna coordinata da stendere, nessuna stiratura sulle curve.
export const GLSL_MATERIALI = `
uniform highp sampler2DArray uFoto,uRilF;
vec3 foto(vec2 u,float s){return texture(uFoto,vec3(u,s)).rgb*4.5454;}
vec3 rilievo(vec2 u,float s){vec3 r=texture(uRilF,vec3(u,s)).rgb;return vec3(r.xy*2.-1.,r.z);}
// p posizione e n normale nell'oggetto, l metri per ripetizione, s strato, f forza del rilievo. Restituisce il colore relativo; n esce piegata, ruv la ruvidità della foto
vec3 fotoTri(vec3 p,inout vec3 n,float l,float s,float f,out float ruv){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;p/=l;vec3 c=vec3(0.),t=vec3(0.),g=sign(n);ruv=0.;
 if(w.x>.02){vec2 u=vec2(p.z*g.x,p.y);c+=foto(u,s)*w.x;vec3 r=rilievo(u,s);t+=vec3(0.,r.y,r.x*g.x)*w.x;ruv+=r.z*w.x;}
 if(w.y>.02){vec2 u=vec2(p.x,p.z*g.y);c+=foto(u,s)*w.y;vec3 r=rilievo(u,s);t+=vec3(r.x,0.,r.y*g.y)*w.y;ruv+=r.z*w.y;}
 if(w.z>.02){vec2 u=vec2(p.x*g.z,p.y);c+=foto(u,s)*w.z;vec3 r=rilievo(u,s);t+=vec3(r.x*g.z,r.y,0.)*w.z;ruv+=r.z*w.z;}
 n=normalize(n+t*f);return c;}
`;
