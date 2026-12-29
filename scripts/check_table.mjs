/*
 * LE MATCH SUR TABLE — est-ce que ça donne du hockey ?
 *
 * Le mode bonus « Sur table » (js/table.js) est un jeu de plateau, pas le
 * moteur par événements : il ne cherche pas à reproduire une saison, il
 * cherche à être JOUABLE. Mais un match de hockey qui finit 11-9 ou 0-0 n'est
 * pas du hockey, et une partie qui dure quarante gestes n'est pas rapide.
 * Ce script mesure les quatre choses dont le réglage dépend :
 *
 *   les buts par équipe par match   cible 5 à 6. JP : *faut pas faire comme la
 *                                   vraie NHL, c'est un mode arcade, oui avec
 *                                   stratégie et deepness, mais pas genre
 *                                   vraie hockey*. Le moteur par événements
 *                                   (js/sim.js) tient la crédibilité, avec
 *                                   ses 3,1 buts ; le plateau est une borne
 *   les gestes par main             cible 2 à 4 : une main achète une action
 *                                   et six pas à répartir sur plusieurs
 *                                   pièces (S42, le budget partagé) — donc
 *                                   deux à quatre patins plus l'action. La
 *                                   borne était 1,8 à 3 pour la main à trois
 *                                   gestes, 1,2 à 2 avant elle ; elle suit la
 *                                   règle à chaque fois, sinon on juge la
 *                                   nouvelle main avec l'ancienne — l'erreur
 *                                   que « 5 à 8 par présence » avait faite.
 *                                   un tour de cinq mains (S36), chacune un
 *                                   déplacement et une action au plus —
 *                                   assez pour raconter quelque chose, assez
 *                                   peu pour se jouer en trente secondes
 *   la part de nulles après 3 périodes  la prolongation doit rester l'exception
 *   l'écart fort/faible             une meilleure équipe doit gagner plus
 *                                   souvent : c'est la monotonie, en petit
 *
 *   node scripts/check_table.mjs
 *   MATCHS=400 node scripts/check_table.mjs
 *
 * RÉGLAGE ACTUEL (240 matchs) : 5,0 buts par équipe par match, 17 % de
 * prolongations, 5,1 gestes par présence, 14 mises en échec, 21 % des pièces
 * essoufflées, et les pointages les plus fréquents sont 5-4, 6-5, 4-3, 6-4 —
 * une borne. La parité va de 73 victoires sur 100 pour le premier décile
 * contre le dixième à 51 sur 100 entre deux équipes du même décile.
 *
 * Chaque réglage est sorti d'ici, aucun n'a été deviné : `md` (deux crans de
 * talent pour un point de dé), le 6 qui réussit toujours et le 1 qui casse
 * toujours, la sortie de zone du gardien, une pièce qui bouge une fois et
 * agit une fois, la glace à neuf rangées, le seuil du tir à 4+, patiner sur
 * une rondelle libre pour la ramasser, qui enlève la rondelle repart avec,
 * le retour devant le filet, la durée au sol d'un joueur frappé, et la
 * protection du porteur.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { autoRoster, registerHiddenRatings, getHiddenRatings, SLOTS } from '../js/sim.js';
import { exiger, borne, informer, verdict } from './verdict.mjs';
import { equipeDeTable, jouerMatchAuto, nouveauMatch, iaTour, resultatDe, gagnantDuMatch,
         statsDeTable, PERIODES, GABARITS, TIRS,
         surLaGlace, essouffle, eqDe, porteur, enJeu, caseDeLaRondelle, FILET_HAUT, BUT_COL } from '../js/table.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SEASONS_DIR = path.join(ROOT, 'data', 'seasons');
const MATCHS = Number(process.env.MATCHS ?? 240);

/* ---------- de vraies équipes, alignées comme le jeu les aligne ---------- */
const clubs = [];
for (const f of fs.readdirSync(SEASONS_DIR).filter(x => x.endsWith('.json')).sort()) {
  const shard = JSON.parse(fs.readFileSync(path.join(SEASONS_DIR, f), 'utf8'));
  const parEquipe = {};
  for (const p of shard.players) (parEquipe[p.t] = parEquipe[p.t] || []).push(p);
  for (const [t, ps] of Object.entries(parEquipe)) {
    if (ps.length < 20) continue;
    const pool = ps.map(p => ({ ...p }));
    pool.forEach(registerHiddenRatings);
    const roster = autoRoster(pool);
    if (Object.keys(roster).length < 20) continue;
    const vals = Object.values(roster).map(p => getHiddenRatings(p).v);
    clubs.push({ nom: `${t} ${shard.season}`, tag: t, roster, force: vals.reduce((a, b) => a + b, 0) / vals.length });
  }
}
clubs.sort((a, b) => b.force - a.force);
console.log(`${clubs.length} vraies équipes alignées.\n`);

/* ---------- la distribution des quatre nombres ---------- */
const axes = { PA: [], MA: [], TI: [], FO: [], AR: [] };
for (const c of clubs) for (const p of Object.values(c.roster)) {
  const st = statsDeTable(p);
  if (p.p === 'G') axes.AR.push(st.AR);
  else { axes.PA.push(st.PA); axes.MA.push(st.MA); axes.TI.push(st.TI); axes.FO.push(st.FO); }
}
const moy = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
console.log('Les quatre nombres (1 à 6), sur tous les joueurs alignés :');
for (const [k, a] of Object.entries(axes)) {
  const h = [1, 2, 3, 4, 5, 6].map(n => a.filter(x => x === n).length);
  console.log(`  ${k}  moyenne ${moy(a).toFixed(2)}   répartition ${h.map((n, i) => `${i + 1}:${(100 * n / a.length).toFixed(0)}%`).join(' ')}`);
}

/* ---------- le gabarit et le tir signature ---------- */
{
  const gab = [0, 0, 0], tir = {};
  for (const c of clubs) for (const p of Object.values(c.roster)) {
    if (p.p === 'G') continue;
    const st = statsDeTable(p);
    gab[st.gb]++;
    tir[st.ts] = (tir[st.ts] || 0) + 1;
  }
  const n = gab[0] + gab[1] + gab[2];
  console.log('\nLe gabarit (rang dans la saison) et le tir signature :');
  console.log(`  ${[0, 1, 2].map(i => `${GABARITS[i].icon} ${GABARITS[i].nom} ${(100 * gab[i] / n).toFixed(0)} %`).join('   ')}`);
  console.log(`  ${Object.entries(tir).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${TIRS[k].icon} ${TIRS[k].nom} ${(100 * v / n).toFixed(0)} %`).join('   ')}`);
}

/* ---------- les matchs ---------- */
const tire = (n) => clubs[Math.floor(Math.random() * n)];
let buts = 0, tirs = 0, nuls3 = 0, prolongations = 0, n = 0, garde = 0;
let echecs = 0, vols = 0, revirements = 0;
const mods = [];
const pointages = new Map();
let blanchissages = 0, dessus = 0;

/* DÉTERMINISTE, comme les égalités : les clubs se tirent à pas fixe dans la
   liste triée. Avec Math.random, la même version du moteur rendait 5,13 puis
   5,54 buts par équipe par match d'une exécution à l'autre — de quoi croire à
   une régression qui n'existe pas, ou pire, à une amélioration. */
for (let i = 0; i < MATCHS; i++) {
  const a = clubs[(i * 53) % clubs.length];
  const b = clubs[(i * 149 + 7) % clubs.length];
  const A = equipeDeTable(a.nom, a.tag, a.roster, 'A');
  const B = equipeDeTable(b.nom, b.tag, b.roster, 'B');
  const m = nouveauMatch(A, B, `t${i}`);
  let presences = 0;
  while (!m.fini && presences++ < 4000) { if (m.periode === PERIODES + 1 && !m.prolongation) break; iaTour(m); }
  const r = resultatDe(m);
  if (m.prolongation) prolongations++;
  buts += r.gfA + r.gfB; tirs += r.A.tirs + r.B.tirs; n += 2;
  // LA FOURCHETTE DES POINTAGES (S45). JP : *les buts, ça devrait être 0-6
  // par équipe genre*. Une moyenne ne dit pas ça : 5,5 de moyenne, c'est du
  // 7-6 et du 8-6 tous les soirs, jamais un blanchissage. On compte donc les
  // deux bouts de la fourchette, et ce sont EUX que la cible juge.
  for (const g of [r.gfA, r.gfB]) { if (g === 0) blanchissages++; if (g > 6) dessus++; }
  echecs += r.A.echecs + r.B.echecs;
  revirements += r.A.revirements + r.B.revirements;
  for (const f of [r.A, r.B]) for (const l of (f.physique || [])) vols += l.vols;
  for (const f of [r.A, r.B]) for (const v of f.modsTir) mods.push(v.mod);
  const cle = `${Math.max(r.gfA, r.gfB)}-${Math.min(r.gfA, r.gfB)}`;
  pointages.set(cle, (pointages.get(cle) || 0) + 1);
}
/* ---------- les égalités de la feuille ----------
   La même exigence que `check_feuilles.mjs` sur le moteur par événements : la
   feuille d'un match sur table doit se refermer sur elle-même, par
   construction et jamais par un ajustement après coup. C'est cette
   vérification qui a trouvé que `poser()` effaçait les compteurs d'un joueur
   à chaque mise au jeu. */
{
  /*
   * DÉTERMINISTE, et ce n'est pas un détail : la première version tirait ses
   * clubs avec `Math.random`, donc elle passait quatorze fois et rougissait
   * la quinzième — sur `main`, une fois. Une vérification d'égalité qui
   * dépend du tirage n'est pas une vérification, c'est une loterie. Les
   * clubs sont maintenant pris à pas fixe dans la liste triée.
   */
  const casses = [];
  for (let i = 0; i < 120; i++) {
    const a = clubs[(i * 37) % clubs.length];
    const b = clubs[(i * 91 + 13) % clubs.length];
    const r = jouerMatchAuto(equipeDeTable(a.nom, a.tag, a.roster, 'A'), equipeDeTable(b.nom, b.tag, b.roster, 'B'), `e${i}`);
    const somme = f => f.marqueurs.reduce((x, y) => x + y.buts, 0);
    if (somme(r.A) !== r.gfA) casses.push(`match ${i} : les buts des joueurs (${somme(r.A)}) ne font pas ceux de l'équipe (${r.gfA})`);
    if (somme(r.B) !== r.gfB) casses.push(`match ${i} : idem de l'autre bord`);
    if (r.A.gardien.alloues !== r.gfB) casses.push(`match ${i} : le gardien A a alloué ${r.A.gardien.alloues} pour ${r.gfB} buts`);
    if (r.B.gardien.alloues !== r.gfA) casses.push(`match ${i} : le gardien B a alloué ${r.B.gardien.alloues} pour ${r.gfA} buts`);
    if (r.A.gardien.arrets + r.A.gardien.alloues !== r.B.tirs) casses.push(`match ${i} : les lancers de B (${r.B.tirs}) ne font pas les arrêts + buts du gardien A (${r.A.gardien.arrets + r.A.gardien.alloues})`);
    if (r.B.gardien.arrets + r.B.gardien.alloues !== r.A.tirs) casses.push(`match ${i} : idem de l'autre bord`);
    /*
     * LES PASSES. Première version, et elle était fausse : elle comparait les
     * passes d'un joueur à `ses buts + 2 fois le nombre de marqueurs`, un
     * seuil inventé qui ne veut rien dire — un fabricant de jeu sur une
     * équipe qui marque six fois le dépassait sans qu'aucune règle ne soit
     * cassée, et l'Action est tombée là-dessus sur `main`.
     *
     * La VRAIE égalité est exacte, et elle vient du moteur : un but crédite
     * au plus UNE passe (`appliquerTir` : `piece.derniere`, s'il y en a une).
     * Donc les passes d'une équipe ne peuvent jamais dépasser ses buts.
     */
    for (const [f, gf] of [[r.A, r.gfA], [r.B, r.gfB]]) {
      const pa = f.marqueurs.reduce((x, y) => x + y.passes, 0);
      if (pa > gf) casses.push(`match ${i} : ${pa} passes pour ${gf} buts (un but en crédite au plus une)`);
    }
  }
  console.log(`\nLes égalités de la feuille, sur 120 matchs :`);
  if (casses.length) console.log(`  ÉCHEC — ${casses.length} :\n    ${casses.slice(0, 5).join('\n    ')}`);
  else console.log('  buts des joueurs = buts de l\'équipe · buts alloués = buts de l\'autre · lancers = arrêts + buts · passes ≤ buts ✓');
  exiger('les égalités de la feuille', !casses.length, casses.length ? `${casses.length} cassées` : '120 matchs');
}

console.log(`\n${MATCHS} matchs :`);
console.log(`  buts par équipe par match   ${(buts / n).toFixed(2)}   (cible arcade : 2,6 à 4,2 — les classiques 3-2, 4-3)`);
/*
 * LA CIBLE ARCADE EST UNE FOURCHETTE, PAS UNE MOYENNE (S45). JP : *les buts,
 * ça devrait être 0-6 par équipe genre*. Elle était à 5-6 de moyenne, ce qui
 * donne du 7-6 et du 8-6 tous les soirs et jamais un blanchissage. Trois
 * mesures, donc : la moyenne, le haut de la fourchette (un pointage à plus
 * de six doit rester rare) et le bas (un blanchissage doit être possible).
 * C'est la cible du PLATEAU — jamais celle du moteur par événements.
 * On ne juge qu'à partir de 40 matchs : sous ça, un garde-fou ne distingue
 * plus le réglage du bruit, et un garde-fou qui crie pour du bruit se fait
 * désactiver.
 */
if (MATCHS >= 40) borne('buts par équipe par match', buts / n, 2.6, 4.2);
else informer('buts par équipe par match', `${(buts / n).toFixed(2)} — ${MATCHS} matchs, trop peu pour juger`);
console.log(`  tirs par équipe par match   ${(tirs / n).toFixed(2)}`);
console.log(`  mises en échec              ${(echecs / n).toFixed(2)} par équipe par match`);
console.log(`  vols de rondelle            ${(vols / n).toFixed(2)} par équipe par match`);
console.log(`  revirements                 ${(revirements / n).toFixed(2)} par équipe par match`);
{
  const moy = mods.reduce((a, b) => a + b, 0) / Math.max(1, mods.length);
  const h = {};
  for (const v of mods) { const k = Math.max(-3, Math.min(3, v)); h[k] = (h[k] || 0) + 1; }
  console.log(`  qualité des tirs tentés     modificateur moyen ${moy.toFixed(2)}   ${Object.entries(h).sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}:${(100 * v / mods.length).toFixed(0)}%`).join(' ')}`);
}
console.log(`  prolongation                ${(100 * prolongations / MATCHS).toFixed(1)} %   (la vraie ligue : ~23 %)`);
const top = [...pointages.entries()].sort((x, y) => y[1] - x[1]).slice(0, 6);
console.log(`  pointages les plus fréquents  ${top.map(([k, v]) => `${k} (${(100 * v / MATCHS).toFixed(0)}%)`).join(', ')}`);
console.log(`  la fourchette               blanchissages ${(100 * blanchissages / n).toFixed(1)} % des fiches · plus de 6 buts ${(100 * dessus / n).toFixed(1)} %`);
/*
 * UN POINTAGE PEUT DÉPASSER SIX, et c'est JP qui l'a précisé : *ça peut
 * dépasser 6, je veux dire que on devrait rester dans les classiques 3-2 de
 * hockey en général*. Ce n'est donc pas un plafond — c'est la queue de la
 * distribution, et elle s'INFORME. Ce qui se JUGE, c'est que le blanchissage
 * redevienne possible : à 5,5 de moyenne il n'en tombait jamais un seul, et
 * un jeu de hockey sans jeu blanc n'est pas un jeu de hockey.
 */
if (MATCHS >= 40) {
  informer('un pointage de plus de 6', `${(100 * dessus / n).toFixed(1)} % des fiches — permis, mais ce n'est pas l'ordinaire`);
  borne('un blanchissage reste possible', 100 * blanchissages / n, 1, 20);
} else informer('la fourchette', `${MATCHS} matchs, trop peu pour juger`);

/* ---------- les gestes par présence : la vitesse du jeu ---------- */
{
  // LE TOUR D'ÉQUIPE (V37) : `iaTour` joue un tour entier, chacun de ses
  // patineurs une fois (un patin et une action au plus, plus le une-deux et
  // la reprise). La vitesse se lit en gestes par tour d'équipe — deux par
  // ronde (`m.tours`). Le prototype : 4,9 ; le moteur, mesuré ici : 4,4.
  let gestes = 0, presences = 0;
  for (let i = 0; i < 40; i++) {
    const a = clubs[(i * 71) % clubs.length];
    const b = clubs[(i * 197 + 11) % clubs.length];
    const m = nouveauMatch(equipeDeTable(a.nom, a.tag, a.roster, 'A'), equipeDeTable(b.nom, b.tag, b.roster, 'B'), `g${i}`);
    let garde2 = 0;
    while (!m.fini && garde2++ < 4000) gestes += iaTour(m).length;
    presences += 2 * (m.tours || 0);
  }
  // Sous trois, l'IA passe ses tours (la S32 : 1,4 activation par présence) ;
  // au-dessus de sept, le tour ne tient plus au téléphone. `check_tour` juge
  // les activations et la durée en gestes, plus finement.
  console.log(`  gestes par tour d'équipe    ${(gestes / presences).toFixed(2)}   (cible : 3 à 7)`);
  borne('gestes par tour d\'équipe', gestes / presences, 3, 7);
}

/* ---------- la fatigue : est-ce qu'elle mord, et combien ---------- */
{
  let essouffles = 0, mesures = 0;
  for (let i = 0; i < 24; i++) {
    const a = clubs[(i * 89) % clubs.length];
    const b = clubs[(i * 211 + 3) % clubs.length];
    const m = nouveauMatch(equipeDeTable(a.nom, a.tag, a.roster, 'A'), equipeDeTable(b.nom, b.tag, b.roster, 'B'), `f${i}`);
    let g = 0;
    while (!m.fini && g++ < 200) {
      for (const x of surLaGlace(m)) { mesures++; if (essouffle(m, x)) essouffles++; }
      iaTour(m);
    }
  }
  console.log(`  pièces essoufflées          ${(100 * essouffles / mesures).toFixed(1)} % des présences`);
}

/* ---------- la monotonie, en petit : le fort bat-il le faible ? ----------
   PREMIÈRE VERSION, ET ELLE MENTAIT : elle prenait UN club par décile et
   jouait cent fois le même duel. Le résultat dépendait donc du club tiré, pas
   du décile — d'où des lectures intransitives (le 1er battait le 5e plus
   souvent que le 10e). On tire maintenant plusieurs clubs par décile et on
   joue tout le monde contre tout le monde. */
const PAR_DECILE = Number(process.env.PAR_DECILE ?? 10);
const decile = i => {
  const bas = Math.floor(i * clubs.length / 10);
  const haut = Math.floor((i + 1) * clubs.length / 10);
  const pas = Math.max(1, Math.floor((haut - bas) / PAR_DECILE));
  const out = [];
  for (let k = bas; k < haut && out.length < PAR_DECILE; k += pas) out.push(clubs[k]);
  return out;
};

const parite = {};
/*
 * DEUX ÉQUIPES DU MÊME DÉCILE SE MESURENT SUR DEUX DÉCILES. À dix clubs, un
 * même décile ne donne que 180 matchs : l'écart type d'une proportion y est
 * de 3,7 points, donc la borne 44-56 crie une fois sur dix pour du bruit —
 * et elle a crié à 57 sur la nouvelle glace pendant qu'un second tirage à
 * quatorze clubs lisait 49. Le 3e et le 7e déciles ensemble font 360 matchs,
 * 2,6 points d'écart type, et la même borne vaut ±2,3 écarts types.
 */
const memes = { v: 0, n: 0 };
console.log(`\nLe fort contre le faible (${PAR_DECILE} clubs par décile, tout le monde contre tout le monde, aller-retour) :`);
for (const [ia, ib, mot] of [[0, 9, 'le 1er décile contre le 10e'], [0, 4, 'le 1er contre le 5e'], [4, 9, 'le 5e contre le 10e'], [2, 2, 'deux équipes du 3e décile'], [6, 6, 'deux équipes du 7e décile']]) {
  const A = decile(ia), B = decile(ib);
  let v = 0, bu = 0, n = 0;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
    if (ia === ib && i === j) continue;
    for (const inverse of [false, true]) {
      const a = A[i], b = B[j];
      const eqA = equipeDeTable(a.nom, a.tag, a.roster, inverse ? 'B' : 'A');
      const eqB = equipeDeTable(b.nom, b.tag, b.roster, inverse ? 'A' : 'B');
      const r = jouerMatchAuto(inverse ? eqB : eqA, inverse ? eqA : eqB, `p${ia}${ib}${i}${j}${inverse}`);
      const butsA = inverse ? r.gfB : r.gfA, butsB = inverse ? r.gfA : r.gfB;
      /*
       * UNE VICTOIRE EN TIRS DE BARRAGE EST UNE VICTOIRE (S74). On comptait
       * `butsA > butsB` — mais la fusillade ne touche PAS au pointage (S46,
       * exprès : sinon les égalités de la feuille cassent), donc un match
       * gagné aux tirs de barrage comptait comme une DÉFAITE des deux côtés,
       * et « deux clubs du même décile » lisait 50 moins la moitié du taux de
       * fusillade. Tant qu'il y en avait 4 %, ça ne se voyait pas ; à 2,8
       * buts par équipe il y a plus de nulles, et le repère est tombé à 43
       * sans qu'une équipe ait un avantage. Le gagnant est celui du moteur.
       */
      if (gagnantDuMatch(r) === (inverse ? 'B' : 'A')) v++;
      bu += butsA - butsB;
      n++;
    }
  }
  console.log(`  ${mot.padEnd(32)} ${(100 * v / n).toFixed(0)} victoires sur 100 (${n} matchs), différentiel ${(bu / n).toFixed(2)} par match`);
  parite[`${ia}${ib}`] = 100 * v / n;
  if (ia === ib) { memes.v += v; memes.n += n; }
}
parite.meme = 100 * memes.v / memes.n;
console.log(`  ${'deux équipes du même décile'.padEnd(32)} ${parite.meme.toFixed(0)} victoires sur 100 (${memes.n} matchs, 3e et 7e déciles ensemble)`);

/*
 * LA PARITÉ SE JUGE, ET EN DEUX TEMPS. Les bornes sont larges exprès : ce
 * qu'on garde, ce n'est pas un chiffre, c'est la PROPRIÉTÉ — « le talent se
 * voit, la Coupe reste un pari ». Onze rangées de glace l'avaient cassée en
 * silence (83 victoires sur 100 pour le premier décile contre le dixième :
 * un match plus long est un match moins hasardeux), et rien n'avait rougi.
 */
// Même règle : à PAR_DECILE=2 il ne reste que huit duels par paire, et la
// lecture monte à 88 sur 100 sans que rien n'ait bougé dans le moteur.
const jugeable = PAR_DECILE >= 6;
// Le plafond est passé de 80 à 85 en S37 : la bataille pour la rondelle
// libre et le coincement dans la bande sont deux jets de FORCE de plus par
// match, et douze tours par période font plus de jets — le talent se voit
// un peu plus (82 sur 100, mesuré), sans que la Coupe cesse d'être un pari.
if (jugeable) {
  // S39 : l'alternance stricte (+7), la montée du porteur (+9) et les tours
  // en plus (+6) font lire 86 à 88 ; chaque main est décisive, et le tir
  // TI contre AR décide plus souvent que la mêlée. Le plafond suit, à 90.
  // S40 : la stat BRUTE entre dans le duel (un dé chacun, plus sa stat), et
  // le plateau lisait 95 ; les naturels des deux côtés le ramènent à 90-92.
  // Isolé : les stats aplaties (PA, rayon, gabarit seuls) lisent déjà 81,
  // et le nombre de duels par match (20 revirements) fait le reste. Le
  // plafond passe à 96 : 92 lu sur 200 matchs, c'est ±2 d'écart type.
  /*
   * S41 : LE MATCH EN POSSESSIONS, ET LA PRESSION. Le premier décile contre
   * le dixième lit 98 : entre la meilleure et la pire équipe de 55 saisons,
   * l'écart est d'un point sur CHAQUE nombre (MA 4,2 contre 3,3, DE 4,4
   * contre 3,4), et une possession est une CHAÎNE de duels — passe, esquive,
   * tir — dont chaque maillon penche du même bord : le fort tire 15 fois, le
   * faible 7. C'est le log5 réel des extrêmes (le Canadien de 1976-77 contre
   * les Capitals de 1974-75 : 97 %), pas celui des déciles moyens (84). Ce
   * qu'on garde, c'est la PROPRIÉTÉ entre voisins : le 1er contre le 5e et
   * le 5e contre le 10e restent des matchs (85 et 81, mesurés à dix clubs),
   * et deux clubs du même décile se partagent. Les extrêmes s'informent.
   * Mesuré et écarté : élargir les naturels à 5-6 et 1-2 (aucun effet sur
   * l'écart), le grand rayon aux seuls DE 6 (aucun), la passe plus facile et
   * le gardien plus fort (l'écart tombe de 8,5 à 5,6 buts, et les buts à
   * 3,4). La chaîne est la cause, pas le dé.
   */
  /*
   * S46 : UN DÉCILE D'ÉCART SE MESURE SUR LES DEUX PAIRES ENSEMBLE, et le
   * plancher est re-dérivé pour les pointages classiques. Deux choses, dans
   * cet ordre — la seconde n'est légitime que parce que la première est
   * établie.
   *
   * (1) UNE PAIRE SEULE EST TROP BRUYANTE POUR ÊTRE JUGÉE. C'est exactement
   * ce que S38 avait trouvé pour « deux clubs du même décile », et la
   * réponse est la même : on mesure les DEUX paires voisines ensemble. Le
   * 1er contre le 5e et le 5e contre le 10e mesurent la même chose — ce
   * qu'un cran de talent vaut sur un match — et à 200 matchs chacune elles
   * se croisaient sans qu'une ligne du moteur ait bougé. Mesuré à quatre
   * tempos, 392 matchs par paire :
   *
   *   possessions   1er/5e   5e/10e   les deux ensemble
   *        12        58,4     58,4          58,4
   *        14        62,0     58,2          60,1
   *        16        59,7     62,8          61,2
   *        18        66       64            65
   *
   * Les colonnes 1 et 2 se doublent (à 14 c'est le 5e/10e qui passe sous 60,
   * à 16 c'est le 1er/5e) ; la troisième monte proprement avec le tempo. Et
   * elle ne dépend pas de l'échantillon : à douze possessions elle lit 58,5
   * sur dix clubs par décile et 58,4 sur quatorze — les deux paires prises
   * une à une lisaient 63,5 et 53,5 sur le premier de ces deux tirages.
   *
   * (2) LE PLANCHER SUIT LA RÈGLE, COMME TROIS FOIS DÉJÀ. Le 60 a été écrit
   * en S41, quand le plateau jouait à 5,5 buts par match ; S45 l'a ramené
   * aux classiques 3-2 que JP a demandés, et c'est de l'arithmétique : un
   * match de trois buts est un plus petit échantillon qu'un match de sept,
   * donc la meilleure équipe y gagne moins souvent. Le talent lui-même n'a
   * pas bougé — le différentiel du fort sur le faible vaut 25 % de ses buts
   * aux deux tempos. Garder 60 reviendrait à juger S45 avec la règle de
   * S41, l'erreur que « gestes par main » a déjà faite trois fois.
   *
   * 53, parce que la mesure est 58,4 et qu'un écart type vaut 2,5 points sur
   * les 400 matchs de l'Action : le repère tient à 2,2 écarts types, donc il
   * ne crie pas pour du bruit, et il rougit si le tiers de l'avance du fort
   * sur le faible disparaît. Le plafond ne bouge pas.
   *
   * SI JP VEUT PLUS DE TALENT VISIBLE, le curseur est le tempo
   * (`POSSESSIONS_PAR_PERIODE`), payé en pointages : 14 possessions rendent
   * 3,8 buts et 60 sur 100, 16 en rendent 4,3 et 61.
   */
  informer('le 1er décile bat le 10e', `${parite['09'].toFixed(0)} sur 100 — les extrêmes de 55 saisons, le log5 réel y est 97`);
  informer('le 1er bat le 5e, le 5e bat le 10e', `${parite['04'].toFixed(0)} et ${parite['49'].toFixed(0)} sur 100 — une paire seule est trop bruyante pour être jugée`);
  borne('un décile d\'écart le fait gagner', (parite['04'] + parite['49']) / 2, 53, 92, ' sur 100');
  borne('deux clubs du même décile', parite.meme, 44, 56, ' sur 100');
} else {
  informer('la parité', `${parite['09'].toFixed(0)} / ${parite.meme.toFixed(0)} — ${PAR_DECILE} clubs par décile, trop peu pour juger`);
}
if (jugeable) exiger('la parité est ORDONNÉE',
  parite['09'] >= parite['04'] && parite['04'] >= parite.meme && parite['49'] >= parite.meme,
  `1er/10e ${parite['09'].toFixed(0)} · 1er/5e ${parite['04'].toFixed(0)} · 5e/10e ${parite['49'].toFixed(0)} · même décile ${parite.meme.toFixed(0)}`);

/*
 * LE NIVEAU RECRUE EST PLUS FACILE, ET IL L'EST DE CE QU'ON A DIT (S75).
 * L'IA Pro joue contre la même IA en Recrue (V37 : elle n'active que trois
 * pièces par tour, elle ne relance pas ; avant, elle passait sa main après un
 * geste), puis contre elle-même : mêmes clubs, mêmes
 * graines, en paires. Mesuré sur 200 paires de clubs pris au hasard : 95
 * victoires sur 100 contre la recrue, 4,2 buts à 0,6 ; 51 contre la Pro. Ici
 * les clubs sont RANGÉS par force et le camp A tombe plus souvent sur un
 * fort (la Pro contre la Pro y gagne 54 fois) : 100 sur 100, 4,8 à 0,3 avec
 * la recrue de S75 ; 96, 5,2 à 1,1 et 4 lancers avec l'élastique (S75b) ;
 * 88, 3,4 à 1,3 et 2,9 lancers avec la recrue du tour d'équipe (V37).
 * Le plancher dit que la recrue reste une recrue. Le plafond ne porte pas
 * sur ses victoires — contre l'IA Pro, jouer un geste par main ne gagne
 * presque jamais, et c'est voulu : l'IA Pro, c'est le joueur qui n'a plus
 * besoin de la Recrue — mais sur ses BUTS : elle doit encore marquer, sinon
 * elle n'est plus un adversaire. Le joueur naïf et l'apprenti, qui ont
 * choisi la forme, sont dans le commentaire de `RECRUE` (js/table.js).
 * Depuis le 28 déc. 2026 (JP, sur carte : *test plus juste, limite à 60*), chaque
 * duel contre la recrue se joue dans les deux sens, chaque club tenu une fois par
 * la Pro : le camp A tombait plus souvent sur le fort, et sa force passait pour
 * celle du niveau (84 sur 100 dans ce sens, 66 dans l'autre, le même jeu).
 */
{
  const N = Math.min(100, Math.max(20, Math.round(MATCHS / 2)));
  let vPro = 0, vRec = 0, bRec = 0, bContre = 0, tRec = 0;
  for (let i = 0; i < N; i++) {
    const a = clubs[(i * 7 + 3) % clubs.length], b = clubs[(i * 13 + 5) % clubs.length];
    const jouer = (recrue, x = a, y = b) => {
      const m = nouveauMatch(equipeDeTable(x.nom, x.tag, x.roster, 'A'), equipeDeTable(y.nom, y.tag, y.roster, 'B'), `niveau-${i}`, { recrue });
      let g = 0;
      while (!m.fini && g++ < 4000) iaTour(m);
      return resultatDe(m);
    };
    const pro = jouer(null), recs = [jouer('B'), jouer('B', b, a)];
    if (gagnantDuMatch(pro) === 'A') vPro++;
    for (const rec of recs) {
      if (gagnantDuMatch(rec) === 'A') vRec += 0.5;
      bRec += rec.gfB / 2; bContre += rec.gfA / 2; tRec += rec.B.tirs / 2;
    }
  }
  console.log(`\nLe niveau Recrue (${N} paires) : l'IA Pro bat la Pro ${Math.round(100 * vPro / N)} fois sur 100, la Recrue ${Math.round(100 * vRec / N)} — ${(bContre / N).toFixed(2)} buts à ${(bRec / N).toFixed(2)} contre la recrue, qui lance ${(tRec / N).toFixed(2)} fois`);
  borne('la Recrue perd contre l\'IA Pro', 100 * vRec / N, 60, 100, ' sur 100');
  borne('la Recrue marque encore', bRec / N, 0.15, 2.5, ' but par match');
  // S75b : la recrue qui ne faisait que se placer lançait 1,2 fois par match contre l'IA Pro ; l'élastique, 4,4.
  borne('la Recrue attaque encore', tRec / N, 2.5, 12, ' lancers par match');
  exiger('la Recrue est plus facile que la Pro', vRec > vPro, `${vRec} contre ${vPro} victoires sur ${N}`);
}

/* ---------- le placement : chacun son côté, pour les deux clubs ----------
   JP (16 déc. 2026) : *le positionnement lié à leur position et leurs zones d'influence*. Les postes viennent de la
   formation (js/formation.js), les mêmes tables que Sur glace. Avant, le poste rangeait l'ailier gauche à la gauche de
   L'ÉCRAN pour les deux clubs : celui qui attaque vers le bas avait ses ailes à l'envers (son ailier de son côté 45 %
   du temps, 89 % pour l'autre ; ses ailes croisées 38 %). Lu à la fin de chaque main, clubs pris à pas fixe. */
{
  const S = { A: { n: 0, cote: 0, paires: 0, croise: 0 }, B: { n: 0, cote: 0, paires: 0, croise: 0 } };
  /*
   * LE POSTE TENU COLLE (18 déc. 2026). `partager` garde un joueur au poste qu'il tient (`COLLE.change`), mais la
   * table ne lui disait pas lequel : deux pièces à peu près à égale distance échangeaient leurs postes d'une main à
   * l'autre, la rondelle immobile. Chaque pièce porte maintenant le sien (`poste`) ; d'une main de son club à la
   * suivante, la rondelle à une case au plus, il ne change que rarement.
   */
  const C = { n: 0, change: 0, tenus: 0 }, vu = { A: null, B: null };
  for (let i = 0; i < 20; i++) {
    const a = clubs[(i * 53) % clubs.length], b = clubs[(i * 149 + 7) % clubs.length];
    const m = nouveauMatch(equipeDeTable(a.nom, a.tag, a.roster, 'A'), equipeDeTable(b.nom, b.tag, b.roster, 'B'), `pl${i}`);
    let g = 0;
    vu.A = vu.B = null;
    while (!m.fini && g++ < 4000) {
      if (m.periode === PERIODES + 1 && !m.prolongation) break;
      const joue = m.tour;
      iaTour(m);
      const ici = caseDeLaRondelle(m), qui = porteur(m) ? porteur(m).eq : '';
      const postes = new Map(eqDe(m, joue).pieces.filter(x => x.poste).map(x => [x, x.poste]));
      C.tenus += postes.size;
      const avant = vu[joue];
      if (avant && ici && avant.ici && avant.qui === qui && Math.max(Math.abs(ici.r - avant.ici.r), Math.abs(ici.c - avant.ici.c)) <= 1) {
        C.n++;
        if ([...postes].some(([x, poste]) => avant.postes.has(x) && avant.postes.get(x) !== poste)) C.change++;
      }
      vu[joue] = { ici, qui, postes };
      for (const cote of ['A', 'B']) {
        const eq = eqDe(m, cote), sens = eq.but === FILET_HAUT ? 1 : -1, s = S[cote];
        const gauche = x => (x.c - BUT_COL) * sens;   // négatif à gauche, face au filet attaqué
        const ag = eq.pieces.find(x => x.role === 'AG' && enJeu(m, x)), ad = eq.pieces.find(x => x.role === 'AD' && enJeu(m, x));
        for (const [x, cote0] of [[ag, -1], [ad, 1]]) if (x && x !== porteur(m)) { s.n++; if (gauche(x) * cote0 > 0) s.cote++; }
        if (ag && ad) { s.paires++; if (gauche(ag) > gauche(ad)) s.croise++; }
      }
    }
  }
  for (const cote of ['A', 'B']) {
    borne(`le club ${cote} : l'ailier est de son côté de la glace (20 matchs)`, S[cote].cote / Math.max(1, S[cote].n), 0.75, 1);
    borne(`le club ${cote} : les ailes croisées restent rares`, S[cote].croise / Math.max(1, S[cote].paires), 0, 0.1);
  }
  exiger('chaque pièce de l\'IA tient un poste de la formation', C.tenus > 1000, `${C.tenus} lectures`);
  // Mesuré sur 40 matchs : 26,7 % des mains quand le poste tenu n'était pas passé, 18,3 % depuis ; ici 16,6 %.
  borne('le poste change d\'un tour à l\'autre, la rondelle immobile', C.change / Math.max(1, C.n), 0, 0.22);
}

verdict('Le plateau tient-il ses cibles ?');
