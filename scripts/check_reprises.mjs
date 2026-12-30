/*
 * LES BUTS DU ROGUE EN REPRISE (js/reprises.js, js/mise-en-scene.js ; JP, 30 déc. 2026 : *je veux pas que sur glace ait aucun impact sur la
 * simulation* ; *si joueur cause but par mauvais positionnement, erreur, etc, je veux le voir* ; *un but peut aussi être dû à un joueur qui va
 * le chercher*). Sans navigateur : les premiers matchs de deux runs de robot (scripts/lib/run_robot.mjs), une avec les cartes, une sans.
 *
 *   AUCUN EFFET   la même run, tournée ou pas, donne les mêmes buts et les mêmes pointages ; la feuille ne bouge pas ;
 *   LE BON BUT    chaque prise, rejouée à une autre cadence d'écran, donne le bon marqueur et les bonnes passes ;
 *   LES BONS      ceux de la feuille sont sur la glace, au bon nombre, le marqueur et ses passeurs compris ;
 *   LES RÈGLES    aucun hors-jeu, ni sifflé ni différé ; la bleue est relue ici, sans le moteur (JP : *ça doit respecter les règles, genre offside*) ;
 *   LA PHRASE     la prise montre ce que le sommaire a écrit (JP : *tu dois refaire ce qui est dans le texte du sommaire*) : le tir, la feinte, le
 *                 retour, l'endroit, relus dans la reprise ; le direct dit la même phrase ; CHAQUE phrase de la banque se tourne ;
 *   LA FAUTE      tombe plus souvent sur les faibles en défense, et des buts se marquent sans que personne soit en faute ;
 *   PRESQUE TOUS  les buts ont leur prise ; les tirs de barrage, jamais.
 *
 *   node scripts/check_reprises.mjs      # MATCHS=3 par run ; GRAINES=7,8
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun } from './lib/run_robot.mjs';
import { shard } from './lib/shards.mjs';
import { ficheDuBut } from '../js/reprises.js';
import { filmer, roles, MOTS } from '../js/mise-en-scene.js';
import { avancer, degeler, BLEUE, LIGNE_BUT, POINT } from '../js/physique.js';
import { gesteDuBut, profil, recitDeBut, tempsRestant, GESTES } from '../js/recit.js';
import { commentateur } from '../js/commentaire.js';
import { nomCourt } from '../js/util.js';
import { lireLeJoueur } from '../js/cotes-sur-100.js';

const MATCHS = Number(process.env.MATCHS || 3), GRAINES = (process.env.GRAINES || '7,8').split(',').map(Number), ASSEZ = {};
const tous = p => shard(p.s).players, defense = p => lireLeJoueur(p, tous(p)).defense, dire = (l, bon) => l.slice(0, 4).join(' ; ') || bon;
const enTexte = f => JSON.stringify(f.buts.map(b => [b.cote, b.instant, b.marqueur.id, b.passeurs.map(p => p.id), b.gardien?.id, b.pour?.map(p => p.id), b.contre?.map(p => p.id)])) + JSON.stringify([f.tirs, f.punitions.map(p => [p.instant, p.joueur?.id])]);

const buts = [], derives = [], touches = [], modeles = new Map();
for (const [i, graine] of GRAINES.entries()) {
  const jouer = async voir => {
    const l = [];
    try { await jouerLaRun('malin', graine, { beta: i === 0, espion: (m, S, r) => { if (m !== 'match') return; voir?.(r.feuille); l.push(enTexte(r.feuille)); if (l.length >= MATCHS) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }
    return l;
  };
  const temoin = await jouer(), tournee = await jouer(f => {
    const avant = enTexte(f);
    for (const b of f.buts) {
      const F = ficheDuBut(f, b, tous), prise = F && filmer(F);
      buts.push({ b, F, rates: prise?.rates, prise: prise?.debut ? prise : null, qui: `${b.marqueur.n} à ${b.instant.toFixed(1)}` });
      if (F && !b.an && !b.dn && !modeles.has(profil(b.marqueur))) modeles.set(profil(b.marqueur), [f, b]);
    }
    if (enTexte(f) !== avant) touches.push(graine);
  });
  temoin.forEach((x, k) => { if (x !== tournee[k]) derives.push(`graine ${graine}, match ${k + 1}`); });
}
exiger('la même run, ses buts tournés ou pas, donne les mêmes matchs', !derives.length, dire(derives, `${GRAINES.length * MATCHS} matchs`));
exiger('la feuille sort du tournage comme elle y est entrée', !touches.length, dire(touches, `${buts.length} buts`));

/* Une prise rejouée à 144 images par seconde, et ce qu'on y voit, sans rien demander à ceux qui l'ont tournée. */
function revoir({ b, F, prise, qui }) {
  const etat = degeler(prise.debut, roles), id = p => `${b.cote}:${p.id}`, a = etat.equipes[b.cote].attaque, vu = {}, non = [];
  const la = new Set(etat.patineurs.filter(s => s.surGlace).map(s => s.id)), bon = [[b.cote, F.pour.length], [b.cote === 'A' ? 'B' : 'A', F.contre.length]];
  if (![b.marqueur, ...b.passeurs].every(p => la.has(id(p))) || bon.some(([c, n]) => [...la].filter(x => x[0] === c).length !== n) || (b.an && F.contre.length !== 4) || (b.dn && F.pour.length !== 4)) absents.push(qui);
  let but = null, tir = null, avantX = etat.rondelle.x * a, z = 0;
  while (!but && etat.t < 14) {
    z = etat.rondelle.z;
    for (const x of avancer(etat, {}, 1 / 144)) {
      if (x.type === 'but') but = x; else if (!but) vu[x.type] = etat.t;
      if (x.type === 'tir' && x.qui === id(b.marqueur)) { const s = etat.patineurs.find(p => p.id === x.qui); tir = { ...x, u: LIGNE_BUT - s.x * a, v: s.y * a }; }
    }
    const x = etat.rondelle.x * a;
    if (vu.horsjeu || vu.horsjeuDiffere || (avantX <= BLEUE && x > BLEUE && etat.patineurs.some(s => s.surGlace && s.equipe === b.cote && s.id !== etat.rondelle.porteur && s.x * a > BLEUE + 0.3))) horsJeu.push(qui);
    avantX = x;
  }
  // l'horloge du but est celle de la feuille, à la seconde
  const heure = Math.ceil(Math.max(0, etat.match.reste) * (b.instant >= 60 && !etat.match.series ? 300 / etat.match.dureeOT : 1200 / etat.match.duree)), feuille = tempsRestant(b.instant, etat.match.series).split(':').reduce((m, x) => m * 60 + Number(x), 0);
  if (heure !== Math.max(1, feuille)) heures.push(`${qui} : ${heure} s pour ${feuille}`);
  if (!but || but.equipe !== b.cote || but.qui !== id(b.marqueur) || but.aides.join() !== b.passeurs.map(id).join()) faux.push(qui);
  // la phrase, relue mot à mot dans ce qui vient de passer
  const t = recitDeBut(b), dit = (re, ok) => { if (re.test(t) && !ok) non.push(re.source); };
  if (b.instant < 60) {
    dit(/frappé|boulet|canonne/, tir && (tir.uneTemps || tir.charge >= 0.45)); dit(/poignet/, tir && !tir.uneTemps && tir.charge < 0.45); dit(/revers\b(?!ement)/, tir?.revers); dit(/réception/, tir?.uneTemps);
    dit(/feinte/, vu.feinte != null); dit(/retour|acharne/, vu.arret != null); dit(/dévier|ricoche/, vu.deviation != null); dit(/lucarne|barre horizontale|dans le haut/, z > 0.75); dit(/tir bas|glisse la rondelle sous/, z < 0.6);
    dit(/cercle/, tir && Math.hypot(tir.u - (LIGNE_BUT - POINT.x), Math.abs(tir.v) - POINT.y) < POINT.r + 0.2); dit(/gauche/, tir?.v < 0); dit(/à la pointe|de la pointe|de la ligne bleue|entrée de zone/, tir?.u > 10.8); dit(/bout portant/, tir?.u < 4.2); dit(/circulation|forêt/, tir?.ecran);
  }
  if (non.length) menteurs.push(`${t} (${non.join(', ')})`);
}
const faux = [], absents = [], menteurs = [], heures = [], horsJeu = [], filmes = buts.filter(x => x.prise);
for (const x of filmes) revoir(x);
exiger('chaque prise, rejouée à 144 images par seconde, donne le bon marqueur et les bonnes passes', filmes.length > 0 && !faux.length, dire(faux, `${filmes.length} prises`));
exiger('ceux de la feuille sont sur la glace, au bon nombre', !absents.length, dire(absents, `${filmes.filter(x => x.b.an).length} avantages, ${filmes.filter(x => x.b.dn).length} désavantages`));

/* CHAQUE PHRASE DE LA BANQUE, sur le premier but de chaque sorte de marqueur : l'instant change, la phrase avec. */
const inconnus = new Set(), phrases = [], ditAutrement = [], com = commentateur('reprises');
for (const [style, [f, b]] of modeles) {
  const autres = [...new Map(b.pour.filter(p => p.id !== b.marqueur.id).map(p => [p.id, p])).values()], restent = new Set(GESTES[style]);
  for (let k = 0; k < 4000 && restent.size; k++) {
    const x = { ...b, instant: (k * 0.0397) % 59 + 0.3, passeurs: autres.slice(0, (k + restent.size) % 3) }, G = gesteDuBut(x);
    for (const m of G.preuves) if (m && !MOTS.has(m)) inconnus.add(m);
    if (!restent.delete(G.geste)) continue;
    const F = ficheDuBut(f, x, tous), prise = filmer(F), y = { b: x, F, rates: prise.rates, prise: prise.debut ? prise : null, qui: recitDeBut(x) };
    phrases.push(y); if (y.prise) revoir(y);
    const direct = com.but({ but: x, m: nomCourt(x.marqueur.n), g: nomCourt(x.gardien.n), eq: 'A', autre: 'B', pour: 1, contre: 0, nMatch: 1 });
    if (!direct.includes(recitDeBut(x))) ditAutrement.push(`${recitDeBut(x)} / ${direct}`);
  }
}
const ratees = phrases.filter(x => !x.prise).map(x => x.qui);
exiger('chaque preuve qu\'une phrase demande est connue du tournage', !inconnus.size, dire([...inconnus], `${MOTS.size} mots`));
exiger('chaque phrase du sommaire se tourne', phrases.length >= 10 * modeles.size && ratees.length <= phrases.length * 0.05, `${phrases.length - ratees.length} sur ${phrases.length}, ${modeles.size} sortes de marqueurs ; ${dire(ratees, 'aucune manquée')}`);
exiger('la reprise montre ce que le sommaire a écrit', !menteurs.length && !faux.length, dire([...menteurs, ...faux], `${filmes.length + phrases.length - ratees.length} reprises relues`));
exiger('aucun hors-jeu dans une reprise', !horsJeu.length, dire(horsJeu, 'la bleue relue à chaque entrée'));
exiger('la rondelle entre à l\'heure de la feuille', !heures.length, dire(heures, 'à la seconde'));
exiger('le direct dit la même phrase que le sommaire', !ditAutrement.length, dire(ditAutrement, `${phrases.length} phrases`));

const avec = buts.filter(x => x.F), part = filmes.length / avec.length;
exiger('presque tous les buts ont leur prise', part >= 0.95, `${filmes.length} sur ${avec.length}`);
const p = filmes.filter(x => x.F.faute).length / filmes.length;
exiger('la faute et le beau jeu se partagent les buts', p > 0.15 && p < 0.7, `${Math.round(100 * p)} % de fautes`);
// La faute, sur beaucoup de tirages : le même but, d'autres instants (la fiche seule, rien à tourner)
let faible = 0, fort = 0;
for (const { b } of avec) {
  if (!b.pour || !b.contre || b.an || b.dn) continue;
  const f = { alignes: { A: b.cote === 'A' ? b.pour : b.contre, B: b.cote === 'A' ? b.contre : b.pour }, punitions: [], buts: [], gardienA: b.gardien || b.marqueur, gardienB: b.gardien || b.marqueur };
  if (!b.gardien) continue;
  const rang = [...new Map(b.contre.map(q => [q.id, q])).values()].sort((x, y) => defense(x) - defense(y));
  for (let k = 0; k < 16; k++) { const F = ficheDuBut(f, { ...b, instant: b.instant % 19 + k / 97 }, tous); if (F.fautif === rang[0].id) faible++; else if (F.fautif === rang.at(-1).id) fort++; }
}
exiger('le plus faible en défense se fait prendre plus souvent que le meilleur, qui se fait prendre aussi', faible > fort * 1.3 && fort > 0, `${faible} fois contre ${fort}`);
for (const x of [...buts, ...phrases].filter(x => x.F && !x.prise)) informer('prise manquée', `${x.qui} [${x.F.preuves.join(' ')}] ${Object.entries(x.rates).sort((a, b) => b[1] - a[1]).slice(0, 5).map(r => r.join(' ')).join(', ')}`);
verdict();
