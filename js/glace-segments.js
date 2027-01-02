/*
 * SUR GLACE, LES SEGMENTS DE LA DIFFUSION (JP, 29 déc. 2026 : *il faut garder la version qu'on avait, mais ajouter features, pas changer le
 * thème* ; docs/refonte-v44-sur-glace-diffusion.md). L'avant-match, l'entracte et l'après-match, dans l'habillage de la télé choisi le 25 déc. :
 * des aplats aux couleurs des clubs, le nom en gros, le mot sur blanc. Les bandes et les tableaux sont ceux des arrêts (js/glace-encadres.js).
 *
 * Pur : des plans (js/glace-diffusion.js) au HTML ; tout texte s'y échappe. `d`, le décor : { bg(eq), ink(eq), ecusson(eq), photo(id) : en HTML,
 * nom(id) : au complet, an(eq) : « 1984-85 », saison(id) }.
 */
import { L, W, COIN, BLEUE, LIGNE_BUT, FILET, POINT } from './physique.js';
import { esc } from './util.js';
import { bande, parNom, plateau } from './glace-encadres.js';
import { presentation } from './glace-tele.js';

const insecable = t => esc(t).replace(/ ([:;!?%–])|(\d) (?=\S)/g, (m, a, b) => (a ? `\u00a0${a}` : `${b}\u00a0`));
const habit = (d, eq) => `--eq:${d.bg(eq)};--eq-ink:${d.ink(eq)}`;
const bloc = (sorte, { titre, coin, dit }, corps) => `<div class="sg-segment sg-s-${sorte}">${titre ? `<h3>${insecable(titre)}${coin ? `<b>${insecable(coin)}</b>` : ''}</h3>` : ''}${corps}${dit ? `<p class="sg-s-dit">${insecable(dit)}</p>` : ''}</div>`;
const photo = (d, q) => `<span class="sg-photo">${q.id ? d.photo(q.id) : `<img src="${esc(d.ecusson(q.eq))}" alt="">`}</span>`;

/* ---------- la patinoire vue d'en haut ---------- */
const P = 10, u = v => (v * P).toFixed(0);   // dix unités du dessin au mètre
const rond = (x, y, r, plus) => `<circle cx="${u(x)}" cy="${u(y)}" r="${u(r)}" ${plus}/>`;
const trait = (x0, y0, x1, y1, c) => `<path d="M${u(x0)} ${u(y0)}L${u(x1)} ${u(y1)}" class="${c}"/>`;
const PATINOIRE = `<rect x="${u(-L / 2)}" y="${u(-W / 2)}" width="${u(L)}" height="${u(W)}" rx="${u(COIN)}" class="g"/>${trait(0, -W / 2, 0, W / 2, 'r')}${rond(0, 0, POINT.r, 'class="b"')}${[-1, 1].map(s => trait(s * BLEUE, -W / 2, s * BLEUE, W / 2, 'b') + trait(s * LIGNE_BUT, -W / 2 + 2, s * LIGNE_BUT, W / 2 - 2, 'r')
  + `<rect x="${u(s > 0 ? LIGNE_BUT : -LIGNE_BUT - FILET.profond)}" y="${u(-FILET.large / 2)}" width="${u(FILET.profond)}" height="${u(FILET.large)}" class="r"/>` + [-1, 1].map(t => rond(s * POINT.x, t * POINT.y, POINT.r, 'class="r"')).join('')).join('')}`;
const dessin = (cadrage, html, quoi, debout) => `<svg viewBox="${debout ? [cadrage[1], cadrage[0], cadrage[3], cadrage[2]].join(' ') : cadrage.join(' ')}" role="img" aria-label="${esc(quoi)}">${debout ? `<g transform="matrix(0 1 1 0 0 0)">${html}</g>` : html}</svg>`;
const TOUTE = [u(-L / 2 - 0.5), u(-W / 2 - 0.5), u(L + 1), u(W + 1)], BOUT = [u(LIGNE_BUT - 19), u(-W / 2 - 0.5), u(L / 2 - LIGNE_BUT + 19.5), u(W + 1)];
const point = (d, eq, x, y, r, i) => rond(x, y, r, `class="p" style="--i:${i};${habit(d, eq)}"`);
/* Les tirs au but, A à droite, B à gauche ; un but est gros, cerclé. */
const lesTirs = (d, tirs) => tirs.map((t, i) => { const s = t.eq === 'A' ? 1 : -1; return (t.but ? rond(s * t.x, s * t.y, 1.9, `class="c" style="--i:${i}"`) : '') + point(d, t.eq, s * t.x, s * t.y, t.but ? 1.3 : 0.75, i); }).join('');
/* Le chemin de la rondelle, puis le tir jusqu'au filet. */
function leChemin(d, { trace: t, eq }) {
  const ligne = (l, c) => `<path class="${c}" d="M${l.map(([a, b]) => `${u(a)} ${u(b)}`).join('L')}"/>`, passe = t.slice(0, -1), tir = t.slice(-2);
  return `<g style="${habit(d, eq)}">${ligne(passe, 'm sg-passe')}${ligne(tir, 'm sg-tir')}${ligne(tir, 'k sg-tir')}</g>${point(d, eq, ...tir[0], 1.1, 8)}${point(d, eq, ...tir[1], 0.8, 14)}`;
}
/* Où chacun commence, en parts de la patinoire : le long, le travers. */
const DEPART = { G: [[0.07, 0.5]], D: [[0.2, 0.24], [0.2, 0.76]], AG: [[0.4, 0.14]], AD: [[0.4, 0.86]], C: [[0.37, 0.5]] };
const lesPartants = (d, noms) => ['A', 'B'].map(eq => { const vus = {}; return noms[eq].map(s => { const [x, y] = DEPART[s.poste][vus[s.poste] = (vus[s.poste] ?? -1) + 1] || DEPART.C[0]; return `<b style="--x:${eq === 'A' ? x : 1 - x};--y:${eq === 'A' ? y : 1 - y};${habit(d, eq)}">${esc(s.nom)}</b>`; }).join(''); }).join('');

/* ---------- un plan, au complet ---------- */
const DESSINS = {
  presentation: q => presentation(q.clubs),
  /* Un joueur : la bande des arrêts, et une phrase. */
  joueur: (q, d) => bloc('joueur', { dit: q.sous }, bande({ bg: d.bg(q.eq), ink: d.ink(q.eq), visage: d.photo(q.id), petit: q.titre, gros: parNom(d.nom(q.id)).gros, dit: insecable(q.dit) })),
  /* Deux ou trois photos, deux clubs : chacun son nom sur sa couleur. */
  photos: (q, d) => bloc('photos', q, `<div>${q.gens.map(g => `<figure style="${habit(d, g.eq)}">${photo(d, g)}<figcaption>${esc(g.nom)}</figcaption>${g.gros != null ? `<b>${esc(String(g.gros))}</b>` : ''}${g.sous ? `<small>${insecable(g.sous)}</small>` : ''}</figure>`).join('')}</div>`),
  /* Les joueurs à passif des deux clubs : le visage, l'insigne de ce qu'il fait (doré, une légende), son passif, son moment. */
  passifs: (q, d) => bloc('passifs', q, `<div>${['A', 'B'].map(eq => `<ul style="${habit(d, eq)}">${q.gens[eq].map((g, i) => `<li style="--i:${i}">${photo(d, { id: g.id, eq })}<i class="sg-insigne${g.legende ? ' sg-legende' : ''}" aria-hidden="true">${g.ico}</i><span><small>${esc(g.nom)}</small><b>${insecable(g.passif)}</b><em>${insecable(`${g.quand} : ${g.fait}`)}</em></span></li>`).join('')}</ul>`).join('')}</div>`),
  table: (q, d) => bloc('table', q, plateau({ rangs: q.rangs }, d)),
  stat: (q, d) => bloc('stat', q, plateau({ mot: q.mot, a: esc(String(q.a)), b: esc(String(q.b)) }, d)),
  /* L'analyse de l'entracte (js/glace-analyse.js) : ses phrases l'une après l'autre. */
  analyse: q => bloc('analyse', q, q.lignes.map((l, i) => `<p style="--i:${i}"><b>${insecable(l.gros)}</b><span>${insecable(l.dit)}</span></p>`).join('')),
  liste: (q, d) => bloc('liste', q, q.lignes.map((l, i) => `<p style="--i:${i};${habit(d, l.eq)}"><span>${insecable(l.gros)}</span><b>${insecable(l.petit)}</b></p>`).join('')),
  tirs: (q, d) => bloc('tirs', q, dessin(TOUTE, PATINOIRE + lesTirs(d, q.tirs), 'Les tirs au but des deux clubs')),
  but: (q, d) => bloc('but', q, dessin(BOUT, PATINOIRE + leChemin(d, q), 'Le chemin de la rondelle jusqu\'au filet') + `<h4 style="${habit(d, q.eq)}">${esc(q.gros)}</h4>`),
  depart: (q, d) => bloc('depart', q, `<div>${dessin(TOUTE, PATINOIRE, 'La formation partante')}${dessin(TOUTE, PATINOIRE, '', true)}${lesPartants(d, q.noms)}</div>`),
};
export const segment = (q, d) => DESSINS[q.type](q, d);
/* Les plans d'un rideau : le plan à l'écran, où on en est, les boutons ; `stats` : la table au complet, derrière « Toutes les stats ». */
export const emission = ({ nombre, suite, stats }) => `<div class="sg-emission"><div class="sg-ecran" aria-live="polite"></div></div><div class="sg-regie">${stats ? '<button type="button" class="btn sg-vers-stats" aria-pressed="false">Toutes les stats</button>' : ''}<span class="sg-points" aria-hidden="true">${'<i></i>'.repeat(nombre)}</span><button type="button" class="btn go" data-rideau>▶ ${esc(suite)}</button></div>`;
export const toutesLesStats = table => bloc('stats', { titre: 'Toutes les stats' }, table);
