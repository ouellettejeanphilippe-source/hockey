/*
 * L'ÉQUIPE VARIÉE (V35, docs/refonte-v35-equipe.md ; JP, 14 déc. 2026 : *le but est pas de build une équipe de Mario Lemieux,
 * mais une équipe variée et complète* ; sur carte : *souple : le badge la rend forte*). Deux parts.
 *
 *   LE COMPTE, lu dans `CARTES` (js/combat.js ; la banque épurée de la V36, docs/refonte-v36-banque-de-cartes.md) : aucun
 *   moment dramatique vide (le désavantage, l'avantage, ta zone, le coup, la prolongation : deux cartes au moins chacun ; le
 *   tir de pénalité est parti avec son moment), chaque badge a ses cartes (portées, `badges`, ou jouées fortes, `metier`),
 *   des cartes touchent aux jambes, un métier est un vrai badge et jamais sur une carte qui en exige déjà un.
 *   LE JEU, sans navigateur : les premiers soirs du malin à la bêta (scripts/lib/run_robot.mjs), chaque carte à métier lue sur le plan
 *   avec chacun de ses porteurs. Une carte est forte si, et seulement si, un joueur de l'unité qui saute porte son badge ; son coût se dit
 *   en jambes (un cran en vaut `JAMBES_CRAN`).
 *
 *   node scripts/check_metiers.mjs          # GRAINES=7,11,13,21|71,73,79,83|19,23,27,33 (trois échantillons), SOIRS=4 par run
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { soirsDuMalin, rouvrir } from './lib/run_robot.mjs';
import { preparerAuxCartes } from '../js/run.js';
import { CARTES, REGLE, apercuDeCarte, porteursDeLaCarte } from '../js/combat.js';
import { PROFILS, badgesDe } from '../js/sim.js';

/* ---------- le compte ---------- */
const cles = Object.keys(CARTES), BADGES = [...new Set([...Object.keys(PROFILS.F), ...Object.keys(PROFILS.D)])];
const PLANCHER = { desavantage: 2, avantage: 2, tenir: 2, coup: 2, prolongation: 2 }, PAR_BADGE = 2, JAMBES = 12;
for (const [g, n] of Object.entries(PLANCHER)) { const v = cles.filter(k => (CARTES[k].moments || []).includes(g)).length; exiger(`le moment « ${g} » a au moins ${n} cartes`, v >= n, `${v}`); }
const parBadge = Object.fromEntries(BADGES.map(b => [b, cles.filter(k => (CARTES[k].badges || []).includes(b) || (CARTES[k].metier || []).includes(b)).length]));
const maigres = BADGES.filter(b => parBadge[b] < PAR_BADGE);
exiger(`chaque badge a au moins ${PAR_BADGE} cartes à lui`, maigres.length === 0, maigres.map(b => `${b} ${parBadge[b]}`).join(' ; ') || BADGES.map(b => `${b} ${parBadge[b]}`).join(' · '));
const faux = cles.filter(k => CARTES[k].metier && (CARTES[k].badges || !CARTES[k].sorte || CARTES[k].metier.some(b => !BADGES.includes(b))));
exiger('un métier est un vrai badge, sur une carte de jeu qui n\'en exige aucun', faux.length === 0, faux.join(' ; ') || `${cles.filter(k => CARTES[k].metier).length} cartes à métier`);
const auxJambes = cles.filter(k => CARTES[k].cout);
exiger(`au moins ${JAMBES} cartes prennent ou rendent des jambes`, auxJambes.length >= JAMBES, `${auxJambes.length}`);
// LES OUVRIERS ET LES MÉTIERS OUBLIÉS (tranche 2 de la V35 ; les huit que l'épuration garde) : chaque carte de l'équipe variée dit sa condition en mots, et a son jeu.
const VARIEE = 'plombier butgarage herosobscur presenceenergie quatretrios chacunmetier quartarriere hommeconfiance'.split(' ');
const absentes = VARIEE.filter(k => !CARTES[k] || CARTES[k].sorte !== 'cond' || !CARTES[k].si);
exiger('les huit cartes de l\'équipe variée sont au jeu, leur condition en mots', absentes.length === 0, absentes.join(' ; ') || `${VARIEE.length} cartes`);
const branchees = cles.filter(k => CARTES[k].badges || CARTES[k].metier).length;
informer('cartes branchées sur un badge', `${branchees} sur ${cles.length}`);

/* ---------- le jeu ---------- */
// LE HASARD D'UNE RUN NE DÉCIDE PAS (19 déc. 2026) : seize soirs d'une seule run (la graine 7) faisaient de « cinq cartes offertes
// sur huit » une loterie (rouge à la graine 13 sans rien changer aux cartes), et seize soirs de quatre runs aussi (4 à 6 selon les
// graines). Trois échantillons de seize soirs, chacun pris sur quatre runs (les quatre premiers soirs de chacune) ; les mêmes bornes,
// jugées sur la moyenne des trois.
const GROUPES = (process.env.GRAINES || '7,11,13,21|71,73,79,83|19,23,27,33').split('|').map(x => x.split(',').map(Number)), SOIRS = Number(process.env.SOIRS || 4);
const gardes = [];
for (const [q, groupe] of GROUPES.entries()) for (const g of groupe) for (const R0 of await soirsDuMalin(g, SOIRS)) gardes.push([q, R0]);
const aMetier = [...cles.filter(k => CARTES[k].metier), ...VARIEE], tient = (p, b) => badgesDe(p).some(x => x.cle === b);
const menteuses = [], muettes = [], couts = [];
let fortes = 0, simples = 0, payees = 0;
const ensembles = () => GROUPES.map(() => new Set()), remplies = ensembles(), manquees = ensembles(), bris = [];
for (const [q, R0] of gardes) {
  const M = preparerAuxCartes(rouvrir(R0)), S = M[M.humain];
  for (const cle of aMetier) {
    const def = CARTES[cle], seule = apercuDeCarte(M, S, { id: 'essai', cle }), l = [...(seule ? [seule] : []), ...porteursDeLaCarte(M, M.humain, cle).map(x => x.op)];
    if (VARIEE.includes(cle)) {
      if (l.length) remplies[q].add(cle); if (!seule) manquees[q].add(cle);
      if (l.some(o => !o.condition || !o.condition.ok || /undefined|NaN/.test(`${o.texte}${JSON.stringify(o.lecture)}`))) bris.push(def.nom);
    }
    for (const o of l) {
      if (def.metier) {
        if (o.forte) { fortes++; if (!o.metier || !def.metier.includes(o.metier.badge) || !tient(o.metier.joueur, o.metier.badge)) menteuses.push(`${o.nom} : forte sans porteur du badge`); }
        else { simples++; if (o.metier) muettes.push(`${o.nom} : un porteur nommé, mais pas forte`); }
      }
      if (def.cout && def.sorte) { payees++; const j = Math.abs(def.cout) * REGLE.JAMBES_CRAN; if (!String(o.cout).includes(`${def.cout > 0 ? '−' : '+'}${j} de jambes`)) couts.push(`${o.nom} : « ${o.cout} »`); }
    }
  }
}
exiger('une carte à métier n\'est forte que si un joueur de l\'unité qui saute porte son badge', menteuses.length === 0 && muettes.length === 0, [...menteuses, ...muettes].slice(0, 4).join(' ; ') || `${fortes} fortes, ${simples} simples`);
exiger('la porte est souple : la même sorte de carte se joue forte et simple', fortes > 0 && simples > 0, `${fortes} fortes, ${simples} simples`);
exiger('le coût d\'une carte se dit en jambes', couts.length === 0 && payees > 0, couts.slice(0, 4).join(' ; ') || `${payees} options à coût lues`);
// La moyenne des échantillons, et chacun dit le sien.
const moy = l => l.reduce((a, s) => a + s.size, 0) / l.length, chacun = l => l.map(s => s.size).join(', '), dec = x => String(Math.round(x * 10) / 10).replace('.', ',');
exiger('les cartes de l\'équipe variée se jouent et se lisent sans trou', bris.length === 0 && moy(remplies) >= 5, bris.slice(0, 4).join(' ; ') || `en moyenne ${dec(moy(remplies))} sur ${VARIEE.length} jouables (${chacun(remplies)})`);
exiger('leur condition dépend du club : remplie, la carte se joue ; sans nommer personne, elle attend souvent', moy(remplies) >= 4 && moy(manquees) >= 3, `remplie ${dec(moy(remplies))} (${chacun(remplies)}) · manquée ${dec(moy(manquees))} (${chacun(manquees)})`);
verdict('L\'équipe variée : les cartes branchées sur les joueurs');
