/*
 * SUR GLACE, L'ARÉNA EN PERSPECTIVE PENDANT LE JEU (JP, 25 déc. 2026, sur carte : les deux caméras, « Derrière ton joueur » et « De côté, comme à la
 * télé » ; docs/decisions.md). La caméra bouge à chaque image : js/glace-arene.js, un rayon par pixel, ne suivrait pas. Ici, la même aréna en
 * quelques centaines de triangles, peinte par la carte graphique : la glace du match, la bande et ses annonces, deux balcons de foule.
 * Les joueurs se dessinent par-dessus, à la même caméra (`surLePlan`). Sans WebGL 2, ces deux caméras ne s'offrent pas.
 */
import { mele, rvb } from './glace-foule.js';
import { BAS, HAUT, NOIR, RANG, annonces, habitsDe, partisansDeLoin } from './glace-arene.js';
import { L, W, COIN } from './physique.js';
import { hache } from './util.js';

const TUILE = { places: 48, rangs: 16, l: 16, h: 24 };   // la foule : un carreau qui se répète, `l` × `h` pixels par partisan
const LENTE = 25;
let offerte = null;
/* Ce navigateur peint-il en trois dimensions ? Demandé une fois. */
export const sceneOfferte = () => (offerte ??= (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })());

const SOMMETS = `#version 300 es
in vec3 p;in vec3 t;uniform vec3 o, u, v, f;uniform vec2 k;out vec3 uv;out float loin;void main() { vec3 q = p - o;float d = dot(q, f);loin = d;uv = t;gl_Position = vec4(dot(q, u) * k.x, dot(q, v) * k.y, d * 1.002 - 0.4, d);}`;
const COULEUR = `#version 300 es
precision mediump float;in vec3 uv;in float loin;uniform sampler2D glace, foule, murs;out vec4 c;void main() { c = uv.z < 0.5 ? texture(glace, uv.xy) : uv.z < 1.5 ? texture(foule, uv.xy, -1.4) * vec4(vec3(clamp(1.0 - uv.y / 46.0, 0.3, 0.85) * clamp((loin - 6.0) / 24.0, 0.18, 1.0)), 1.0) : texture(murs, uv.xy, -0.7);}`;

/* Le tour de la glace, un point tous les mètres : { x, y, nx, ny : la normale vers les gradins, s : le chemin fait }. */
function tour() {
  const l = [], X = L / 2 - COIN, Y = W / 2 - COIN, un = (x, y, a) => l.push({ x: x + COIN * Math.cos(a), y: y + COIN * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
  for (const [cx, cy, a0] of [[X, Y, 0], [-X, Y, 1], [-X, -Y, 2], [X, -Y, 3]]) for (let i = 0; i <= 10; i++) un(cx, cy, (a0 + i / 10) * Math.PI / 2);
  l.push(l[0]);
  let s = 0;
  return l.map((q, i) => { if (i) s += Math.hypot(q.x - l[i - 1].x, q.y - l[i - 1].y); return { ...q, s }; });
}
/* Les triangles : la position et la case de texture (z : 0 la glace, 1 la foule, 2 les murs). */
function relief() {
  const T = tour(), bout = T[T.length - 1].s, d = [], quad = (a, b, c, e) => d.push(...a, ...b, ...c, ...b, ...e, ...c);
  const pt = (q, e, z, u, v, m) => [q.x + q.nx * e, q.y + q.ny * e, z, u, v, m];
  // la glace : un éventail sous tout le tour
  for (let i = 1; i < T.length; i++) for (const q of [{ x: 0, y: 0 }, T[i - 1], T[i]]) d.push(q.x, q.y, 0, q.x / L + 0.5, q.y / W + 0.5, 0);
  const murs = 11, tours = Math.round(bout / (murs * 5)) || 1, places = Math.round(bout / RANG.large / TUILE.places);
  const bande = (e0, z0, e1, z1, v0, v1, m, fois) => { for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], ua = a.s / bout * fois, ub = b.s / bout * fois; quad(pt(a, e0, z0, ua, v0, m), pt(b, e0, z0, ub, v0, m), pt(a, e1, z1, ua, v1, m), pt(b, e1, z1, ub, v1, m)); } };
  const rangs = B => (B.a - B.de) / RANG.creux;
  bande(0, 0, 0, 1.1, 0.25, 0, 2, tours);                                            // la bande et ses annonces
  bande(0, 1.1, 0.25, 1.1, 0.28, 0.28, 2, 1);
  bande(0.25, 1.1, BAS.de, BAS.z0, 0.45, 0.45, 2, 1);
  bande(BAS.de, BAS.z0, BAS.a, BAS.z1, 0, rangs(BAS), 1, places);
  bande(BAS.a, BAS.z1, BAS.a, HAUT.z0, 0.98, 0.52, 2, tours * 4);                    // la façade du balcon
  bande(BAS.a, HAUT.z0, HAUT.de, HAUT.z0, 0.45, 0.45, 2, 1);
  bande(HAUT.de, HAUT.z0, HAUT.a, HAUT.z1, rangs(BAS), rangs(BAS) + rangs(HAUT), 1, places);
  return new Float32Array(d);
}
/* Le carreau de foule : les mêmes partisans que le plan large (js/glace-partisans.js). */
function carreauDeFoule({ locaux, eux, lieu = {} }) {
  const { places, rangs, l, h } = TUILE, manteaux = lieu.foule?.neutres || 0, w = places * l, im = new ImageData(w, rangs * h), vide = mele(rvb(locaux[0]), NOIR, 0.8), dessin = partisansDeLoin(habitsDe(locaux, eux), mele(rvb(locaux[0]), NOIR, 0.7));
  for (let r = 0; r < rangs; r++) for (let i = 0; i < places; i++) {
    const g = hache(i, r), P = hache(i, r, 'manteau') < manteaux ? 4 + ((i + r) & 3) : g < 0.5 ? 0 : g < 0.8 ? 1 : g < 0.88 ? 2 + (i & 1) : 4 + ((i + r) & 3), assis = g >= 0.05 && i % 24 !== 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
      const c = (assis && dessin(P, hache(r, i), (i + r) & 1 ? 'mains' : 'assis', 'face', x / l, (h - 1 - y) / h)) || vide, k = ((r * h + y) * w + i * l + x) * 4;
      im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255;
    }
  }
  return im;
}
const lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
/* Les murs, de haut en bas : la bande et ses annonces, le dessus doré, l'allée, la façade du balcon. */
function carreauDesMurs({ locaux, lieu = {} }) {
  const cv = new OffscreenCanvas(704 * 4, 64 * 4), g = cv.getContext('2d'), loc = lieu.siege ? mele(rvb(locaux[0]), ...lieu.siege) : rvb(locaux[0]), css = c => `rgb(${c.map(Math.round)})`, pubs = annonces(locaux);
  g.scale(4, 4); g.textAlign = 'center'; g.font = '800 9px "Barlow Condensed", sans-serif';
  g.fillStyle = '#f0f3f6'; g.fillRect(0, 0, 704, 16);
  if (lieu.bande === 'ecran') { g.fillStyle = '#0c0f1a'; g.fillRect(0, 2, 704, 12); }
  if (lieu.bande !== 'nue') for (let i = 0; i < 11; i++) { g.fillStyle = css(pubs[i % pubs.length]); g.fillRect(i * 64 + 7, 4, 50, 8);
    g.fillStyle = lum(pubs[i % pubs.length]) > 140 ? '#14161f' : '#f0f3f6'; g.fillText(['CAP 82-0', 'SUR GLACE', '82 MATCHS'][i % 3], i * 64 + 32, 11.2, 46);
  }
  g.fillStyle = '#e2b13c'; g.fillRect(0, 0, 704, 2); g.fillRect(0, 14, 704, 6);
  g.fillStyle = lieu.neige ? '#a8bad6' : css(mele(loc, NOIR, 0.7)); g.fillRect(0, 20, 704, 12);
  g.fillStyle = css(mele(loc, NOIR, 0.3)); g.fillRect(0, 32, 704, 32);
  g.fillStyle = css(mele(rvb(locaux[1]), [255, 255, 255], 0.25)); for (let i = 0; i < 11; i++) g.fillRect(i * 64 + 6, 40, 40, 14);
  return cv;
}
/*
 * La scène du match sur le canevas `cv` : `peindre(C, taille)`, C une caméra de js/glace-arene.js, `taille` les pixels d'appareil par px CSS ; `fermer()`.
 */
export function ouvrirLaScene(cv, glace, clubs) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const P = gl.createProgram();
  for (const [genre, texte] of [[gl.VERTEX_SHADER, SOMMETS], [gl.FRAGMENT_SHADER, COULEUR]]) { const s = gl.createShader(genre); gl.shaderSource(s, texte); gl.compileShader(s); gl.attachShader(P, s); }
  gl.linkProgram(P);
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null;
  gl.useProgram(P);
  const d = relief(), lieu = n => gl.getUniformLocation(P, n), net = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  for (const [n, ou] of [['p', 0], ['t', 12]]) { const a = gl.getAttribLocation(P, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 24, ou); }
  const poser = (i, im, bord) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, i === 0 ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, bord], [gl.TEXTURE_WRAP_T, i === 1 ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
    if (net) gl.texParameterf(gl.TEXTURE_2D, net.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  };
  poser(0, glace, gl.CLAMP_TO_EDGE); poser(1, carreauDeFoule(clubs), gl.REPEAT); poser(2, carreauDesMurs(clubs), gl.REPEAT);
  ['glace', 'foule', 'murs'].forEach((n, i) => gl.uniform1i(lieu(n), i));
  gl.enable(gl.DEPTH_TEST); gl.clearColor(...NOIR.map(v => v / 255), 1);
  const U = Object.fromEntries(['o', 'u', 'v', 'f', 'k'].map(n => [n, lieu(n)]));
  // UN APPAREIL QUI PEINE : trente images de suite plus lentes que `LENTE` ms, l'aréna se peint plus petite ; les joueurs, eux, restent nets
  let echelle = 1, avant = 0, lentes = 0;
  return {
    peindre(C, taille) {
      const t = performance.now(), ecart = t - avant; avant = t;
      if (ecart < 250) lentes = ecart > LENTE ? lentes + 1 : 0;
      if (lentes >= 30 && echelle > 0.4) { echelle *= 0.7; lentes = 0; }
      const dpr = taille * echelle, w = Math.round(C.w * dpr), h = Math.round(C.h * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const n of ['o', 'u', 'v', 'f']) gl.uniform3fv(U[n], C[n]);
      gl.uniform2f(U.k, 2 * C.k, 2 * C.k * C.w / C.h);
      gl.drawArrays(gl.TRIANGLES, 0, d.length / 6);
    },
    fermer() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
