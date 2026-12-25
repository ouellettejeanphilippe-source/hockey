/*
 * SUR GLACE, LES ENCADRÉS DE LA TÉLÉ SE JUGENT (JP, 22 déc. 2026 ; docs/decisions.md) — js/glace-encadres.js, les fonctions
 * mêmes que l'écran appelle, rejouées sur de vrais matchs de l'IA contre l'IA, sans navigateur :
 *
 *   le moteur     un match avec ses encadrés est le même que sans : aucun dé, aucun état touché ;
 *   le rythme     (JP, 24 déc. 2026 : *plus visible les stats in gameplay et tous les arrêts de jeu*) en jeu, une ligne à la fois,
 *                 10 s de jeu entre deux, quatre par tranche de 2 min, jamais le même genre de suite ; à l'arrêt, un plateau
 *                 chaque fois, de plusieurs genres, jamais redit ni le même genre deux fois de suite s'il y a autre chose ;
 *   la vérité     le trio annoncé à l'arrêt est celui qui saute sur la glace ; chaque chiffre est celui du moteur ;
 *   l'entracte    (JP, 24 déc. 2026) l'analyse dit vrai, en deux ou trois phrases, accordée au nom du club ; le bilan puis l'analyse ;
 *   les joueurs   chaque image qu'un geste demande est dans les planches de la télé ; ils arrivent en patinant ;
 *   la place      la ligne, dans le tableau debout, à côté couché.
 *
 * Ce qui se voit (le plateau en plein écran, le texte lisible) est à `essai_glace_encadres.mjs`.
 *
 *   node scripts/check_encadres.mjs      (dix secondes ; dans tout.mjs)
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { analyser, sujet, pctArrets } from '../js/glace-analyse.js';
import { imageDuHeros, imagesDuHeros, ENTREE } from '../js/glace-heros.js';
import { lirePlanches } from '../js/glace-lisse.js';
import { readFileSync } from 'node:fs';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer, figer, surGlace, enEchappee, penalisesDe, trioALaRemise } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { RYTHME, nouvelleFile, compterLaZone, choisir, montrer, placeDe, plateauDeLArret, plateau, ligne, ecransDeLEntracte, vedetteDe, DUREES } from '../js/glace-encadres.js';

const DT = 1 / 60;
const club = (saison, tag) => { const e = shard(saison); return clubDeGlace(tag, e.byTeam[tag], e.players); };
const A = club('1984-85', 'EDM'), B = club('1976-77', 'MTL');
const match = g => nouveauMatch({ graine: `encadres-${g}`, A, B, periode: 120, humain: null, ia: decisionIA });

const vus = [], plateaux = [], fautes = { rythme: [], verite: [], ailleurs: [] };
/* Les chiffres d'un plateau, recomptés sur le moteur. */
function verifier(q, e, suivi) {
  const M = e.match, R = q.rangs && Object.fromEntries(q.rangs.map(([m, a, b]) => [m, [a, b]])), dit = (m, a, b) => { if (R[m] && R[m].join() !== [a, b].join()) fautes.verite.push(`${q.cle} : ${m} ${R[m]} au lieu de ${a},${b}`); };
  if (q.genre === 'clubs') {
    const h = eq => e.patineurs.filter(p => p.equipe === eq).reduce((n, p) => n + p.stats.echecs, 0);
    dit('Tirs', M.tirs.A, M.tirs.B); dit('Mises en jeu', M.mej.A, M.mej.B); dit('Mises en échec', h('A'), h('B'));
    if (R['Temps en zone'] && R['Temps en zone'][0] + R['Temps en zone'][1] !== 100) fautes.verite.push(`temps en zone ${R['Temps en zone']}`);
  }
  if (q.genre === 'gardiens') { const G = eq => e.gardiens.find(x => x.equipe === eq); dit('Arrêts', G('A').arrets, G('B').arrets); dit('Buts accordés', G('A').contre || 0, G('B').contre || 0); }
  if (q.genre === 'an') dit('Occasions', suivi.an.A.occ, suivi.an.B.occ);
  if (q.genre === 'vedette') { const s = e.patineurs.find(p => p.id === q.ids[0]).stats, pts = p => p.stats.buts + p.stats.aides; if (q.chiffres.map(c => c[1]).join() !== [s.buts, s.aides, s.tirs, s.echecs].join()) fautes.verite.push(`${q.cle} : ${q.chiffres.map(c => c[1])}`); if (!(s.buts + s.aides) && e.patineurs.some(p => pts(p) > 0 && p.stats.buts > 0)) fautes.verite.push(`${q.cle} sans point, un autre a compté`); }
}
let pareils = 0, suite = 0, trios = 0, arrets = 0, muets = 0;
// Quatre matchs, et jusqu'à huit tant qu'aucun trio ne s'est annoncé à l'arrêt : il en sort deux à quatre par quatre matchs,
// et les graines 0 à 3 n'en donnaient plus un seul depuis la 4.370.0 (24 déc. 2026).
const MATCHS = 4, MATCHS_AU_PLUS = 8;
let joues = 0;
for (let g = 0; g < MATCHS || (!trios && g < MATCHS_AU_PLUS); g++) {
  joues++;
  const e = match(g), nu = match(g), F = nouvelleFile(), M = e.match;
  const suivi = { tirs: [], an: { A: { occ: 0, buts: 0 }, B: { occ: 0, buts: 0 } } };
  const nomDe = id => (id.startsWith('G:') ? e.gardiens.find(x => x.equipe === id[2]).nom : e.patineurs.find(p => p.id === id).nom);
  let ici = null, mejAvant = null, promis = null, arretVu = null, k = 0;
  while (!M.fini && k++ < 60 * 60 * 20) {
    for (const v of avancer(e, {}, DT)) {
      if (v.type === 'punition') suivi.an[v.equipe === 'A' ? 'B' : 'A'].occ++;
      if (v.type === 'periode') suivi.tirs[v.periode - 1] = { ...M.tirs };
    }
    avancer(nu, {}, DT);
    const enJeu = !(e.arret || e.mej || M.fusillade || M.ronde || M.bagarre), p = e.rondelle.porteur && e.patineurs.find(s => s.id === e.rondelle.porteur);
    if (enJeu) compterLaZone(suivi, e, DT);
    const permis = !M.fini && !M.fusillade && !M.ronde && !M.bagarre && !(enJeu && p && enEchappee(e, p));
    const f = { etat: e, suivi, nom: nomDe, quand: j => `${j.periode}e`, trio: eq => trioALaRemise(e, eq) };
    // le trio promis à l'arrêt est sur la glace à la mise en jeu, si les deux clubs sont à forces égales
    if (e.mej && e.mej !== mejAvant && promis) {
      if (penalisesDe(e, 'A') === penalisesDe(e, 'B') && !e.equipes[promis.eq].special) { trios++; const sur = surGlace(e, promis.eq).map(s => s.id); if (!promis.ids.every(id => sur.includes(id))) fautes.verite.push(`${promis.cle} promis, ${sur.length} autres sur la glace`); }
      promis = null;
    }
    mejAvant = e.mej;
    if (e.arret && e.arret !== arretVu && permis && !/^(but|fin|periode|debut)$/.test(e.arret.genre)) {
      arretVu = e.arret; arrets++;
      const avant = plateaux.at(-1), pl = plateauDeLArret(F, f);
      if (!pl) { muets++; }
      else {
        if (plateaux.some(x => x.g === g && x.cle === pl.cle)) fautes.rythme.push(`${pl.cle} redit`);
        if (avant && avant.g === g && avant.genre === pl.genre) suite++;
        plateaux.push({ g, cle: pl.cle, genre: pl.genre });
        verifier(pl, e, suivi);
        if (pl.genre === 'trio') promis = pl;
      }
    }
    const q = choisir(F, f, DT, { enJeu, permis });
    if (ici && !F.actif) { ici.fin = F.jeu; ici = null; }
    if (F.actif && !permis) fautes.ailleurs.push(F.actif.cle);
    if (!q) continue;
    montrer(F, q);
    const d = vus.filter(x => x.g === g).at(-1);
    ici = { g, cle: q.cle, genre: q.genre, duree: q.duree, debut: F.jeu, tranche: F.tranche, fin: null };
    if (d && (d.fin == null || ici.debut - d.fin < RYTHME.ecart - 1e-6)) fautes.rythme.push(`${q.cle} ${d.fin == null ? 'par-dessus' : `${(ici.debut - d.fin).toFixed(1)} s après`} ${d.cle}`);
    if (d && d.genre === q.genre) fautes.rythme.push(`${q.genre} deux fois de suite`);
    if (vus.some(x => x.g === g && x.cle === q.cle)) fautes.rythme.push(`${q.cle} redit`);
    if (vus.filter(x => x.g === g && x.tranche === F.tranche).length >= RYTHME.max) fautes.rythme.push(`plus de ${RYTHME.max} en 2 min`);
    vus.push(ici);
  }
  if (JSON.stringify(figer(e)) === JSON.stringify(figer(nu))) pareils++;
}
const compte = Object.entries(vus.reduce((o, x) => ({ ...o, [x.genre]: (o[x.genre] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).map(([m, n]) => `${m} ${n}`).join(', ');
informer(`${joues} matchs, ${vus.length} lignes`, compte);
exiger('le match est le même avec ses encadrés que sans', pareils === joues, `${pareils} sur ${joues}`);
const genres = new Set(plateaux.map(x => x.genre));
informer(`${plateaux.length} plateaux`, [...genres].map(x => `${x} ${plateaux.filter(q => q.genre === x).length}`).join(', '));
exiger('en jeu, des lignes de trois genres au moins', new Set(vus.map(x => x.genre)).size >= 3);
exiger('à chaque arrêt, un plateau', arrets > 20 && muets <= 0.05 * arrets, `${arrets - muets} sur ${arrets}`);
exiger('des plateaux de quatre genres au moins, rarement le même deux fois de suite', ['vedette', 'clubs', 'trio', 'gardiens'].every(x => genres.has(x)) && suite <= 0.15 * arrets, `${suite} de suite sur ${arrets}`);
exiger('en jeu, une ligne à la fois, 10 s entre deux, quatre en 2 min ; jamais le même genre de suite ; rien de redit', !fautes.rythme.length, fautes.rythme.slice(0, 3).join(' ; '));
exiger('une ligne dure 3 s ; un plateau, de 5 à 7 (JP, 24 déc. 2026 : *un peu plus longtemps*)', vus.every(x => x.duree === 3) && DUREES.plateau >= 5 && DUREES.plateau <= 7);
exiger('rien pendant une échappée, une bagarre, les tirs de barrage', !fautes.ailleurs.length, fautes.ailleurs.slice(0, 3).join(' ; '));
exiger('le trio annoncé est celui qui saute sur la glace', trios > 0 && !fautes.verite.some(x => /promis/.test(x)), `${trios} annoncés ; ${fautes.verite.filter(x => /promis/.test(x)).slice(0, 2).join(' ; ')}`);
exiger('chaque chiffre est celui du moteur', !fautes.verite.some(x => !/promis/.test(x)), fautes.verite.slice(0, 3).join(' ; '));

/* ---------- tout à zéro, rien à dire (JP, 22 déc. 2026) ---------- */
{
  const e = match('zero'), zero = { A: { occ: 0, buts: 0 }, B: { occ: 0, buts: 0 } };
  e.arret = { genre: 'punition', reste: 3 }; e.match.penalites = [{ equipe: 'A', avantage: 120, reste: 120 }];
  const dire = (an, trio) => plateauDeLArret(nouvelleFile(), { etat: e, suivi: { tirs: [], an }, nom: id => id, quand: () => '', trio })?.genre || null;
  exiger('un plateau tout à zéro ne sort pas : rien', dire(zero, () => null) === null, String(dire(zero, () => null)));
  exiger('… ou un autre prend sa place', dire(zero, eq => (eq === 'A' ? 1 : null)) === 'trio');
  exiger('une seule valeur au-dessus de zéro, il sort', dire({ ...zero, B: { occ: 1, buts: 0 } }, () => null) === 'an');
}

/* ---------- l'entracte ---------- */
{
  const NOMS = { A: 'Oilers d\'Edmonton', B: 'Avalanche du Colorado' }, zero = { A: { occ: 0, buts: 0 }, B: { occ: 0, buts: 0 } };
  const dire = plus => analyser({ periode: 2, pointage: { A: 0, B: 0 }, journal: [], tirs: () => 6, an: zero, zone: null, echecs: { A: 0, B: 0 }, club: eq => NOMS[eq], gardien: eq => ({ nom: `G${eq}`, arrets: 9 }), vedette: null, ...plus });
  const buts = (...l) => l.map(([equipe, periode]) => ({ equipe, periode, qui: 'x' })), premier = plus => dire(plus)[0].dit;
  exiger('un club se nomme et s\'accorde', sujet(NOMS.A).dit === 'Les Oilers' && sujet(NOMS.B).dit === 'L\'Avalanche' && sujet('Wild du Minnesota').dit === 'Le Wild' && sujet(NOMS.B).accorde('mène', 'mènent') === 'mène');
  const cas = [
    [{}, /Toujours aucun but/], [{ pointage: { A: 1, B: 1 }, journal: buts(['A', 1], ['B', 1]) }, /Aucun but dans la période/],
    [{ pointage: { A: 1, B: 1 }, journal: buts(['A', 2], ['B', 2]) }, /1 but de chaque côté/],
    [{ pointage: { A: 2, B: 1 }, journal: buts(['B', 1], ['A', 2], ['A', 2]) }, /Les Oilers renversent le match : 2 buts sans réplique/],
    [{ pointage: { A: 0, B: 1 }, journal: buts(['B', 2]) }, /L'Avalanche prend les devants : 1 but sans réplique/],
    [{ pointage: { A: 3, B: 1 }, journal: buts(['A', 1], ['A', 2], ['A', 2], ['B', 2]) }, /creusent l'écart : 2 buts contre 1/],
    [{ pointage: { A: 1, B: 3 }, journal: buts(['B', 1], ['B', 1], ['B', 1], ['A', 2]) }, /reviennent dans le match/],
    [{ pointage: { A: 1, B: 1 }, journal: buts(['B', 1], ['A', 2]) }, /créent l'égalité/],
  ].filter(([f, r]) => !r.test(premier(f)));
  exiger('l\'analyse dit ce que la période a changé au pointage, dans les huit cas', !cas.length, cas.map(([f]) => premier(f)).join(' | '));
  const T = dire({ tirs: eq => (eq === 'A' ? 14 : 5) })[1], T2 = dire({ tirs: eq => (eq === 'A' ? 14 : 5), pointage: { A: 1, B: 0 }, journal: buts(['A', 1]) })[1];
  exiger('… qui domine les tirs, et si ça paie', /Les Oilers dominent les tirs, mais GB tient bon : 9 arrêts/.test(T.dit) && T.gros === '14 – 5' && /le pointage suit/.test(T2.dit));
  const plus = f => dire(f)[2]?.genre;
  exiger('… et ce qui pèse le plus', plus({ an: { ...zero, A: { occ: 2, buts: 1 } } }) === 'an' && plus({ zone: { A: 80, B: 20 } }) === 'zone' && plus({ echecs: { A: 14, B: 3 } }) === 'echecs' && plus({ vedette: { nom: 'V', eq: 'A', buts: 2, aides: 1, tirs: 5 } }) === 'vedette' && plus({}) === undefined);
  const e = match('entracte'), f = { etat: e, suivi: null, nom: id => id, trio: () => null }, E = ecransDeLEntracte(f, { titre: 'x', periode: 1, tirs: () => 3, lignes: dire({}) });
  exiger('le bilan, puis l\'analyse, chacun avec ses joueurs, même sans vedette', E.map(q => q.genre).join() === 'bilan,analyse' && E[0].ids.length === 2 && E[1].ids[0] === vedetteDe(f, 'A').id && DUREES.bilan + DUREES.analyse <= 16);
}

{
  // vu dans la vidéo du 25 déc. 2026 : neuf tirs, trois buts, « 25 % d'arrêts » : les arrêts du partant sorti manquaient
  const m = { gardiens: [{ equipe: 'A', arrets: 1 }, { equipe: 'B', arrets: 9 }], equipes: { A: { auxiliaire: { arrets: 5 } }, B: {} }, match: { journal: [{ equipe: 'B' }, { equipe: 'B' }, { equipe: 'B' }, { equipe: 'A' }, { equipe: 'A', fusillade: true }] } };
  exiger('le % d\'arrêts d\'un club compte le gardien sorti et celui qui l\'a relevé', pctArrets(m, 'A') === '66,7 %' && pctArrets(m, 'B') === '90,0 %', `${pctArrets(m, 'A')} ; ${pctArrets(m, 'B')}`);
  const d = { bg: () => '#000', ink: () => '#fff', ecusson: () => '', points: () => 0, quand: '', nom: () => '', gaucher: () => false, buts: () => 0 }, h = plateau({ genre: 'entracte', titre: '', rangs: [['% d\'arrêts', '100,0 %', '57,1 %']] }, d);
  exiger('100 % se marque mieux que 57,1 %', /class="mieux">100,0 %/.test(h) && !/class="mieux">57/.test(h));
}

/* ---------- les joueurs ---------- */
{
  const I = await lirePlanches(new Response(readFileSync(new URL('../data/glace-heros.bin', import.meta.url)))), manque = [];
  for (const geste of ['repos', 'fete', 'decu', 'garde', 'arret']) for (const gardien of [false, true]) { const h = { geste, gardien, rang: 1 }, l = new Set(imagesDuHeros(h)); for (let t = 0; t < 12; t += 0.05) { const n = imageDuHeros(h, t); if (!I.has(n) || !l.has(n)) manque.push(n); } }
  exiger('chaque image d\'un joueur est dans les planches de la télé, et préparée d\'avance', !manque.length, [...new Set(manque)].join(' '));
  exiger('il patine en arrivant, puis fait son geste ; sans mouvement, une seule image', /^foulee/.test(imageDuHeros({ geste: 'fete' }, ENTREE.patine / 2)) && /^fete/.test(imageDuHeros({ geste: 'fete' }, ENTREE.patine + 0.3)) && imageDuHeros({ geste: 'repos' }, 0.2, true) === imageDuHeros({ geste: 'repos' }, 5, true));
}

/* ---------- la place de la ligne ---------- */
const tableau = { x0: 60, y0: 8, x1: 220, y1: 108 };
for (const [w, h] of [[390, 844], [320, 568]]) { const P = placeDe({ w, h, tableau }); exiger(`${w} × ${h} : la ligne, dans le tableau`, P.dedans && P.x === tableau.x0 && P.max === 160 && P.y + P.h === tableau.y1 && P.y > tableau.y0, JSON.stringify(P)); }
{ const P = placeDe({ w: 844, h: 390, tableau }); exiger('couché, à droite du tableau', !P.dedans && P.x > tableau.x1 && P.y === tableau.y0 && P.x + P.max <= 844); }
const piege = '<img src=x>', d = { bg: () => 'red', ink: () => 'white', ecusson: () => '', points: () => 1, quand: piege, visage: () => '', cote: () => 80, nom: () => piege, stats: () => piege, buts: () => 1, gaucher: () => false };
exiger('un nom ne s\'écrit jamais en HTML', ![ligne({ eq: 'A', titre: piege, dit: piege }, d), plateau({ genre: 'trio', eq: 'A', ids: ['a', 'b', 'c'], titre: piege }, d), plateau({ genre: 'vedette', eq: 'A', ids: ['a'], titre: piege, chiffres: [['But', 1]] }, d), plateau({ genre: 'clubs', titre: piege, rangs: [['Tirs', 1, 0]], ids: ['a', 'b'] }, d)].some(x => x.includes(piege)));
verdict('Les encadrés de la télé (Sur glace)');
