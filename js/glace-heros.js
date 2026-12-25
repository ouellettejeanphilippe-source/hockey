/*
 * LES JOUEURS DANS LES ÉCRANS DE LA TÉLÉ (JP, 24 déc. 2026 : *mettre les joueurs dans les animations entre les jeux* ; *animations
 * plus belles, modernes, très comme à la télé* ; docs/decisions.md). Les mêmes volumes que le dessin lisse, trois fois plus fins et
 * vus à la hauteur des yeux (data/glace-heros.bin, `node scripts/sprites/lisse/rendu.mjs tele`), aux couleurs du match : il patine
 * vers nous, s'arrête, puis fait son geste. Aucun dé, rien du moteur.
 *
 * Chaque `<canvas data-heros>` d'un écran est un joueur : `data-eq`, `data-geste` (`GESTES`), `data-rang` (il entre après les
 * autres), `data-miroir` (il regarde de l'autre côté), `data-gardien`, `data-vite` (il est déjà là : le grand « But ! »). Une image se teint une fois, une par image d'écran, et
 * tout se relâche quand l'écran se ferme.
 */
import { MATIERES, lirePlanches, paletteLisse, paletteDuGardien } from './glace-lisse.js';

const CASE = 960, PIEDS = 720;   // la case d'une planche, la ligne des patins dedans (scripts/sprites/lisse/rendu.mjs)
/* Ce qu'une case montre : les patins à `bas` de la hauteur, `haut` px de planche au-dessus d'eux ; un gardien est plus bas, plus large. */
const CADRE = { joueur: { haut: 590, bas: 70 }, gardien: { haut: 470, bas: 50 } };
/* L'ENTRÉE : `patine` s de foulée, `ecart` entre deux joueurs, `tour` s par foulée ; ensuite le geste. */
export const ENTREE = { patine: 1.1, ecart: 0.18, tour: 0.72 };
const FOULEE = Array.from({ length: 12 }, (_, k) => `foulee${2 * k}-SSE`);
const suite = (geste, vue, ks) => ks.map(k => `${geste}${k}-${vue}`);
/* Un geste : ses images d'ouverture, puis celles qui tournent, `pas` s chacune. */
const GESTES = {
  repos: { boucle: suite('repos', 'SSE', [0, 1, 2, 3]), pas: 0.38 },
  fete: { ouvre: suite('fete', 'S', [0, 1, 2]), boucle: suite('fete', 'S', [3, 2]), pas: 0.24 },
  decu: { boucle: suite('decu', 'S', [0, 1, 2, 3]), pas: 0.45 },
  garde: { boucle: suite('gGarde', 'S', [0, 1, 2, 3]), pas: 0.32 },
  arret: { ouvre: [...suite('gGarde', 'S', [0, 1, 2, 3, 0]), ...suite('gMitaine', 'S', [0, 1, 2, 3, 3, 3])], boucle: suite('gPapillon', 'S', [2, 3, 4, 5]), pas: 0.16 },
};
/* Un chiffre monte à sa valeur : dès `des` s, `ecart` s de plus par rang, en `dure` s. */
const MONTE = { des: 0.6, ecart: 0.12, dure: 0.6 };
/* L'image à montrer `t` s après le début de l'écran. Un gardien ne patine pas vers nous : il est déjà devant son filet. */
export function imageDuHeros({ geste, rang = 0, gardien = false, vite = false }, t, calme = false) {
  const G = GESTES[geste] || GESTES.repos;
  if (calme) return G.boucle[0];
  let u = t - rang * ENTREE.ecart;
  if (!gardien && !vite) { if (u < ENTREE.patine) return FOULEE[Math.floor(12 * (((u + 9 * ENTREE.tour) / ENTREE.tour + rang * 0.3) % 1))]; u -= ENTREE.patine; }
  const k = Math.max(0, Math.floor(u / G.pas)), o = G.ouvre || [];
  return k < o.length ? o[k] : G.boucle[(k - o.length) % G.boucle.length];
}
/* Toutes les images d'un héros, dans l'ordre où elles viennent. */
export const imagesDuHeros = h => [...new Set([...(h.gardien || h.vite ? [] : FOULEE), ...(GESTES[h.geste]?.ouvre || []), ...(GESTES[h.geste] || GESTES.repos).boucle])];

let planches = null;
const chargerLesHeros = () => planches ||= fetch('data/glace-heros.bin').then(r => { if (!r.ok) throw new Error('heros'); return lirePlanches(r); }).catch(() => { planches = null; return null; });

/* LE VRAI ÉCUSSON sur le chandail, quand la poitrine se voit au complet : à la place du rond des planches, sur un disque du chandail. */
const ROND = MATIERES.indexOf('ecusson'), CHANDAIL = 2 + 3 * MATIERES.indexOf('chandail');
function coudre(g, im, P, ecusson, miroir) {
  let x0 = im.w, x1 = 0, y0 = im.h, y1 = 0;
  for (let r = 0, k = 0; r < im.v.length; k += im.n[r++]) if (Math.floor(((im.v[r] & 127) - 1) / 3) === ROND) { const x = k % im.w, y = (k / im.w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x + im.n[r]); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0, h = y1 - y0, x = x0 + w / 2, y = y0 + w / 2;
  if (w < 24 || h < 0.55 * w) return;
  const c = P.subarray(4 * CHANDAIL, 4 * CHANDAIL + 3), f = 2.9 * w / Math.max(ecusson.naturalWidth, ecusson.naturalHeight), l = ecusson.naturalWidth * f, ht = ecusson.naturalHeight * f;
  g.save(); if (h < 0.8 * w) { g.beginPath(); g.rect(0, 0, im.w, y1 + 2); g.clip(); }   // un gardien accroupi : le bas de l'écusson est sous le ventre
  g.fillStyle = `rgb(${c.join()})`; g.beginPath(); g.arc(x, y, 0.95 * w, 0, 7); g.fill();
  g.translate(x, y); if (miroir) g.scale(-1, 1);   // le gaucher est la planche retournée, jamais son écusson
  g.drawImage(ecusson, -l / 2, -ht / 2, l, ht); g.restore();
}
/* Une planche teinte, la lumière de l'aréna par-dessus : d'en haut, elle éclaircit ; vers les patins, il s'assombrit. */
function teindre(im, P, ecusson, miroir) {
  const c = document.createElement('canvas'); c.width = im.w; c.height = im.h;
  const g = c.getContext('2d'), d = g.createImageData(im.w, im.h), D = new Uint32Array(d.data.buffer), Q = new Uint32Array(P.buffer);
  for (let r = 0, k = 0; r < im.v.length; k += im.n[r++]) if (im.v[r]) D.fill(Q[im.v[r] & 127], k, k + im.n[r]);
  g.putImageData(d, 0, 0);
  if (ecusson) coudre(g, im, P, ecusson, miroir);
  g.globalCompositeOperation = 'source-atop';
  const l = g.createLinearGradient(0, 0, im.w * 0.35, im.h);
  l.addColorStop(0, 'rgba(255,255,255,.2)'); l.addColorStop(0.35, 'rgba(255,255,255,0)'); l.addColorStop(0.62, 'rgba(6,10,28,0)'); l.addColorStop(1, 'rgba(6,10,28,.42)');
  g.fillStyle = l; g.fillRect(0, 0, im.w, im.h);
  return c;
}
/*
 * Les héros de `ou`, prêts à jouer : { lancer(), arreter() }. `couleurs` : celles du match (js/sur-glace.js), par club. Les planches arrivent
 * quand elles arrivent ; d'ici là, l'écran se tient sans eux.
 */
export function heros(ou, couleurs, { dpr = 1, calme = false, ecusson = () => '' } = {}) {
  const H = [...ou.querySelectorAll('canvas[data-heros]')].map(n => ({ n, eq: n.dataset.eq, geste: n.dataset.geste, rang: +n.dataset.rang || 0, gardien: 'gardien' in n.dataset, vite: 'vite' in n.dataset, miroir: 'miroir' in n.dataset, vu: '' }));
  const ecussons = {}, palettes = {}, teintes = new Map();
  let images = null, file = [];
  const teinte = (h, nom) => {
    const cle = `${h.eq}${h.gardien ? 'g' : ''}${h.miroir ? 'm' : ''}${nom}`;
    if (!teintes.has(cle)) teintes.set(cle, teindre(images.get(nom), palettes[cle[0] + h.gardien] ||= (h.gardien ? paletteDuGardien : paletteLisse)(couleurs[h.eq]), ecussons[h.eq], h.miroir));
    return teintes.get(cle);
  };
  const N = calme ? [] : [...ou.querySelectorAll('[data-n]')].map((n, i) => ({ n, i: Math.min(8, +getComputedStyle(n).getPropertyValue('--i') || 0), v: +n.dataset.n }));   // les chiffres qui montent
  const ecus = Promise.all([...new Set(H.map(h => h.eq))].map(async eq => { const im = new Image(), src = ecusson(eq); if (!src) return; im.src = src; try { await im.decode(); ecussons[eq] = im; } catch { /* le rond des planches reste */ } }));
  Promise.all([chargerLesHeros(), ecus]).then(([i]) => { images = i; if (i) file = H.flatMap(h => imagesDuHeros(h).map((nom, k) => [k + h.rang, h, nom])).sort((a, b) => a[0] - b[0]); });
  let t0 = null, raf = null;
  const compter = t => { for (const c of N) { const u = Math.min(1, Math.max(0, (t - MONTE.des - MONTE.ecart * c.i) / MONTE.dure)), v = String(Math.round(c.v * (1 - (1 - u) ** 3))); if (c.n.textContent !== v) c.n.textContent = v; } };
  const jouer = t => {
    compter(t);
    if (!images) return;
    for (let q = 0; q < 2 && file.length; q++) { const [, h, nom] = file.shift(); teinte(h, nom); }   // deux d'avance par image d'écran : jamais tout d'un coup
    for (const h of H) {
      const nom = imageDuHeros(h, t, calme); if (nom === h.vu) continue;
      const { n } = h, w = n.clientWidth, ht = n.clientHeight; if (!w) continue;
      if (!h.vu) { n.width = Math.round(w * dpr); n.height = Math.round(ht * dpr); }
      h.vu = nom;
      const C = CADRE[h.gardien ? 'gardien' : 'joueur'], im = images.get(nom), k = n.height / (C.haut + C.bas), g = n.getContext('2d'), sol = C.haut * k;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n.width, n.height);
      g.translate(n.width / 2, sol); if (h.miroir) g.scale(-1, 1);
      const o = g.createRadialGradient(0, 0, 0, 0, 0, 190 * k); o.addColorStop(0, 'rgba(0,4,16,.55)'); o.addColorStop(1, 'rgba(0,4,16,0)');
      g.save(); g.scale(1, 0.16); g.fillStyle = o; g.beginPath(); g.arc(0, 0, 190 * k, 0, 7); g.fill(); g.restore();   // son ombre sur la glace
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(teinte(h, nom), (im.x - CASE / 2) * k, (im.y - PIEDS) * k, im.w * k, im.h * k);
    }
  };
  const suivre = now => { if (!raf) return; t0 ??= now; jouer((now - t0) / 1000); raf = requestAnimationFrame(suivre); };
  return { lancer() { if (!raf) { compter(0); raf = requestAnimationFrame(suivre); } }, arreter() { cancelAnimationFrame(raf); raf = null; teintes.clear(); file = []; } };
}
