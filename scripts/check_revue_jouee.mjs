/*
 * LA REVUE JOUÉE DU ROGUE À CARTES (21 déc. 2026). Un critique a joué une run complète de la bêta à 390 × 844 ; chacun de
 * ses bogues qui se juge sans navigateur a ici sa vérification, rouge avant la correction. Ce qui ne se voit qu'à l'écran
 * (la cédule, le carton de fin) est vérifié au navigateur, avec des captures dans la PR.
 *
 *   node scripts/check_revue_jouee.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, verdict } from './verdict.mjs';
import * as RUN from '../js/run.js';
import * as ARRET from '../js/arret.js';
import { CARTES, PHASES } from '../js/combat.js';
import { apresMatch } from '../js/apres-match.js';
import { COLLECTION, collectionNeuve, tirerLesCartes } from '../js/collection.js';
import { getHiddenRatings, SLOTS } from '../js/sim.js';
import { jouerLaRun, DONNEES } from './lib/run_robot.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url)), lire = f => fs.readFileSync(path.join(ICI, '..', f), 'utf8').replace(/\r\n/g, '\n');
const scenes = lire('js/run-scenes.js'), arret = lire('js/arret.js'), run = lire('js/run.js');
const corps = (src, nom) => { const i = src.indexOf(`function ${nom}(`); return i < 0 ? '' : src.slice(i, src.indexOf('\n}\n', i)); };

/* ---------- le repêchage : un seul chiffre, celui que le tour peut dépenser ---------- */
{
  const rep = corps(scenes, 'sceneRepechage'), argent = (rep.match(/money\(/g) || []).length;
  exiger('le repêchage ne dit qu\'un montant à dépenser, celui du tour (`budgetDuTour` : la retenue et le plancher des cases qui restent comptés)',
    rep.includes('budgetDuTour(S)') && !/R\.plafond - RUN\.ESPACE - masseDe\(S\)/.test(rep) && (rep.match(/budgetDuTour\(S\)/g) || []).length === 1,
    `${argent} montant(s) écrits ; ${/R\.plafond - RUN\.ESPACE - masseDe/.test(rep) ? 'l\'en-tête compte sans la retenue ni le plancher' : 'un seul, celui du tour'}`);
}

/* ---------- la mise en jeu : la phase de l'arrêt ne prend jamais les mots du moment d'une carte ---------- */
{
  const m = arret.match(/m\.phase \? \[`([^`$]*)\$\{PHASES\[m\.phase\]\}`\]/), avant = m ? m[1] : null;
  const dites = avant == null ? [] : Object.values(PHASES).map(p => `${avant}${p}`.toLowerCase());
  const confondues = Object.entries(CARTES).filter(([, d]) => d.quand && dites.some(x => d.quand.toLowerCase().includes(x))).map(([k]) => k);
  exiger('la ligne de l\'arrêt dit sa phase sans les mots d\'un moment de carte (« mise en jeu dans leur zone » allumait La mise en jeu, qui restait éteinte)',
    avant != null && !confondues.length, avant == null ? 'la ligne de la phase est introuvable' : confondues.length ? `« ${dites.find(x => CARTES[confondues[0]].quand.toLowerCase().includes(x))} » est aussi le moment de ${confondues.join(', ')}` : `« ${dites.join(' » · « ')} »`);
}

/* ---------- le titre après les tirs de barrage : jamais un marqueur vide ---------- */
{
  const but = (cote, instant, n) => ({ cote, instant, marqueur: { n }, passeurs: [] });
  const f = { gfA: 3, gfB: 2, ot: true, buts: [but('A', 5, 'Joe Un'), but('B', 12, 'Al Deux'), but('A', 33, 'Joe Un'), but('B', 51, 'Al Deux')], punitions: [], physique: [], tirs: { A: [10, 10, 10], B: [9, 9, 9] } };
  const vides = [];
  for (let g = 0; g < 40; g++) { const x = apresMatch(f, { cote: 'A', eq: 'Ton club', autre: 'Columbus', nomDe: p => (p && p.n) || '' }, `barrage${g}`); const t = JSON.stringify(x); if (/; +signe le but gagnant|c'est +qui fait|\{m\}/.test(t)) vides.push(g); }
  exiger('après des tirs de barrage, le titre ne nomme pas un marqueur qui n\'existe pas (« ; signe le but gagnant »)', !vides.length, vides.length ? `${vides.length} graines sur 40 : un titre sans nom` : '40 titres, tous nommés ou sans marqueur');
}

/* ---------- « YOU » ---------- */
exiger('au match à cartes, ton club se dit en français (le sigle « YOU » n\'est qu\'un code de couleurs)',
  RUN.SIGLE_DU_CLUB && RUN.SIGLE_DU_CLUB !== 'YOU' && /toi: \{ nom: toi\.name, tag: SIGLE_DU_CLUB/.test(run), RUN.SIGLE_DU_CLUB ? `« ${RUN.SIGLE_DU_CLUB} »` : 'le match à cartes reçoit « YOU »');

/* ---------- les invites disent les chiffres de TA run ---------- */
{
  const poche = { regles: { controle: { affiches: 2, tenir: 1 } }, cartes: true }, I = RUN.INVITES;
  const aff = I.affiche.texte(poche), poch = I.pochettes.texte(poche), prop = I.proprio.texte(poche);
  exiger('l\'invite des affiches dit le nombre de ta run (le Club en donne 2 au départ, pas 3)', aff.startsWith('2 par quart'), aff.slice(0, 40));
  exiger('l\'invite des pochettes dit les prix de ta run (la bêta : 25 et 40)', poch.includes(`${RUN.RUN.MIXTE['j:bronze'].base} jetons`) && poch.includes(`${RUN.RUN.MIXTE['j:epoque'].base}`), poch.slice(poch.indexOf('Le Bronze')));
  exiger('l\'invite du proprio accorde « tenue » au nombre (« 1 tenues »)', /en voir 1 tenue\./.test(prop), prop.slice(0, 80));
}

/* ---------- le rang au résultat ---------- */
exiger('une victoire ne met jamais le rang en rouge ; avant le premier match, pas de rang d\'hier',
  typeof RUN.tonDuRang === 'function' && RUN.tonDuRang([1, 5], true) === '' && RUN.tonDuRang([4, 6], true) === '' && RUN.tonDuRang([4, 6], false) === 'rouge' && RUN.tonDuRang([6, 4], true) === 'vert' && RUN.tonDuRang([null, 5], true) === '' && /serie \|\| !R\.matchs\.length \? null : rangDe/.test(run),
  typeof RUN.tonDuRang === 'function' ? 'gagné 1er → 5e : neutre ; perdu 4e → 6e : rouge' : 'le rang descend en rouge même après une victoire');

/* ---------- les textes ---------- */
{
  const d = ARRET.duelDeLaLecture ? ARRET.duelDeLaLecture([['ton 1er trio · jambes', 73], ['après', 81]]) : '';
  exiger('une carte qui rend des jambes se lit « jambes 73 → 81 » (« jambes 73 contre après 81 »)', d === 'jambes 73 → 81', d || 'pas de lecture avant-après');
  const vraie = (scenes.match(/const vraie = [^\n]*/) || [''])[0];
  exiger('« Cette année-là » accorde ses nombres (« 1 buts »)', /pluriel\(p\.g \|\| 0, 'but'\)/.test(vraie) && /pluriel\(p\.w \|\| 0, 'victoire'\)/.test(vraie), vraie.includes('pluriel') ? 'buts, points, matchs, victoires au pluriel juste' : '« ${p.g} buts »');
  exiger('au ballottage, un joueur sans cote sur 20 le dit (« — sur 20 »)', !/\|\| '—'\}<\/b> sur 20/.test(scenes), /\|\| '—'\}<\/b> sur 20/.test(scenes) ? '« — sur 20 »' : '« sans cote »');
  exiger('au filet de Ce soir, la cote sur 20 et le % d\'arrêts de sa saison (« ,880 carte »)', !/\} carte`; \};/.test(scenes), /\} carte`; \};/.test(scenes) ? '« ,880 carte »' : '« 9 sur 20 · ,880 sa saison »');
}

/* ---------- la pochette dit combien de cartes elle tire ---------- */
{
  const avec = { cartes: true, bonus: { plus: 1, garantie: 0 } }, tirees = tirerLesCartes(collectionNeuve(), () => 0.5, { bonus: { plus: 1, garantie: 0 } }).length;
  const dit = typeof RUN.cartesDUnePochette === 'function' ? RUN.cartesDUnePochette(avec) : COLLECTION.PAR_POCHETTE;
  exiger('l\'étal des pochettes dit le nombre de cartes que la pochette tirera (le bonus d\'un duel gagné en ajoute une)', dit === tirees && /cartesDeLaProchaine\(R\)/.test(scenes), `dit ${dit}, tire ${tirees}`);
}

/* ---------- « Ranger au mieux » habille le gardien qu'on vient de signer, s'il est meilleur au moteur ---------- */
{
  const ASSEZ = new Error('assez'); let S = null;
  try { await jouerLaRun('malin', 7, { beta: true, espion: (m, s) => { if (m === 'match' && s.R.matchs.length >= 3) { S = s; throw ASSEZ; } } }); } catch (e) { if (e !== ASSEZ) throw e; }
  const cases = SLOTS.filter(s => !s.extra), civil = cases.find(c => c.scratch);
  // Le plus fort gardien d'une saison qui tient sous ton plafond à la place du civil (comme une signature : jamais au-dessus du plafond).
  const sortant = S.roster[civil.i], v2 = Math.min(...cases.filter(c => c.group === 'G' && !c.scratch).map(c => getHiddenRatings(S.roster[c.i]).v));
  const fort = DONNEES.saisons.flatMap(x => DONNEES.shard(x).players.filter(p => p.p === 'G' && getHiddenRatings(p).v > v2 + 5)).sort((a, b) => getHiddenRatings(b).v - getHiddenRatings(a).v)
    .find(p => { S.roster[civil.i] = p; const ok = RUN.masseDe(S) <= S.R.plafond; S.roster[civil.i] = sortant; return ok; });
  S.roster[civil.i] = fort;
  RUN.rangerAuMieux(S);
  const habilles = cases.filter(c => c.group === 'G' && !c.scratch).map(c => S.roster[c.i]);
  exiger('« Ranger au mieux » habille un gardien signé en civil s\'il est le meilleur au moteur (non reproduit : le critique n\'a peut-être touché qu\'une fois, la confirmation)', habilles.includes(S.roster[cases.find(c => c.group === 'G' && !c.scratch).i]) && habilles.some(p => p && p.n === fort.n), habilles.map(p => p && p.n).join(' · '));
}

verdict();
