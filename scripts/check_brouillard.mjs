/*
 * LE BROUILLARD (V35, tranche 2c, docs/refonte-v35-paquet.md § 3.9 ; JP, 13 déc. 2026 : *eux en fourchette, toi en clair*).
 * Sans navigateur : le robot bâtisseur joue une run bêta (scripts/lib/run_robot.mjs) ; ses premiers soirs se rejouent au
 * match à cartes, au hasard de leur graine.
 *
 *   une fourchette contient toujours le vrai chiffre, a sa largeur (`BROUILLARD.LARGEUR`, `CONNU` pour un club déjà
 *   affronté) et ne bouge pas du match ; tes chiffres à toi n'en ont jamais ;
 *   le brouillard ne change rien au match : les mêmes gestes, sans lui, donnent le même pointage et les mêmes dés ;
 *   chaque levier lève ce qu'il dit, et rien d'autre : Le vidéo (le trio qu'ils envoient), L'éclaireur et L'Aigle (leur
 *   gardien), La Tortue (leur attaque), Le Contremaître (leurs 3e et 4e trios), « Le coach des chiffres » et ton rival
 *   déjà affronté (tout).
 *
 *   node scripts/check_brouillard.mjs          # SOIRS=10, GRAINE=7
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, auHasard, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, noterLeGeste } from '../js/run.js';
import { avancer, fourchette, BROUILLARD, nomCourt } from '../js/combat.js';

const SOIRS = Number(process.env.SOIRS || 10), GRAINE = Number(process.env.GRAINE || 7), ASSEZ = new Error('assez de soirs');
const gardes = [];
try { await jouerLaRun('malin', GRAINE, { beta: true, espion: (m, S) => { if (m !== 'soir') return; gardes.push(JSON.parse(JSON.stringify(figer(S)))); if (gardes.length >= SOIRS) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }

const fautes = { dedans: [], fixe: [], miens: [], pareil: [], leviers: [] };
let lues = 0, floues = 0, connus = 0;
const jouer = (R0, n, sans) => {
  const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0))), choisir = auHasard(`flou:${GRAINE}:${n}`);
  entamerLeMatch(S, []);
  const M = matchACartes(S);
  if (sans) M.brouillard = null;
  return { S, M, choisir };
};
gardes.forEach((R0, n) => {
  const { S, M, choisir } = jouer(R0, n, false), vues = new Map(), h = M.humain, miens = new Set([...M[h].U.F.flat(), ...M[h].U.D.flat(), M[h].G].map(nomCourt));
  const w = M.brouillard.connu ? BROUILLARD.CONNU : BROUILLARD.LARGEUR;
  if (M.brouillard.connu) connus++;
  // Les leviers, sur ce match : chacun lève ce qu'il dit, et rien d'autre.
  const B0 = { ...M.brouillard }, C0 = { ...M[h].ceinture }, lit = (o) => fourchette(M, 12, 'essai', o);
  const essai = (mot, poser, clair, flou) => { M.brouillard = { ...B0, connu: 0, coach: null }; M[h].ceinture = { ...C0, video: 0, eclaireur: 0 }; M[h].clair = false; poser(); if (clair.some(o => lit(o)) || flou.some(o => !lit(o))) fautes.leviers.push(mot); };
  const G = { sorte: 'gardien' }, A = { sorte: 'attaque' }, E = { envoi: true, rang: 0 }, BAS = { rang: 2 }, D = {};
  essai('rien ne lève rien', () => {}, [], [G, A, E, BAS, D]);
  essai('Le vidéo', () => { M[h].ceinture.video = 1; }, [E], [G, A, BAS, D]);
  essai('L\'éclaireur', () => { M[h].ceinture.eclaireur = 1; }, [G], [A, E, BAS, D]);
  essai('L\'Aigle', () => { M.brouillard.coach = 'rapaces'; }, [G], [A, E, BAS, D]);
  essai('La Tortue', () => { M.brouillard.coach = 'tortue'; }, [A], [G, E, BAS, D]);
  essai('Le Contremaître', () => { M.brouillard.coach = 'profondeur'; }, [BAS], [G, A, E, D]);
  essai('Le coach des chiffres', () => { M[h].clair = true; }, [G, A, E, BAS, D], []);
  essai('ton rival déjà affronté', () => { M.brouillard.connu = 2; }, [G, A, E, BAS, D], []);
  M.brouillard = B0; M[h].ceinture = C0; M[h].clair = false;
  const gestes = [];
  for (let k = 0; !M.fini && k < 300; k++) {
    for (const o of M.attente.m[h].options) for (const l of o.lecture || []) {
      lues++;
      const qui = String(l[0]).split(' · ')[0];
      if (!l[2]) continue;
      floues++;
      if (miens.has(qui) || /^(ton|ta|tes) /.test(l[0])) fautes.miens.push(l[0]);
      if (!(l[2][0] <= Math.round(l[1]) && Math.round(l[1]) <= l[2][1]) || l[2][1] - l[2][0] !== w - 1) fautes.dedans.push(`${l[0]} : ${l[1]} dans ${l[2].join(' à ')}`);
      // La même valeur du même mot garde sa fourchette ; une valeur qui a bougé (un blessé, un trio brassé) peut la déplacer.
      const cle = `${l[0]}=${Math.round(l[1])}`, avant = vues.get(cle);
      if (avant && avant !== l[2].join()) fautes.fixe.push(`${l[0]} : ${avant} puis ${l[2].join()}`);
      vues.set(cle, l[2].join());
    }
    const v = choisir(M, k); gestes.push(v); noterLeGeste(S, M, { carte: v }); avancer(M, v);
  }
  // Le même match sans brouillard : les mêmes gestes, le même pointage, les mêmes dés.
  const T = jouer(R0, n, true);
  for (const v of gestes) { if (T.M.fini) break; avancer(T.M, v); }
  if (JSON.stringify([M.pointage, M.des.length, M.horloge]) !== JSON.stringify([T.M.pointage, T.M.des.length, T.M.horloge])) fautes.pareil.push(`soir ${n}`);
});
const dit = k => [...new Set(fautes[k])].slice(0, 4).join(' ; ');
exiger('une fourchette contient le vrai chiffre et a sa largeur', fautes.dedans.length === 0 && floues > 0, dit('dedans') || `${floues} fourchettes sur ${lues} lectures ; ${connus} soir(s) contre un club déjà vu`);
exiger('une fourchette ne bouge pas du match', fautes.fixe.length === 0, dit('fixe'));
exiger('tes chiffres à toi se lisent en clair', fautes.miens.length === 0, dit('miens'));
exiger('le brouillard ne change rien au match : sans lui, le même pointage et les mêmes dés', fautes.pareil.length === 0, dit('pareil') || `${gardes.length} soirs rejoués`);
exiger('chaque levier lève ce qu\'il dit, et rien d\'autre', fautes.leviers.length === 0, dit('leviers') || 'le vidéo, l\'éclaireur, trois entraîneurs, la carte, le rival');
informer('la mesure', `${gardes.length} soirs de la graine ${GRAINE}`);
verdict();
