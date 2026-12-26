/*
 * L'ALLURE DE CHAQUE JOUEUR, lue sur son portrait (JP, 25 déc. 2026 : *que les sprites aient plus l'air de vraies personnes*) → data/allures.json.
 *   { id: 'PCLB' } : la peau (0 pâle à 5 foncée), les cheveux (0 noir, 1 brun, 2 châtain, 3 blond, 4 roux), longs ou pas (1, 0), la barbe (0 rasé, 1 de quelques jours, 2 pleine)
 * RIEN QUE LES PIXELS de img/mugs/{id}.webp, jamais un nom ni une origine : la peau au milieu du visage, les cheveux au-dessus du front et de
 * chaque côté du cou, le menton contre la joue. Dans le doute (noir et blanc, un casque, une photo de match, un visage pas à sa place), pas
 * d'entrée : le jeu prend l'allure neutre. Le navigateur ne sert qu'à lire le WebP. Se lance à la main (une minute) :
 *   node scripts/allures.mjs                             écrit data/allures.json
 *   node scripts/allures.mjs --planche voir.png [graine]  30 portraits au hasard à côté de ce qui en est lu, n'écrit rien d'autre
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { generateur } from '../js/util.js';

/* Dans la page : les mesures d'un portrait, en Lab (la clarté 0 à 100, `a` vers le rouge, `b` vers le jaune). */
function mesurer(d, N) {
  const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const lab = i => { const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map(lin), x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const zone = (x0, y0, x1, y1) => { const o = []; for (let y = Math.round(y0 * N); y < y1 * N; y += 2) for (let x = Math.round(x0 * N); x < x1 * N; x += 2) { const i = (y * N + x) * 4; if (d[i + 3] > 200) o.push([...lab(i), x / N, y / N]); } return o; };
  const med = (l, k) => { const v = l.map(q => q[k]).sort((a, b) => a - b); return v[v.length >> 1]; }, milieu = l => (l.length ? [0, 1, 2].map(k => med(l, k)) : null), ecart = (p, q) => Math.hypot((p[0] - q[0]) * 0.6, p[1] - q[1], p[2] - q[2]);
  const non = pourquoi => ({ non: pourquoi });
  /* LE FOND : détouré, ou de studio, uni des deux côtés de la tête. */
  const coins = [zone(0, 0.02, 0.14, 0.4), zone(0.86, 0.02, 1, 0.4)], plein = Math.ceil(0.14 * N / 2) * Math.ceil(0.38 * N / 2) * 0.5, opaque = coins.some(l => l.length > plein), fond = opaque ? milieu(coins.flat()) : null;
  if (opaque) { const tous = coins.flat(), ecarts = tous.map(q => ecart(q, fond)).sort((a, b) => a - b); if (ecarts[ecarts.length * 0.85 | 0] > 13) return non('pas un fond de studio'); }
  if (fond && fond[0] < 24) return non('un fond d\'aréna, sombre');
  const estFond = q => fond && ecart(q, fond) < 9;
  /* LES YEUX : la ligne la plus sombre des deux côtés du nez ; le reste du visage se place d'après eux. */
  const rang = (y, xs, k) => { const l = xs.flatMap(([a, b]) => zone(a, y, b, y + 0.007)); return l.length ? l.reduce((n, q) => n + q[k], 0) / l.length : 0; }, creux = (de, a, note) => { let m = -99, ou = de; for (let y = de; y <= a; y += 0.00625) { const n = note(y); if (n > m) { m = n; ou = y; } } return ou; };
  const YEUX = [[0.38, 0.45], [0.55, 0.62]], BOUCHE = [[0.45, 0.55]], oeil = creux(0.31, 0.52, y => (rang(y - 0.05, YEUX, 0) + rang(y + 0.05, YEUX, 0)) / 2 - rang(y, YEUX, 0));
  /* LA PEAU : le haut des joues, sous les yeux, et le bas du front ; assez rose et jaune (pas de noir et blanc), et la même partout dans le visage. */
  const joues = [...zone(0.37, oeil + 0.045, 0.44, oeil + 0.1), ...zone(0.56, oeil + 0.045, 0.63, oeil + 0.1), ...zone(0.44, oeil - 0.1, 0.56, oeil - 0.065)], peau = milieu(joues.filter(q => q[0] > 18));
  if (!peau || peau[1] < 4 || peau[2] < 6 || peau[1] > 32 || peau[2] > 42) return non('pas une peau en couleur');
  const visage = zone(0.38, oeil - 0.03, 0.62, oeil + 0.12), part = visage.filter(q => ecart(q, peau) < 17).length / visage.length; if (part < 0.62) return non('le visage n\'est pas à sa place');
  const estPeau = q => ecart(q, peau) < 15;
  if (peau[0] < 50 && peau[1] > 18) return non('une photo trop sombre');   // une peau pâle mal éclairée rougit ; une peau foncée, non
  /* LES CHEVEUX : du haut de la tête à la peau du front, colonne par colonne ; ni le fond, ni la peau. */
  const haut = [], pres = q => fond && ecart(q, fond) < 13; let front = 0, cols = 0;
  for (let x = 0.4; x <= 0.6; x += 0.02) {
    const l = zone(x, 0.02, x + 0.008, 0.42).sort((a, b) => a[4] - b[4]); let k = 0; while (k < l.length && (pres(l[k]) || (fond && ecart(l[k], l[0]) < 9))) k++;
    const debut = l[k]?.[4] ?? 0.42, ici = []; while (k < l.length && !(estPeau(l[k]) && l.slice(k, k + 4).every(estPeau))) ici.push(l[k++]);
    haut.push(...ici.slice(ici.length * 0.25 | 0, Math.ceil(ici.length * 0.85)));   // ni le bord flou sur le fond, ni la racine sur le front
    front += (l[k]?.[4] ?? 0.42) - debut; cols++;
  }
  front /= cols;
  const tempes = [...zone(0.27, 0.3, 0.33, 0.4), ...zone(0.67, 0.3, 0.73, 0.4)].filter(q => !estFond(q) && !estPeau(q)), chauve = front < 0.035, poils = chauve ? tempes : haut, poil = milieu(poils.length > 12 ? poils : tempes);
  if (!poil) return non('pas de cheveux à lire');
  if (poil[2] < -4 || poil[1] > 24 || poil[1] < -6 || (poil[0] > 62 && poil[2] < 9 && !chauve)) return non('un casque');   // bleu, rouge, vert ou blanc
  if (haut.length > 30 && !chauve) { const e = haut.map(q => Math.abs(q[2] - poil[2]) + Math.abs(q[1] - poil[1])).sort((a, b) => a - b); if (e[e.length * 0.8 | 0] > 24) return non('un casque ou une casquette'); }
  /* LA BOUCHE, pour savoir où est le menton : la ligne la plus rouge et la plus sombre au milieu, sous les yeux. */
  const bouche = creux(oeil + 0.14, oeil + 0.27, y => rang(y, BOUCHE, 1) * 1.2 - rang(y, BOUCHE, 0) * 0.5 + (rang(y - 0.04, BOUCHE, 0) + rang(y + 0.04, BOUCHE, 0)) * 0.25), H = bouche - oeil;
  /* LONGS : des cheveux de chaque côté du cou, au menton, plus haut que le col. */
  const bas = bouche + 0.12 * H, cote = (a, b) => { const l = zone(a, bas, b, bas + 0.4 * H), t = Math.ceil((b - a) * N / 2) * Math.ceil(0.4 * H * N / 2); return l.filter(q => !estFond(q) && ecart(q, poil) < 15 && !estPeau(q)).length / t; }, longs = [cote(0.23, 0.33), cote(0.67, 0.77)];
  /* LA BARBE : le menton et la mâchoire contre la joue, dans la même lumière ; la moustache ne suffit pas. */
  const menton = zone(0.44, bouche + 0.2 * H, 0.56, bouche + 0.42 * H), machoire = [...zone(0.35, bouche - 0.1 * H, 0.4, bouche + 0.2 * H), ...zone(0.6, bouche - 0.1 * H, 0.65, bouche + 0.2 * H)];
  const sombre = l => l.filter(q => q[0] < peau[0] - 14).length / Math.max(1, l.length), M = milieu(menton) || peau;
  return { peau, poil: ecart(poil, peau) < 14 || poil[0] > peau[0] - 4 ? null : poil, front, longs, barbe: [sombre(menton), sombre(machoire)], ombre: peau[0] - M[0], oeil, bouche };
}
const classer = m => {
  if (m.non) return null;
  const [L, a, b] = m.poil || [16, 5, 6], P = m.peau, clair = P[0] > 76 ? 0 : P[0] > 65 ? 1 : P[0] > 56 || (P[0] > 48 && L >= 6) ? 2 : P[0] > 46.5 ? 3 : P[0] > 33 ? 4 : 5;   // chauve, rien à lire : bruns
  const cheveux = L < 10 ? 0 : a >= 11 && a > b * 0.55 && L > 23 && m.front > 0.06 ? 4 : L < 22 ? 1 : L < 34 || b < 9 ? 2 : 3;
  return [clair, cheveux, Math.min(...m.longs) > 0.35 ? 1 : 0, m.barbe[0] > 0.6 && m.barbe[1] > 0.4 && m.ombre > 14 ? 2 : m.barbe[0] > 0.38 && m.ombre > 7 ? 1 : 0].join('');
};

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const racine = new URL('../', import.meta.url), k = process.argv.indexOf('--planche'), voir = k > 0 && process.argv[k + 1], des = generateur(process.argv[k + 2] || 'portraits');
let ids = readdirSync(new URL('img/mugs/', racine)).filter(f => /^\d+\.webp$/.test(f)).map(f => f.slice(0, -5)).sort();

if (voir) ids = ids.map(id => [des(), id]).sort((x, y) => x[0] - y[0]).slice(0, 30).map(x => x[1]);
const nav = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), page = await nav.newPage({ viewport: { width: 1500, height: 990 } });
await page.setContent('<body></body>');
await page.evaluate(`window.mesurer = ${mesurer}; window.un = async b => { const im = new Image(); im.src = 'data:image/webp;base64,' + b; await im.decode(); const N = im.naturalWidth, c = document.createElement('canvas'); if (N < 160 || im.naturalHeight !== N) return { non: 'trop petite' }; c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return window.mesurer(g.getImageData(0, 0, N, N).data, N); };`);
const sortie = {}, sans = {}, lus = [];
for (let i = 0; i < ids.length; i += 40) {
  const lot = ids.slice(i, i + 40), b64 = lot.map(id => readFileSync(new URL(`img/mugs/${id}.webp`, racine)).toString('base64'));
  (await page.evaluate(l => Promise.all(l.map(window.un)), b64)).forEach((m, j) => { const c = classer(m); if (c) sortie[lot[j]] = c; else sans[m.non] = (sans[m.non] || 0) + 1; lus.push([lot[j], c, m, b64[j]]); });
}
if (voir) {
  const { paletteLisse } = await import('../js/glace-lisse.js'), club = { bg: '#1b2a4a', epaule: '#ffffff', casque: '#1b2a4a', pantalon: '#1b2a4a' };
  const teinte = (c, m) => { const p = paletteLisse(club, { peau: +c[0], cheveux: +c[1], barbe: +c[3] }); return `rgb(${[...p.slice((m * 8 + 5) * 4, (m * 8 + 5) * 4 + 3)]})`; };
  await page.setContent(`<body style="margin:0;background:#dfe6ee;font:11px Arial;display:grid;grid-template-columns:repeat(10,150px)">${lus.map(([id, c, m, b]) => `<div style="height:330px"><img src="data:image/webp;base64,${b}" width="146" height="146" style="background:#9ab">${c ? `<div style="display:flex;height:70px"><i style="flex:1;background:${teinte(c, 1)}"></i><i style="flex:1;background:${teinte(c, 9)}"></i><i style="flex:1;background:${teinte(c, 12)}"></i></div><b>${c}</b> ${['rasé', 'courte', 'barbe'][c[3]]}${c[2] === '1' ? ', LONGS' : ''}<br>peau ${m.peau.map(Math.round)} poil ${m.poil?.map(Math.round)}<br>b ${m.barbe.map(x => x.toFixed(2))} o ${m.ombre.toFixed(0)} l ${m.longs.map(x => x.toFixed(1))}` : `<br>pas lu : ${m.non}`}<br>${id}</div>`).join('')}</body>`);
  await page.screenshot({ path: voir });
} else {
  writeFileSync(new URL('data/allures.json', racine), `{\n${Object.entries(sortie).map(([id, c]) => `"${id}":"${c}"`).join(',').replace(/(.{0,150}),/g, '$1,\n')}\n}\n`);
  console.log(`${Object.keys(sortie).length} allures sur ${ids.length} portraits`, sans, [0, 1, 2, 3].map(i => Object.values(sortie).reduce((o, c) => (o[c[i]] = (o[c[i]] || 0) + 1, o), {})));
}
await nav.close();
