/*
 * SUR GLACE, LES ENCADRÉS DE LA TÉLÉ SE JUGENT (JP, 22 déc. 2026 ; docs/decisions.md) — js/glace-encadres.js, les fonctions
 * mêmes que l'écran appelle, rejouées sur de vrais matchs de l'IA contre l'IA, sans navigateur :
 *
 *   le moteur     un match avec ses encadrés est le même que sans : aucun dé, aucun état touché ;
 *   le rythme     (JP, 24 déc. 2026 : *plus visible les stats in gameplay et tous les arrêts de jeu*) en jeu, une ligne à la fois,
 *                 10 s de jeu entre deux, quatre par tranche de 2 min ; à l'arrêt, un gros chaque fois ; jamais le même genre
 *                 deux fois de suite, sauf les deux clubs, leurs chiffres à jour ; le gros parti avant que la rondelle tombe ;
 *   la vérité     le trio annoncé à l'arrêt est celui qui saute sur la glace ; chaque chiffre est celui du moteur ;
 *   la place      jamais sur un bouton, le manche ou hors de l'écran, où que soient les boutons ; sinon rien.
 *
 * Ce qui se voit (rien sur la rondelle ni un joueur, le texte lisible) est à `essai_glace_encadres.mjs`.
 *
 *   node scripts/check_encadres.mjs      (dix secondes ; dans tout.mjs)
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer, figer, surGlace, enEchappee, penalisesDe, trioALaRemise } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { RYTHME, nouvelleFile, compterLaZone, grosADire, choisir, montrer, placeDe, seTouchent, encadre } from '../js/glace-encadres.js';

const DT = 1 / 60;
const club = (saison, tag) => { const e = shard(saison); return clubDeGlace(tag, e.byTeam[tag], e.players); };
const A = club('1984-85', 'EDM'), B = club('1976-77', 'MTL');
const match = g => nouveauMatch({ graine: `encadres-${g}`, A, B, periode: 120, humain: null, ia: decisionIA });

const vus = [], fautes = { rythme: [], verite: [], chute: [], ailleurs: [] };
let pareils = 0, trios = 0, arrets = 0, muets = 0;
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
    // la rondelle tombe : plus rien de gros à l'écran
    if (mejAvant && !e.mej && F.actif && F.actif.forme === 'gros' && F.actif.reste > DT) fautes.chute.push(`${F.actif.cle}, il restait ${F.actif.reste.toFixed(2)} s`);
    // le trio promis à l'arrêt est sur la glace à la mise en jeu, si les deux clubs sont à forces égales
    if (e.mej && e.mej !== mejAvant && promis) {
      if (penalisesDe(e, 'A') === penalisesDe(e, 'B') && !e.equipes[promis.eq].special) { trios++; const sur = surGlace(e, promis.eq).map(s => s.id); if (!promis.ids.every(id => sur.includes(id))) fautes.verite.push(`${promis.cle} promis, ${sur.length} autres sur la glace`); }
      promis = null;
    }
    mejAvant = e.mej;
    if (e.arret && e.arret !== arretVu && !M.fini && permis && !/^(but|fin)$/.test(e.arret.genre) && e.arret.reste + 1.3 - RYTHME.avant >= RYTHME.gros[0]) { arretVu = e.arret; arrets++; muets++; }
    const q = choisir(F, f, DT, { enJeu, permis });
    if (ici && !F.actif) { ici.fin = F.jeu; ici = null; }
    if (F.actif && !permis) fautes.ailleurs.push(F.actif.cle);
    if (!q) continue;
    montrer(F, q);
    if (q.forme === 'gros' && e.arret === arretVu) muets--;
    const d = vus.filter(x => x.g === g).at(-1);
    ici = { g, cle: q.cle, genre: q.genre, forme: q.forme, duree: q.duree, debut: F.jeu, tranche: F.tranche, fin: null };
    if (d && (d.fin == null || (q.forme === 'ligne' && ici.debut - d.fin < RYTHME.ecart - 1e-6))) fautes.rythme.push(`${q.cle} ${d.fin == null ? 'par-dessus' : `${(ici.debut - d.fin).toFixed(1)} s après`} ${d.cle}`);
    if (d && d.genre === q.genre && q.genre !== 'clubs') fautes.rythme.push(`${q.genre} deux fois de suite`);
    if (vus.some(x => x.g === g && x.cle === q.cle)) fautes.rythme.push(`${q.cle} redit`);
    if (q.forme === 'ligne' && vus.filter(x => x.g === g && x.tranche === F.tranche && x.forme === q.forme).length >= RYTHME.max) fautes.rythme.push(`plus de ${RYTHME.max} ${q.forme} en 2 min`);
    if (q.forme === 'gros' && q.genre === 'trio') promis = q;
    // les chiffres
    const R = q.rangs && Object.fromEntries(q.rangs.map(([m, a, b]) => [m, [a, b]])), dit = (m, a, b) => { if (R[m] && R[m].join() !== [a, b].join()) fautes.verite.push(`${q.cle} : ${m} ${R[m]} au lieu de ${a},${b}`); };
    if (q.genre === 'clubs') {
      const h = eq => e.patineurs.filter(p => p.equipe === eq).reduce((n, p) => n + p.stats.echecs, 0);
      dit('Tirs', M.tirs.A, M.tirs.B); dit('Mises en jeu', M.mej.A, M.mej.B); dit('Mises en échec', h('A'), h('B'));
      if (R['Temps en zone'] && R['Temps en zone'][0] + R['Temps en zone'][1] !== 100) fautes.verite.push(`temps en zone ${R['Temps en zone']}`);
    }
    if (q.genre === 'gardiens') { const G = eq => e.gardiens.find(x => x.equipe === eq); dit('Arrêts', G('A').arrets, G('B').arrets); dit('Buts accordés', G('A').contre || 0, G('B').contre || 0); }
    if (q.genre === 'an') dit('Occasions', suivi.an.A.occ, suivi.an.B.occ);
    if (q.genre === 'periode') { const n = suivi.tirs.length, av = suivi.tirs[n - 2] || { A: 0, B: 0 }; dit('Tirs', suivi.tirs[n - 1].A - av.A, suivi.tirs[n - 1].B - av.B); }
    vus.push(ici);
  }
  if (JSON.stringify(figer(e)) === JSON.stringify(figer(nu))) pareils++;
}
const compte = Object.entries(vus.reduce((o, x) => ({ ...o, [`${x.genre} (${x.forme})`]: (o[`${x.genre} (${x.forme})`] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).map(([m, n]) => `${m} ${n}`).join(', ');
informer(`${joues} matchs, ${vus.length} encadrés`, compte);
exiger('le match est le même avec ses encadrés que sans', pareils === joues, `${pareils} sur ${joues}`);
exiger('il en sort, des deux formes, d\'au moins quatre genres', vus.some(x => x.forme === 'ligne') && vus.some(x => x.forme === 'gros') && new Set(vus.map(x => x.genre)).size >= 4);
exiger('à chaque arrêt, un gros encadré', arrets > 20 && muets <= 0.05 * arrets, `${arrets - muets} sur ${arrets}`);
exiger('un à la fois ; en jeu, 10 s entre deux, quatre en 2 min ; jamais le même genre de suite (sauf les deux clubs) ni la même phrase', !fautes.rythme.length, fautes.rythme.slice(0, 3).join(' ; '));
exiger('une ligne dure 3 s, un gros de 1,6 à 3 s', vus.every(x => (x.forme === 'ligne' ? x.duree === 3 : x.duree >= 1.6 && x.duree <= 3)));
exiger('le gros est parti quand la rondelle tombe', !fautes.chute.length, fautes.chute.slice(0, 3).join(' ; '));
exiger('rien pendant une échappée, une bagarre, les tirs de barrage', !fautes.ailleurs.length, fautes.ailleurs.slice(0, 3).join(' ; '));
exiger('le trio annoncé est celui qui saute sur la glace', trios > 0 && !fautes.verite.some(x => /promis/.test(x)), `${trios} annoncés ; ${fautes.verite.filter(x => /promis/.test(x)).slice(0, 2).join(' ; ')}`);
exiger('chaque chiffre est celui du moteur', !fautes.verite.some(x => !/promis/.test(x)), fautes.verite.slice(0, 3).join(' ; '));

/* ---------- tout à zéro, rien à dire (JP, 22 déc. 2026) ---------- */
{
  const e = match('zero'), zero = { A: { occ: 0, buts: 0 }, B: { occ: 0, buts: 0 } };
  e.arret = { genre: 'punition', reste: 3 }; e.match.penalites = [{ equipe: 'A', avantage: 120, reste: 120 }];
  const dire = (an, trio) => grosADire(nouvelleFile(), { etat: e, suivi: { tirs: [], an }, nom: id => id, quand: () => '', trio }).map(c => c.genre);
  exiger('un encadré tout à zéro ne sort pas : rien', !dire(zero, () => null).length, dire(zero, () => null).join());
  exiger('… ou un autre prend sa place', dire(zero, eq => (eq === 'A' ? 1 : null)).join() === 'trio', dire(zero, eq => (eq === 'A' ? 1 : null)).join());
  exiger('une seule valeur au-dessus de zéro, il sort', dire({ ...zero, B: { occ: 1, buts: 0 } }, () => null).join() === 'an');
}

/* ---------- la place ---------- */
const rond = (x, y) => ({ x0: x - 36, y0: y - 36, x1: x + 36, y1: y + 36 });
const losange = (w, h) => [[-100, -164], [-156, -108], [-44, -108], [-100, -52]].map(([x, y]) => rond(w + x, h + y));
const tableau = { x0: 60, y0: 8, x1: 220, y1: 52 }, ecran = (w, h, plus) => ({ w, h, tableau, manche: { x: 84, y: h - 132 }, ronds: [], ...plus }), GROS = { forme: 'gros', rangs: [1, 2, 3, 4] };
const boite = P => ({ x0: P.x, y0: P.y, x1: P.x + P.max, y1: P.y + P.h }), dedans = (P, w, h) => P.x >= 0 && P.y >= 0 && P.x + P.max <= w && P.y + P.h <= h;
for (const [w, h] of [[390, 844], [360, 740], [320, 568], [430, 932]]) {
  const e = ecran(w, h), P = placeDe(GROS, e), D = placeDe(GROS, { ...e, ronds: losange(w, h) });
  exiger(`${w} × ${h} : sans boutons, toute la largeur du bas, moins du tiers de l'écran`, !!P && P.plein && dedans(P, w, h) && P.max === w && P.y + P.h === h && P.h < (h > 600 ? 0.33 : 0.4) * h, JSON.stringify(P));
  exiger(`${w} × ${h} : à deux mains, à la place du manche sans toucher un rond, ou rien`, w < 360 ? !D || dedans(D, w, h) : !!D && D.auManche && dedans(D, w, h) && losange(w, h).every(r => !seTouchent(boite(D), r)), JSON.stringify(D));
}
exiger('les boutons déplacés à gauche : aucune place, donc rien', placeDe(GROS, ecran(390, 844, { ronds: losange(260, 844) })) === null);
exiger('couché, la ligne et le gros, à droite du tableau', ['ligne', 'gros'].every(f => { const P = placeDe({ ...GROS, forme: f }, ecran(844, 390)); return P.plat && P.x > tableau.x1 && P.y === tableau.y0 && dedans(P, 844, 390); }));
exiger('un nom ne s\'écrit jamais en HTML', !encadre({ forme: 'gros', eq: 'A', ids: ['a', 'b', 'c'], titre: '<img>' }, { ecusson: () => '', visage: () => '', cote: () => 80, nom: () => '<script>' }, { mots: true }).match(/<img>|<script>/));
verdict('Les encadrés de la télé (Sur glace)');
