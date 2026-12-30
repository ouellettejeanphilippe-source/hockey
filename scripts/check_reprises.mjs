/*
 * LES BUTS DU ROGUE EN REPRISE (js/reprises.js, js/mise-en-scene.js ; JP, 30 déc. 2026 : *je veux pas que sur glace ait aucun impact sur la
 * simulation* ; *si joueur cause but par mauvais positionnement, erreur, etc, je veux le voir* ; *un but peut aussi être dû à un joueur qui va
 * le chercher*). Sans navigateur : les premiers matchs de deux runs de robot (scripts/lib/run_robot.mjs), une avec les cartes, une sans.
 *
 *   AUCUN EFFET   la même run, tournée ou pas, donne les mêmes buts et les mêmes pointages ; la feuille ne bouge pas ;
 *   LE BON BUT    chaque prise, rejouée à une autre cadence d'écran, donne le bon marqueur, les bonnes passes, du bon bord ;
 *   LES BONS      ceux de la feuille sont sur la glace, au bon nombre, le marqueur et ses passeurs compris ;
 *   L'ÉTIQUETTE   ne dit que ce que la glace a montré : l'arrêt avant le retour, le bâton qui dévie, la feinte ;
 *   LA FAUTE      tombe plus souvent sur les faibles en défense, et des buts se marquent sans que personne soit en faute ;
 *   PRESQUE TOUS  les buts ont leur prise ; les tirs de barrage, jamais.
 *
 *   node scripts/check_reprises.mjs      # MATCHS=3 par run ; GRAINES=7,8
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun } from './lib/run_robot.mjs';
import { shard } from './lib/shards.mjs';
import { fichesDuBut } from '../js/reprises.js';
import { filmer, roles, GENRES } from '../js/mise-en-scene.js';
import { avancer, degeler } from '../js/physique.js';
import { lireLeJoueur } from '../js/cotes-sur-100.js';

const MATCHS = Number(process.env.MATCHS || 3), GRAINES = (process.env.GRAINES || '7,8').split(',').map(Number), ASSEZ = {};
const tous = p => shard(p.s).players, defense = p => lireLeJoueur(p, tous(p)).defense, dire = (l, bon) => l.slice(0, 4).join(' ; ') || bon;
const enTexte = f => JSON.stringify(f.buts.map(b => [b.cote, b.instant, b.marqueur.id, b.passeurs.map(p => p.id), b.gardien?.id, b.pour?.map(p => p.id), b.contre?.map(p => p.id)])) + JSON.stringify([f.tirs, f.punitions.map(p => [p.instant, p.joueur?.id])]);

const buts = [], derives = [], touches = [];
for (const [i, graine] of GRAINES.entries()) {
  const jouer = async voir => {
    const l = [];
    try { await jouerLaRun('malin', graine, { beta: i === 0, espion: (m, S, r) => { if (m !== 'match') return; voir?.(r.feuille); l.push(enTexte(r.feuille)); if (l.length >= MATCHS) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }
    return l;
  };
  const temoin = await jouer(), tournee = await jouer(f => {
    const avant = enTexte(f);
    for (const b of f.buts) {
      const fiches = fichesDuBut(f, b, tous);
      let prise = null, F = null;
      for (F of fiches || []) { prise = filmer(F); if (prise.debut) break; }
      buts.push({ b, fiches, F, prise: prise?.debut ? prise : null, qui: `${b.marqueur.n} à ${b.instant.toFixed(1)}` });
    }
    if (enTexte(f) !== avant) touches.push(graine);
  });
  temoin.forEach((x, k) => { if (x !== tournee[k]) derives.push(`graine ${graine}, match ${k + 1}`); });
}
exiger('la même run, ses buts tournés ou pas, donne les mêmes matchs', !derives.length, dire(derives, `${GRAINES.length * MATCHS} matchs`));
exiger('la feuille sort du tournage comme elle y est entrée', !touches.length, dire(touches, `${buts.length} buts`));

const filmes = buts.filter(x => x.prise), faux = [], absents = [], menteurs = [];
for (const { b, F, prise, qui } of filmes) {
  const etat = degeler(prise.debut, roles), vu = {}, id = p => `${b.cote}:${p.id}`;
  let but = null;
  const la = new Set(etat.patineurs.filter(s => s.surGlace).map(s => s.id)), bon = [[b.cote, F.pour.length], [b.cote === 'A' ? 'B' : 'A', F.contre.length]];
  if (![b.marqueur, ...b.passeurs].every(p => la.has(id(p))) || bon.some(([c, n]) => [...la].filter(x => x[0] === c).length !== n) || (b.an && F.contre.length !== 4) || (b.dn && F.pour.length !== 4)) absents.push(qui);
  while (!but && etat.t < 9) for (const x of avancer(etat, {}, 1 / 144)) { if (x.type === 'but') but = x; else if (!but) vu[x.type] = true; }
  if (!but || but.equipe !== b.cote || but.qui !== id(b.marqueur) || but.aides.join() !== b.passeurs.map(id).join()) faux.push(qui);
  if ({ retour: !vu.arret, deviation: !vu.deviation, feinte: !vu.feinte }[prise.genre]) menteurs.push(`${qui} (${prise.genre})`);
}
exiger('chaque prise, rejouée à 144 images par seconde, donne le bon marqueur et les bonnes passes', filmes.length > 0 && !faux.length, dire(faux, `${filmes.length} prises`));
exiger('ceux de la feuille sont sur la glace, au bon nombre', !absents.length, dire(absents, `${filmes.filter(x => x.b.an).length} avantages, ${filmes.filter(x => x.b.dn).length} désavantages`));
exiger('l\'étiquette ne dit que ce que la glace a montré', !menteurs.length, dire(menteurs, 'retour, déviation, feinte'));

const avec = buts.filter(x => x.fiches), part = filmes.length / avec.length, premier = filmes.filter(x => x.F === x.fiches[0]).length / avec.length;
exiger('presque tous les buts ont leur prise', part >= 0.95, `${filmes.length} sur ${avec.length} ; ${Math.round(100 * premier)} % du premier coup`);
const fautes = filmes.filter(x => GENRES[x.prise.genre].faute), p = fautes.length / filmes.length;
exiger('la faute et le beau jeu se partagent les buts', p > 0.15 && p < 0.7, `${Math.round(100 * p)} % de fautes`);
// La faute, sur beaucoup de tirages : le même but, d'autres instants (la fiche seule, rien à tourner)
let faible = 0, fort = 0;
for (const { b, fiches } of avec) {
  if (!b.pour || !b.contre || b.an || b.dn || !fiches) continue;
  const f = { alignes: { A: b.cote === 'A' ? b.pour : b.contre, B: b.cote === 'A' ? b.contre : b.pour }, punitions: [], buts: [], gardienA: b.gardien || b.marqueur, gardienB: b.gardien || b.marqueur };
  if (!b.gardien) continue;
  const rang = [...new Map(b.contre.map(q => [q.id, q])).values()].sort((x, y) => defense(x) - defense(y));
  for (let k = 0; k < 16; k++) { const F = fichesDuBut(f, { ...b, instant: b.instant % 19 + k / 97 }, tous)[0]; if (F.fautif === rang[0].id) faible++; else if (F.fautif === rang.at(-1).id) fort++; }
}
exiger('le plus faible en défense se fait prendre plus souvent que le meilleur, qui se fait prendre aussi', faible > fort * 1.3 && fort > 0, `${faible} fois contre ${fort}`);
const sortes = filmes.reduce((o, x) => { o[x.prise.genre] = (o[x.prise.genre] || 0) + 1; return o; }, {});
exiger('les buts ne se ressemblent pas : au moins six sortes', Object.keys(sortes).length >= 6, JSON.stringify(sortes));
informer('les prises manquées', dire(avec.filter(x => !x.prise).map(x => x.qui), 'aucune'));
verdict();
