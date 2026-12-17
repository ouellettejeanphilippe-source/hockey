/*
 * L'ARRÊT DU MATCH À CARTES : QUI SAUTE, ET L'ÉLAN (V35 ; JP, 15 déc. 2026, sur cartes : *tu choisis qui saute* ; le momentum,
 * *les deux* : il fait lancer plus et, plein, il paie un point de budget).
 *
 *   QUI SAUTE   à un arrêt à forces égales, le trio nommé prend la mise en jeu, à tout coup ; la carte de badge offerte est
 *               portée par quelqu'un de l'unité nommée ; ne rien nommer ne déplace aucun dé (le même match, au but près).
 *   L'ÉLAN      une jauge de −100 à 100 qui perd la moitié de ce qu'elle vaut à chaque demi-vie ; un but la pousse vers celui
 *               qui marque ; pleine, elle paie un point de budget au prochain arrêt, puis retombe à zéro.
 *
 * Sans navigateur : le robot bâtisseur joue une run bêta, ses premiers soirs se rejouent au match à cartes.
 *
 *   node scripts/check_arret.mjs          # SOIRS=8, GRAINE=7 ; une vingtaine de secondes
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, enLisant, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, paquetDuMatch } from '../js/run.js';
import { avancer, sauterAuMatch, elanDe, ELAN, REGLE } from '../js/combat.js';

const SOIRS = Number(process.env.SOIRS || 8), GRAINE = Number(process.env.GRAINE || 7), ASSEZ = new Error('assez de soirs');
const gardes = [];
try { await jouerLaRun('malin', GRAINE, { beta: true, espion: (m, S) => { if (m !== 'soir') return; gardes.push(JSON.parse(JSON.stringify(figer(S)))); if (gardes.length >= SOIRS) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }
const ouvrir = R0 => { const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0))); entamerLeMatch(S, paquetDuMatch(S.R, null)); return matchACartes(S); };
const empreinte = M => `${M.pointage.A}-${M.pointage.B}|${M.journal.lancers.length}|${M.des.length}|${M.arrets.length}`;

/* ---------- qui saute ---------- */
let nommes = 0, partis = 0, hors = 0, refaites = 0, refus = 0;
const pareils = [];
gardes.forEach((R0, n) => {
  // Le même soir deux fois par le même robot : rien de nommé, le match est le même.
  const [a, b] = [0, 1].map(() => { const M = ouvrir(R0), lire = enLisant(`arret:${n}`); for (let k = 0; !M.fini && k < 300; k++) avancer(M, lire(M)); return empreinte(M); });
  pareils.push(a === b);
  const M = ouvrir(R0), h = M.humain, lire = enLisant(`arret:${n}`);
  for (let k = 0; !M.fini && k < 300; k++) {
    const u = k % 4, avant = M.attente.m[h].options.map(o => `${o.cle}${o.forte ? '*' : ''}`).join();
    const fait = sauterAuMatch(M, 'F', u);
    if (M.mineure) { if (fait) refus++; avancer(M, lire(M)); continue; }
    if (!fait) { avancer(M, lire(M)); continue; }
    const m = M.attente.m[h];
    if (m.toi.trio !== u) refus++;
    if (m.options.map(o => `${o.cle}${o.forte ? '*' : ''}`).join() !== avant) refaites++;
    // Une carte de badge offerte est portée par un attaquant du trio nommé, ou par un défenseur (la paire n'est pas nommée ici).
    for (const o of m.options) if (o.sorte === 'carte' && o.porteur && o.unite && o.unite.g === 'F' && o.unite.u !== u) hors++;
    const np = M.presences.length;
    avancer(M, 'coach');
    nommes++;
    const P = M.presences.slice(np).find(x => x[h] && x[h].sit === 'FE');
    if (P && P[h].u === u) partis++;
  }
});
exiger('sans rien nommer, le même soir se rejoue pareil', pareils.every(Boolean), `${pareils.filter(Boolean).length} soirs sur ${pareils.length}`);
exiger('le trio nommé prend la mise en jeu', nommes > 20 && partis === nommes, `${partis} fois sur ${nommes}`);
exiger('nommer un trio pendant une punition ne fait rien, et l\'arrêt dit le trio nommé', refus === 0, `${refus} écarts`);
exiger('une carte de badge offerte est portée par le trio nommé', hors === 0, `${hors} portées d'ailleurs`);
informer('arrêts où nommer un trio a changé les cartes offertes', `${refaites} sur ${nommes}`);

/* ---------- l'élan ---------- */
let bornes = true, versLeMarqueur = true, buts = 0, pleins = 0, payes = 0, retombes = 0;
gardes.forEach((R0, n) => {
  const M = ouvrir(R0), lire = enLisant(`elan:${n}`);
  let du = { A: false, B: false };
  for (let k = 0; !M.fini && k < 300; k++) {
    for (const c of ['A', 'B']) {
      if (M[c].elanPlein && !du[c]) { pleins++; du[c] = true; }
      if (du[c] && M.attente.m[c].budget === REGLE.BUDGET + 1) payes++;
    }
    const avant = { ...du };
    avancer(M, lire(M));
    for (const c of ['A', 'B']) if (avant[c] && !M[c].elanPlein) { du[c] = false; if (M.elans.some(e => e.v === 0)) retombes++; }
  }
  for (const e of M.elans) if (!(Math.abs(e.v) <= 100)) bornes = false;
  for (const b of M.journal.buts) { buts++; const i = M.elans.findIndex(e => e.t === b.instant); if (i < 0) continue; const d = M.elans[i].v - (i ? M.elans[i - 1].v * Math.pow(0.5, (M.elans[i].t - M.elans[i - 1].t) / ELAN.DEMI_VIE) : 0); if ((b.cote === 'A' ? d : -d) < -1e-9) versLeMarqueur = false; }
});
const M0 = { elans: [{ t: 10, v: 80 }], horloge: 10 };
exiger('l\'élan perd la moitié de ce qu\'il vaut à chaque demi-vie', Math.abs(elanDe(M0, 10 + ELAN.DEMI_VIE) - 40) < 1e-9 && elanDe(M0, 5) === 0, `${elanDe(M0, 10 + ELAN.DEMI_VIE)} après ${ELAN.DEMI_VIE} min`);
exiger('la jauge reste entre −100 et 100', bornes);
exiger('un but pousse l\'élan vers le club qui marque', buts > 10 && versLeMarqueur, `${buts} buts`);
exiger('plein, l\'élan paie un point de budget au prochain arrêt, puis retombe', pleins === 0 || (payes >= pleins && retombes >= pleins), `${pleins} fois plein, ${payes} payé, ${retombes} retombé`);
informer('jauges pleines', `${pleins} en ${gardes.length} soirs`);
verdict();
