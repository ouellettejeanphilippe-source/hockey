/*
 * DIRE VRAI ET DIRE PLUS (la revue jouée du Rogue à cartes, 21 déc. 2026, la deuxième PR). Rien du jeu ne change : ce qui se
 * disait mal ou pas du tout se dit, et vrai. Ce juge prouve, sans navigateur :
 *   1. le cran de la ligue dit les éditions que `habillerLaLigue` met vraiment à leurs joueurs, à chaque étape ;
 *   2. un match joué aux cartes se marque à la run (`ficheAuxCartes`), un soir simulé non ;
 *   3. aux trois premiers matchs, un point qui reste et une carte qu'il paie se disent sur le bouton (« Il te reste 1 point ·
 *      jouer quand même ») ; après, plus ; et jamais quand aucune carte de ta main ne se paie ;
 *   4. le carton de fin dit le pointage, le gain du soir et chacune de tes cartes qui a marqué, avec son marqueur.
 * La chance de but au dos d'une carte a son juge (check_chance_dite) ; Ce soir, la vue du quart et la cédule, check_scene.
 *
 *   node scripts/check_dire_plus.mjs
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, enLisant, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, paquetDuMatch, cranDeLaLigue, ficheAuxCartes, RUN } from '../js/run.js';
import { habillerLaLigue } from '../js/rogue.js';
import { NOM_VARIANTE } from '../js/rarete.js';
import { avancer } from '../js/combat.js';
import { brancherLArret, feuilleHtml, cartonDeFin } from '../js/arret.js';

/* 1. Le cran, contre l'habillage : trois joueurs de valeurs 3, 2, 1 (le haut, le milieu, le bas d'un club). */
const mots = [];
for (let e = 0; e <= 14; e++) {
  const t = { roster: { a: { v: 3 }, b: { v: 2 }, c: { v: 1 } } };
  habillerLaLigue([t], e, p => p.v);
  const vu = ['a', 'b', 'c'].map(k => NOM_VARIANTE[(t.roster[k]._carte || { rar: 'commune' }).rar]), dit = cranDeLaLigue({ regles: { etapes: [e] }, quart: { n: 0 } }, 0);
  const attendu = vu[0] === vu[2] ? `tous en ${vu[0]}` : null;
  if ((attendu && dit.court !== attendu) || !vu.every(m => dit.court.includes(m)) || dit.e !== e) mots.push(`cran ${e} : « ${dit.court} » pour ${vu.join(', ')}`);
}
exiger('le cran de la ligue dit les éditions que leurs joueurs portent vraiment, de l\'étape 0 à 14', !mots.length, mots[0] || 'quinze étapes');
const etapes = RUN.ETAPES.map((_, n) => cranDeLaLigue({ regles: { etapes: RUN.ETAPES }, quart: { n: Math.min(n, 3) }, series: n === 4 ? {} : null }).e);
exiger('le cran de chaque quart et des séries est celui de la règle (RUN.ETAPES)', etapes.join() === RUN.ETAPES.join(), etapes.join(', '));
/* La bêta a les siennes (JP, 25 déc. 2026) : ses séries montent en route ; une run d'avant, à cinq étapes, garde les siennes. */
const enSeries = E => [0, 1, 2, 3].map(ronde => cranDeLaLigue({ regles: { etapes: E }, quart: { n: 3 }, series: { ronde } }).e);
exiger('à la bêta, l\'adversaire des séries monte à la troisième ronde ; La saison garde le même cran toutes ses rondes',
  enSeries(RUN.ETAPES_CARTES).join() === [4, 4, 5, 5].map(i => RUN.ETAPES_CARTES[i]).join() && new Set(enSeries(RUN.ETAPES)).size === 1, `${enSeries(RUN.ETAPES_CARTES).join(', ')} · ${enSeries(RUN.ETAPES).join(', ')}`);

/* Des soirs de bêta, gardés : les trois premiers matchs, puis le dixième. */
const ASSEZ = new Error('assez'), gardes = [];
let fiche = null;
try { await jouerLaRun('malin', 4, { beta: true, espion: (m, S) => { if (m !== 'soir') return; if (S.R.matchs.length < 3 || S.R.matchs.length === 9) gardes.push(JSON.parse(JSON.stringify(figer(S)))); if (S.R.matchs.length >= 12) { fiche = { f: ficheAuxCartes(S.R), n: S.R.matchs.length, v: S.R.matchs.filter(x => x.gagne).length }; throw ASSEZ; } } }); } catch (e) { if (e !== ASSEZ) throw e; }
exiger('les matchs joués aux cartes se marquent à la run, et ta fiche aux cartes les compte', fiche && fiche.f.n > 0 && fiche.f.v + fiche.f.d === fiche.f.n && fiche.f.n <= fiche.n,
  fiche ? `${fiche.f.v}-${fiche.f.d} aux cartes sur ${fiche.n} matchs` : 'aucune fiche');

/* 3. Le bouton des premiers matchs. */
const X = { esc: s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), mug: () => '', court: c => c, vif: () => '#000', E: null };
brancherLArret(X);
const ouvrir = R0 => { const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0))); entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {}); return matchACartes(S); };
let dits = 0, oublis = 0, faux = [], muetsApres = 0, arretsApres = 0;
for (const [k, R0] of gardes.entries()) {
  const M = ouvrir(R0), h = M.humain, lire = enLisant(`dire:${k}`), premiers = R0.matchs.length < 3;
  for (let n = 0; !M.fini && n < 300; n++) {
    if (!M.mineure) {
      X.premiers = premiers; X.E = { M, feuille: { sorte: 'moment', pris: [] } };
      const m = M.attente.m[h], html = feuilleHtml(M), dit = /Il te reste \d+ points? · jouer quand même/.test(html);
      const paie = m.options.some(o => o.sorte === 'carte' && (o.prix || 0) <= m.budget) && m.budget > 0;
      if (premiers) { if (paie) { oublis++; if (dit) dits++; } else if (dit) faux.push(`soir ${R0.matchs.length + 1}, arrêt ${n + 1}`); }
      else { arretsApres++; if (!dit) muetsApres++; }
    }
    avancer(M, lire(M));
  }
}
exiger('aux trois premiers matchs, un point qui reste et une carte qu\'il paie se disent sur le bouton', oublis > 0 && dits === oublis && !faux.length, `${dits} sur ${oublis} arrêts${faux.length ? ` ; dit à tort : ${faux[0]}` : ''}`);
exiger('après les trois premiers matchs, le bouton ne le dit plus', arretsApres > 0 && muetsApres === arretsApres, `${muetsApres} sur ${arretsApres} arrêts`);

/* 4. Le carton de fin, sur des matchs joués jusqu'au bout. */
const mal = [];
let avecCarte = 0;
for (const [k, R0] of gardes.entries()) {
  const M = ouvrir(R0), h = M.humain, lire = enLisant(`carton:${k}`);
  for (let n = 0; !M.fini && n < 300; n++) avancer(M, lire(M));
  const gf = M.pointage[h], ga = M.pointage[h === 'A' ? 'B' : 'A'], gagne = M.vainqueur === h;
  const A = { gagne, gf, ga, ot: false, pts: gagne ? 2 : 0, jetons: gagne ? 3 : 1, prime: 0 };
  const html = cartonDeFin(A, M), cartes = new Set(M.journal.buts.filter(b => b.cote === h && b.carte && !b.fusillade).map(b => b.carte));
  if (cartes.size) avecCarte++;
  if (!html.includes(`${gagne ? 'Victoire' : 'Défaite'} ${gf}-${ga}`) || !html.includes(`+${A.jetons} jetons`) || (cartes.size ? !html.includes('Tes cartes qui ont marqué') : !html.includes('Aucune de tes cartes'))) mal.push(`soir ${R0.matchs.length + 1}`);
}
exiger('le carton de fin dit le pointage, le gain et tes cartes qui ont marqué', !mal.length && avecCarte > 0, mal.length ? mal.join(', ') : `${gardes.length} matchs, ${avecCarte} avec une carte qui a marqué`);
informer('les phrases du cran', [0, 1, 2, 3, 4].map(n => `${n < 4 ? `quart ${n + 1}` : 'séries'} : ${cranDeLaLigue({ regles: { etapes: RUN.ETAPES }, quart: { n: Math.min(n, 3) }, series: n === 4 ? {} : null }).court}`).join(' · '));
verdict();
