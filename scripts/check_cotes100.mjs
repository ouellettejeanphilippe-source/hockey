/*
 * LES COTES SUR 100 SE JUGENT (19 déc. 2026 ; js/cotes-sur-100.js). Sur les 55 saisons, chaque club jouable à Sur glace
 * (9 avants, 4 défenseurs, un gardien au moins) :
 *
 *   le calibrage    la moyenne et l'écart type de chaque mesure, remesurés, sont ceux de `CALIBRE` (à un dixième
 *                   d'écart type près, l'écart type à 5 % près) : une saison neuve ou une formule changée le rougit,
 *                   et le juge imprime les constantes à recopier ;
 *   l'échelle       chaque cote entre 50 et 99 ; le club médian entre 75 et 80, le meilleur dans les 90, le pire
 *                   sous 70 ; un joueur entre 40 et 99 ;
 *   monotones       une cote sur 20 de plus chez un joueur ne baisse jamais ce qu'elle résume (l'attaque, la défense,
 *                   le gardien, la vitesse, la robustesse, le désavantage, l'OV du club et du joueur) ;
 *   les connus      le Canadien de 1976-77 est le premier de sa saison, les Oilers de 1984-85 dans les deux premiers (JP, 21 déc. 2026) ; le Canadien est
 *                   parmi les cinq premiers de sa décennie, les Oilers tiennent trois des cinq premières places des années
 *                   1980 ; le PP et le PK viennent des unités de ses joueurs (JP, 21 déc. 2026).
 *   un seul OV      celui d'un joueur à Sur glace est `ovDe` (js/niveaux.js), que le Rogue et le 82-0 montrent (JP, 31 déc. 2026).
 *
 *   node scripts/check_cotes100.mjs      (trois secondes)
 */
import { exiger, borne, informer, verdict } from './verdict.mjs';
import fs from 'node:fs';
import { shard, SAISONS } from './lib/shards.mjs';
import { copieDeJoueur } from '../js/sim.js';
import { estD, surCent } from '../js/util.js';
import { ovDe } from '../js/niveaux.js';
import { alignementDeGlace, lireLAlignement, brutesDuClub, ecartsDuClub, clubSur100, joueurSur100, lireLeJoueur, CALIBRE, COTES_DU_CLUB, POIDS_OV } from '../js/cotes-sur-100.js';

const jouable = pool => pool.filter(p => p.p === 'F').length >= 9 && pool.filter(estD).length >= 4 && pool.some(p => p.p === 'G');
const clubs = [];
for (const s of SAISONS) {
  const e = shard(s);
  for (const [t, pool] of Object.entries(e.byTeam)) {
    if (!jouable(pool)) continue;
    const lu = lireLAlignement(alignementDeGlace(pool.map(copieDeJoueur)), e.players);
    clubs.push({ s, t, lu, tous: e.players, an: e.an || null, b: brutesDuClub(lu, e.players, t, e.an || null), c: clubSur100(lu, e.players, t, e.an || null) });
  }
}
informer('les clubs-saisons jouables', `${clubs.length} sur ${SAISONS.length} saisons`);

// LE CALIBRAGE
const stat = v => { const m = v.reduce((t, x) => t + x, 0) / v.length; return [m, Math.sqrt(v.reduce((t, x) => t + (x - m) ** 2, 0) / v.length)]; };
const mesure = {};
for (const k of ['att', 'def', 'gar', 'vit', 'rob', 'ppJoueurs', 'pk']) mesure[k] = stat(clubs.map(c => c.b[k]));
// l'OV se combine des écarts types aux constantes remesurées
const zs = clubs.map(c => { const z = k => (c.b[k] - mesure[k][0]) / mesure[k][1]; return POIDS_OV.att * z('att') + POIDS_OV.def * z('def') + POIDS_OV.gar * z('gar'); });
mesure.ov = stat(zs);
const arrondi = ([m, et]) => `[${+m.toFixed(2)}, ${+et.toFixed(3)}]`;
informer('le calibrage remesuré (à recopier dans `CALIBRE` s\'il a dérivé)', Object.entries(mesure).map(([k, v]) => `${k}: ${arrondi(v)}`).join(', '));
for (const [k, [m, et]] of Object.entries(mesure)) {
  const [m0, et0] = CALIBRE[k];
  exiger(`le calibrage de ${k} est à jour`, Math.abs(m - m0) <= 0.1 * et && Math.abs(et - et0) <= 0.05 * et, `${arrondi([m, et])} mesuré, ${arrondi([m0, et0])} écrit`);
}

// L'ÉCHELLE
const toutes = clubs.flatMap(c => COTES_DU_CLUB.map(k => c.c[k]));
exiger('chaque cote d\'un club est entre 50 et 99', toutes.every(x => Number.isInteger(x) && x >= 50 && x <= 99), `${Math.min(...toutes)} à ${Math.max(...toutes)}`);
const ov = clubs.map(c => c.c.ov).sort((a, b) => a - b);
const q = p => ov[Math.min(ov.length - 1, Math.floor(ov.length * p))];
informer('l\'OV des clubs : le pire, 10 %, 25 %, la médiane, 75 %, 90 %, 99 %, le meilleur', [ov[0], q(0.1), q(0.25), q(0.5), q(0.75), q(0.9), q(0.99), ov[ov.length - 1]].join(' · '));
borne('le club médian', q(0.5), 75, 80);
borne('le meilleur club de l\'histoire', ov[ov.length - 1], 90, 99);
borne('le pire club de l\'histoire', ov[0], 55, 69);
borne('le 1 % du haut', q(0.99), 88, 96);
const joueurs = clubs.flatMap(c => [...c.lu.trios.flat().map(j => joueurSur100(j, 'F')), ...c.lu.paires.flat().map(j => joueurSur100(j, 'D')), ...(c.lu.gardien ? [joueurSur100(c.lu.gardien, 'G')] : [])]);
const ovJ = joueurs.map(j => j.ov), cotesJ = joueurs.flatMap(j => j.cotes.map(x => x[1]));
exiger('chaque cote d\'un joueur est entre 40 et 99', [...ovJ, ...cotesJ].every(x => x >= 40 && x <= 99), `${[...ovJ, ...cotesJ].reduce((a, x) => Math.min(a, x), 99)} à ${[...ovJ, ...cotesJ].reduce((a, x) => Math.max(a, x), 40)}`);   // reduce : un étalement de toutes les cotes dépasse la pile
const ovJt = ovJ.slice().sort((a, b) => a - b);
informer('l\'OV des joueurs alignés : 10 %, la médiane, 90 %, le meilleur', [ovJt[Math.floor(ovJt.length * 0.1)], ovJt[Math.floor(ovJt.length / 2)], ovJt[Math.floor(ovJt.length * 0.9)], ovJt[ovJt.length - 1]].join(' · '));

// UN SEUL OV (JP, 31 déc. 2026) : celui de Sur glace est celui de la fiche du Rogue et du 82-0
{
  const { players } = shard('1992-93'), autres = players.filter(p => joueurSur100(lireLeJoueur(p, players), p.p === 'G' ? 'G' : estD(p) ? 'D' : 'F').ov !== ovDe(p, players));
  exiger('l\'OV d\'un joueur est le même dans tous les modes (js/niveaux.js `ovDe`)', autres.length === 0, `${players.length} joueurs, ${autres.length} écarts`);
}

// MONOTONES : un cran de plus chez un joueur, jamais une cote de moins
let fautes = 0, essais = 0;
const copie = lu => ({ trios: lu.trios.map(t => t.map(j => ({ ...j }))), paires: lu.paires.map(t => t.map(j => ({ ...j }))), gardien: lu.gardien && { ...lu.gardien } });
// [qui (un avant du 2e trio, le défenseur de la 1re paire, le gardien, l'avant au meilleur Désavantage), l'axe, ce qu'il monte]
// (23 déc. 2026, `POIDS_JOUEUR` mesuré : la DEF ne lit plus l'OV des défenseurs, mais les cotes défensives ; le Jeu, la Vitesse d'un
// défenseur montent son attaque, plus sa défense ; la Précision, la Passe et la Mise en échec, qui se jouent, y pèsent)
const RESUME = [['F', 'tir', ['att']], ['F', 'finition', ['att']], ['F', 'creation', ['att']], ['F', 'jeu', ['att']], ['F', 'cote', ['att', 'vit']], ['F', 'defense', ['def']], ['F', 'coups', ['def']], ['D', 'defense', ['def']], ['D', 'creation', ['att']], ['D', 'jeu', ['att']], ['D', 'cote', ['att', 'vit']], ['D', 'robustesse', ['def', 'rob']], ['PK', 'desavantage', ['pk']], ['G', 'arrets', ['gar', 'ov']]];   // le PK ne lit plus le gardien : la moyenne du Désavantage de ses unités (JP, 21 déc. 2026)
for (const c of clubs.filter((_, i) => i % 7 === 0)) {
  const avant = ecartsDuClub(brutesDuClub(c.lu, c.tous, c.t, c.an));
  for (const [qui, axe, ks] of RESUME) {
    const lu = copie(c.lu);
    const j = qui === 'G' ? lu.gardien : qui === 'D' ? lu.paires[0][0] : qui === 'PK' ? lu.trios.flat().sort((a, b) => b.desavantage - a.desavantage)[0] : lu.trios[1][1];
    if (!j || j[axe] >= 20) continue;
    const poste = qui === 'PK' ? 'F' : qui;
    const ovAvant = joueurSur100(j, poste).ov;
    j[axe]++;
    const apres = ecartsDuClub(brutesDuClub(lu, c.tous, c.t, c.an));
    const ovApres = joueurSur100(j, poste).ov;
    essais++;
    if (ks.some(k => apres[k] < avant[k] - 1e-12) || apres.ov < avant.ov - 1e-12 || ovApres < ovAvant) fautes++;
    if (!ks.every(k => apres[k] > avant[k])) fautes++;
  }
}
exiger('un cran de plus chez un joueur monte ce qu\'il résume et ne baisse rien', fautes === 0, `${fautes} faute(s) sur ${essais} essais`);
exiger('l\'échelle d\'un joueur monte d\'un cran à l\'autre', Array.from({ length: 20 }, (_, i) => surCent(i + 1)).every((x, i, a) => !i || x > a[i - 1]), Array.from({ length: 20 }, (_, i) => surCent(i + 1)).join(' '));

// LES CONNUS
const an = s => parseInt(s, 10);
const rangs = (c, L) => 1 + L.filter(x => x.c.ov > c.c.ov).length;
const dire = c => `${c.s} ${c.t} : ${COTES_DU_CLUB.map(k => `${k.toUpperCase()} ${c.c[k]}`).join(', ')}`;
for (const [s, t, d0] of [['1984-85', 'EDM', 1980], ['1976-77', 'MTL', 1970]]) {
  const c = clubs.find(x => x.s === s && x.t === t);
  if (!c) { exiger(`${s} ${t} existe`, false); continue; }
  const saison = rangs(c, clubs.filter(x => x.s === s)), decennie = rangs(c, clubs.filter(x => an(x.s) >= d0 && an(x.s) < d0 + 10));
  informer(`${s} ${t}`, `${dire(c)} — ${saison}e de sa saison, ${decennie}e de sa décennie`);
  // 1984-85 EDM DANS LES DEUX PREMIERS (JP, 21 déc. 2026, sur carte : « Dans les deux premiers ») : le juge suit la vraie LNH,
  // où Philadelphie a fini 1er (113 points contre 109). Avec la règle du quart, Lumley (12 matchs sur 80 à Edmonton) va au
  // banc ; Philadelphie (Lindbergh, le Vezina) passe devant, à 91 contre 90. Montréal 1976-77 reste le premier.
  const borne = t === 'EDM' ? 2 : 1;
  exiger(`${s} ${t} est ${borne === 1 ? 'le premier' : 'dans les deux premiers'} de sa saison`, saison <= borne, `${saison}e`);
  if (t === 'MTL') exiger(`${s} ${t} est parmi les cinq premiers de sa décennie`, decennie <= 5, `${decennie}e`);
}
// LA DYNASTIE (20 déc. 2026) : depuis que le 4e trio compte (l'alignement d'un vrai match), les Oilers de 1984-85 sont 6e de
// leur décennie, à égalité avec les Flyers de la même saison ; leur époque, c'est la dynastie : au moins trois des cinq
// premiers clubs des années 1980 sont des Oilers. LES ÉGALITÉS (JP, 20 déc. 2026 : *compter les égalités*) : une place se
// compte comme `rangs` la compte ailleurs dans ce script, 1 + les clubs strictement meilleurs ; couper la liste à cinq
// tirait au sort dans une égalité (le gardien à la moitié de l'OV : quatre clubs à 90, dont deux Oilers, derrière deux à 91).
const annees80 = clubs.filter(x => an(x.s) >= 1980 && an(x.s) < 1990);
const cinqPremiers = annees80.filter(c => rangs(c, annees80) <= 5).sort((p, q) => q.c.ov - p.c.ov);
exiger('les Oilers tiennent au moins trois des cinq premières places des années 1980 (les égalités comptées comme les rangs)', cinqPremiers.filter(x => x.t === 'EDM').length >= 3, cinqPremiers.map(x => `${x.s} ${x.t} ${x.c.ov} (${rangs(x, annees80)}e)`).join(', '));
// LE PP ET LE PK DES JOUEURS (JP, 21 déc. 2026, sur carte : « Celui des joueurs ») : la moyenne de l'Avantage (le Désavantage) de
// ses unités, ce que la glace joue ; plus de vraies stats du club, qui ne se jouaient pas. Le club aux meilleures unités d'avantage
// de chaque saison a son meilleur PP, aux meilleures unités de désavantage son meilleur PK
{
  let ok = 0, n = 0;
  for (const s of SAISONS) {
    const L = clubs.filter(x => x.s === s); if (L.length < 4) continue; n++;
    const max = (f, g) => { const m = Math.max(...L.map(f)); return L.filter(x => f(x) === m).some(x => g(x) === Math.max(...L.map(g))); };
    if (max(x => x.b.ppJoueurs, x => x.c.pp) && max(x => x.b.pk, x => x.c.pk)) ok++;
  }
  exiger('le PP et le PK viennent des joueurs : le club aux meilleures unités a le meilleur PP et le meilleur PK de sa saison', ok === n, `${ok} saisons sur ${n}`);
}
const tri = clubs.slice().sort((a, b) => b.c.ov - a.c.ov);
informer('les cinq premiers de l\'histoire', tri.slice(0, 5).map(dire).join(' | '));
informer('les trois derniers', tri.slice(-3).map(dire).join(' | '));
for (const [s, t] of [['1995-96', 'DET'], ['2023-24', 'SJS'], ['1981-82', 'NYI']]) { const c = clubs.find(x => x.s === s && x.t === t); if (c) informer(`${s} ${t}`, dire(c)); }
// L'OV DE GLACE DIT CE QUE LA GLACE JOUE, le gardien vers 30 % (JP, 29 déc. 2026, sur carte ; `POIDS_OV`, `GARDIEN.pese`). Les 33 paires de
// scripts/mesure_ov_glace.mjs, jouées 24 fois chacune (gardées dans scripts/lib/paires_ov_glace.json : 792 matchs, quarante minutes, trop
// pour le CI ; à remesurer quand le moteur bouge) : l'écart d'OV sur 100 prédit la part des victoires à 0,80 ou plus, et Detroit 1993-94 est
// favori de 0 à 10 points contre Montréal (JP, 30 déc. 2026, sur carte : « Oui, adapter les deux tests » ; jusque-là, 0,03 de mieux que l'OV
// à 25 % pour le gardien, et un duel à 3 points près, quand Roy volait les matchs).
{
  const M = JSON.parse(fs.readFileSync(new URL('./lib/paires_ov_glace.json', import.meta.url), 'utf8'));
  const de = (s, t) => clubs.find(x => x.s === s && x.t === t);
  const L = M.paires.map(q => ({ ...q, A: de(q.s, q.a), B: de(q.s, q.b) })).filter(q => q.A && q.B);
  const correl = (x, y) => { const n = x.length, mx = x.reduce((t, v) => t + v, 0) / n, my = y.reduce((t, v) => t + v, 0) / n; let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; } return sxy / Math.sqrt(sx * sy); };
  const p = L.map(q => q.p), rIci = correl(L.map(q => q.A.c.ov - q.B.c.ov), p);
  exiger('les 33 paires de la mesure sont toutes des clubs jouables', L.length === 33, `${L.length} sur ${M.paires.length}`);
  borne(`l'écart d'OV sur 100 prédit la victoire à Sur glace (${M.paires.length} paires, ${M.matchs} matchs chacune)`, rIci, 0.8, 1);
  const D = L.find(q => q.s === '1993-94' && q.a === 'DET' && q.b === 'MTL');
  borne(`Detroit 1993-94 est favori contre Montréal et Patrick Roy, sans l'écraser (Detroit gagne ${Math.round(100 * D.p)} % à Sur glace ; l'écart d'OV, ${D.A.c.ov} contre ${D.B.c.ov})`, D.A.c.ov - D.B.c.ov, 0, 10);
}
// LE TRAIT VITESSE SE LIT (20 déc. 2026) : js/traits.js rend { cle, niveau } ; cherché sous `key`, il n'avait jamais joué à Sur glace.
{
  const vites = clubs.filter(c => c.s === '2023-24').flatMap(c => [...c.lu.trios.flat(), ...c.lu.paires.flat()]).filter(j => (j.traits || []).some(t => t.cle === 'VITESSE')).length;
  exiger('le trait Vitesse se lit chez les patineurs alignés (2023-24)', vites >= 5, `${vites} patineurs`);
}
verdict('Les cotes sur 100');
