/*
 * SUR GLACE, LE DESSIN DE LA TÉLÉ : LE RUBAN ET LE CRAYON (JP, 29 déc. 2026, sur carte : « 2 : le ruban et le crayon » ;
 * docs/refonte-v44-sur-glace-diffusion.md). Les gens sont des photos collées au mur, leur nom sur du ruban à bâton, au marqueur ; ce qui
 * s'analyse se dessine au crayon sur le tableau du coach. Rien d'autre à la télé : l'avant-match, le but, un arrêt, l'entracte, la fin.
 *
 * Pur : des plans (js/glace-diffusion.js, js/glace-encadres.js) au HTML ; tout texte s'y échappe. `d`, le décor : { visage(id) : { src,
 * cadre, bg, eq }, ecusson(eq), bg(eq), club(eq) : « Oilers », nom(id), an(eq) : « 1984-85 » }. `--ca`, `--cb` : l'encre de chaque club (`crayons`), posées par l'écran.
 */
import { L, W, COIN, BLEUE, LIGNE_BUT, FILET, POINT } from './physique.js';
import { esc, hache } from './util.js';

/* ---------- les crayons ---------- */
/* Le crayon de chaque club : sa couleur qui se lit sur le blanc du tableau et le crème du ruban ; deux clubs pareils, l'autre couleur, puis le noir, le bleu, le rouge. */
const NOIR = '#1c1c1c', BLEU = '#1f57b0', ROUGE = '#a3161c', LISIBLE = 4.5, SEPARE = 110, CREME = 0.8;
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const clarte = h => rvb(h).map(v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
export const seLit = h => /^#[0-9a-f]{6}$/i.test(h || '') && (CREME + 0.05) / (clarte(h) + 0.05) >= LISIBLE;
export const separes = (a, b) => Math.hypot(...rvb(a).map((v, i) => v - rvb(b)[i])) >= SEPARE;
export function crayons(a, b) {
  const de = c => [c.bg, c.stripe, c.ink].filter(seLit), A = de(a)[0] || NOIR;
  return { A, B: [...de(b), NOIR, BLEU, ROUGE].find(c => separes(A, c)) };
}
const encre = eq => (eq ? ` style="color:var(--c${eq.toLowerCase()})"` : '');

/* ---------- le ruban, la photo ---------- */
const insecable = t => esc(t).replace(/ ([:;!?%–])|(\d) (?=\S)/g, (m, a, b) => (a ? `\u00a0${a}` : `${b}\u00a0`));
const souligne = t => insecable(t).replace(/_([^_]+)_/g, '<u>$1</u>');
/* Un bout de ruban : `sorte` : 'titre', 'nom', 'dit' ou 'sous'. Le nom rapetisse pour tenir : `--n`, son plus long bout qui ne se coupe pas. */
const plusLong = t => Math.max(...String(t).split(/(?<=-)|\s/).map(m => m.length));
export const ruban = (sorte, texte, eq = null) => (texte === '' || texte == null ? '' : `<p class="sg-ruban sg-r-${sorte}" style="--n:${plusLong(texte)};--p:${(hache(sorte, texte) * 3 - 1.5).toFixed(1)}deg"><span${encre(eq)}>${souligne(texte)}</span></p>`);
/* La photo collée au mur : un visage sur la couleur de son club, ou l'écusson. */
const cadre = v => `<span class="sg-photo${v.cadre ? ' sg-cadre' : ''}" data-eq="${v.eq}" style="--eq:${v.bg}"><img src="${esc(v.src)}" alt=""></span>`;
const lEcusson = (d, eq) => ({ src: d.ecusson(eq), cadre: true, bg: d.bg(eq), eq });
const photoDe = (d, q) => cadre(q.id ? d.visage(q.id) : lEcusson(d, q.eq));

/* ---------- la patinoire au crayon ---------- */
const P = 10, u = v => (v * P).toFixed(0);   // dix unités du dessin au mètre
const rond = (x, y, r, c) => `<circle cx="${u(x)}" cy="${u(y)}" r="${u(r)}" class="${c}"/>`;
const trait = (x0, y0, x1, y1, c) => `<path d="M${u(x0)} ${u(y0)}L${u(x1)} ${u(y1)}" class="${c}"/>`;
const PATINOIRE = `<rect x="${u(-L / 2)}" y="${u(-W / 2)}" width="${u(L)}" height="${u(W)}" rx="${u(COIN)}" class="r"/>${trait(0, -W / 2, 0, W / 2, 'r')}${rond(0, 0, POINT.r, 'b')}${[-1, 1].map(s => trait(s * BLEUE, -W / 2, s * BLEUE, W / 2, 'b') + trait(s * LIGNE_BUT, -W / 2 + 2, s * LIGNE_BUT, W / 2 - 2, 'r')
  + `<rect x="${u(s > 0 ? LIGNE_BUT : -LIGNE_BUT - FILET.profond)}" y="${u(-FILET.large / 2)}" width="${u(FILET.profond)}" height="${u(FILET.large)}" class="r"/>` + [-1, 1].map(t => rond(s * POINT.x, t * POINT.y, POINT.r, 'r')).join('')).join('')}`;
const dessin = (cadrage, html, quoi, debout) => `<svg viewBox="${debout ? [cadrage[1], cadrage[0], cadrage[3], cadrage[2]].join(' ') : cadrage.join(' ')}" role="img" aria-label="${esc(quoi)}">${debout ? `<g transform="matrix(0 1 1 0 0 0)">${html}</g>` : html}</svg>`;
const TOUTE = [u(-L / 2 - 0.5), u(-W / 2 - 0.5), u(L + 1), u(W + 1)], BOUT = [u(LIGNE_BUT - 19), u(-W / 2 - 0.5), u(L / 2 - LIGNE_BUT + 19.5), u(W + 1)];
const croix = (x, y, r, i) => { const de = k => (hache(x.toFixed(1), y.toFixed(1), k) - 0.5) * 0.5; return `<path pathLength="1" style="--i:${i}" class="m" d="M${u(x - r + de(1))} ${u(y - r + de(2))}L${u(x + r + de(3))} ${u(y + r)}M${u(x + r)} ${u(y - r + de(4))}L${u(x - r + de(5))} ${u(y + r)}"/>`; };
/* Les tirs au but, A à droite, B à gauche ; un but, entouré. */
const lesTirs = tirs => tirs.map((t, i) => { const s = t.eq === 'A' ? 1 : -1, x = s * t.x, y = s * t.y; return `<g${encre(t.eq)}>${croix(x, y, 0.65, i)}${t.but ? rond(x, y, 1.5, 'm') : ''}</g>`; }).join('');
/* Le chemin de la rondelle jusqu'au filet : pointillé, une croix où le tir est parti. */
function leChemin({ trace: t, eq }) {
  const [x, y] = t.at(-2);
  return `<g${encre(eq)}><path class="m sg-passe" d="M${t.slice(0, -1).map(([a, b]) => `${u(a)} ${u(b)}`).join('L')}"/>${croix(x, y, 0.8, 6)}<path pathLength="1" style="--i:12" class="m sg-tir" d="M${u(x)} ${u(y)}L${u(t.at(-1)[0])} ${u(t.at(-1)[1])}"/>${rond(...t.at(-1), 1.1, 'm')}</g>`;
}

/* ---------- le tableau du coach ---------- */
const auTableau = ({ titre, coin, dit }, corps, sorte) => `<div class="sg-crayon sg-c-${sorte}">${ruban('titre', titre)}${ruban('coin', coin)}<div class="sg-craie">${corps}</div>${dit ? `<p class="sg-c-dit">${souligne(dit)}</p>` : ''}</div>`;
const rangs = (l, d) => `<table>${d ? `<tr>${['A', 'B'].map(eq => `<th${encre(eq)}>${esc(d(eq))}</th>`).join('<td></td>')}</tr>` : ''}${l.map(([a, mot, b]) => `<tr><td${encre('A')}>${esc(a)}</td><th>${esc(mot)}</th><td${encre('B')}>${esc(b)}</td></tr>`).join('')}</table>`;
/* Où chacun commence, en parts de la patinoire : le long, le travers. */
const DEPART = { G: [[0.07, 0.5]], D: [[0.2, 0.24], [0.2, 0.76]], AG: [[0.4, 0.14]], AD: [[0.4, 0.86]], C: [[0.37, 0.5]] };
function lesPartants(noms) {
  return ['A', 'B'].map(eq => { const vus = {}; return noms[eq].map(s => { const [x, y] = DEPART[s.poste][vus[s.poste] = (vus[s.poste] ?? -1) + 1] || DEPART.C[0]; return `<b style="--x:${eq === 'A' ? x : 1 - x};--y:${eq === 'A' ? y : 1 - y};color:var(--c${eq.toLowerCase()})">${esc(s.nom)}</b>`; }).join(''); }).join('');
}

/* ---------- un plan, au complet ---------- */
const DESSINS = {
  /* Un joueur : sa photo, son nom, ce qu'il a fait. */
  colle: (q, d) => `<div class="sg-colle">${ruban('titre', q.titre)}${photoDe(d, q)}<div>${ruban('nom', q.nom, q.eq)}${ruban('dit', q.dit)}${ruban('sous', q.sous)}</div></div>`,
  /* Une reprise se nomme. */
  legende: q => `<div class="sg-legende">${ruban('titre', q.titre)}${ruban('nom', q.nom, q.eq)}${ruban('dit', q.dit)}</div>`,
  /* Deux ou trois photos au mur. */
  photos: (q, d) => `<div class="sg-mur sg-m${q.gens.length}">${ruban('titre', q.titre)}${ruban('coin', q.coin)}<div>${q.gens.map(g => `<figure class="${g.perd ? 'sg-perd' : ''}">${photoDe(d, g)}${ruban('nom', g.nom, g.eq)}${g.gros != null ? ruban('gros', String(g.gros), g.eq) : ''}${ruban('sous', g.sous)}</figure>`).join('')}</div>${ruban('dit', q.dit)}</div>`,
  table: (q, d) => auTableau(q, rangs(q.rangs, q.ids ? eq => d.nom(q.ids[eq === 'A' ? 0 : 1]) : eq => d.club(eq)), 'table'),
  stat: q => auTableau(q, `<p class="sg-chiffres"><b${encre('A')}>${esc(q.a)}</b><span>${esc(q.mot)}</span><b${encre('B')}>${esc(q.b)}</b></p>`, 'stat'),
  liste: q => auTableau(q, `<ul class="${q.cases ? 'sg-cases' : ''}">${q.lignes.map((l, i) => `<li style="--i:${i}"><b${encre(l.eq)}>${esc(l.gros)}</b><span>${esc(l.petit)}</span></li>`).join('')}</ul>`, 'liste'),
  tirs: q => auTableau(q, dessin(TOUTE, PATINOIRE + lesTirs(q.tirs), 'Les tirs au but des deux clubs'), 'tirs'),
  but: q => auTableau({ ...q, dit: null }, `${dessin(BOUT, PATINOIRE + leChemin(q), 'Le chemin de la rondelle jusqu\'au filet')}<div><b${encre(q.eq)}>${esc(q.gros)}</b><p class="sg-c-dit">${souligne(q.dit)}</p></div>`, 'but'),
  depart: q => auTableau(q, `<div class="sg-partants">${dessin(TOUTE, PATINOIRE, 'La formation partante')}${dessin(TOUTE, PATINOIRE, '', true)}${lesPartants(q.noms)}</div>`, 'depart'),
  /* Tout un club, au crayon : un trio par ligne, les duos, le gardien. */
  equipe: (q, d) => auTableau({ titre: 'L\'alignement', coin: d.an(q.eq) }, `<div${encre(q.eq)}>${[...q.trios, ...q.duos, [q.gardien]].map((l, i) => `<p class="${i === q.trios.length || i === q.trios.length + q.duos.length ? 'sg-tete' : ''}">${l.map(n => `<span>${esc(n)}</span>`).join('')}</p>`).join('')}</div>`, 'equipe'),
};
export const plan = (q, d) => DESSINS[q.type](q, d);
/* Les plans d'un rideau : le plan à l'écran, où on en est, les boutons ; `stats` : la table cachée derrière « Toutes les stats ». */
export const emission = ({ nombre, suite, stats }) => `<div class="sg-emission"><div class="sg-ecran" aria-live="polite"></div></div><div class="sg-regie">${stats ? '<button type="button" class="btn sg-vers-stats" aria-pressed="false">Toutes les stats</button>' : ''}<span class="sg-points" aria-hidden="true">${'<i></i>'.repeat(nombre)}</span><button type="button" class="btn go" data-rideau>▶ ${esc(suite)}</button></div>`;
export const toutesLesStats = l => auTableau({ titre: 'Toutes les stats' }, rangs(l), 'table sg-serre');
