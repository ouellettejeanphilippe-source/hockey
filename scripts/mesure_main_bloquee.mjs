/*
 * LA MAIN QUI SE BLOQUE (22 déc. 2026 ; JP, 21 déc., après la revue jouée du Rogue bêta : *les hors-moment retournent au paquet* ;
 * la cible : moins de 10 % des arrêts sans carte jouable, le budget 2, 3, 3, 4 et la main à sept au plus gardés). Rien du jeu ne
 * change : chaque règle se pose par la porte de mesure du moteur (scripts/lib/essai_main.mjs), pour les deux clubs.
 *
 * Les soirs sont ceux de scripts/mesure_revue_jouee.mjs (PR #662) : le malin de la bêta joue ses runs, et ses soirs au 5e, au 35e
 * et au 65e match se rejouent au match à cartes avec le paquet de la run ce soir-là, le robot qui lit aux commandes. Les mêmes
 * matchs pour chaque règle. À chaque arrêt de ton club : aucune carte jouable ? deux ou plus (le choix reste un choix) ? la main
 * pleine, sa taille ; les cartes jouées par match ; les victoires, en paires contre la règle d'aujourd'hui. Pour la règle de JP :
 * les cartes renvoyées sous le paquet qui se seraient jouées à l'arrêt suivant.
 *
 *   GRAINES=64 node scripts/mesure_main_bloquee.mjs [base,jp,jpniveau,cible,jusqua3,echange]
 *   CACHE=chemin.json garde les soirs d'un appel à l'autre (les runs prennent l'essentiel du temps).
 */
import fs from 'node:fs';
import { informer, verdict } from './verdict.mjs';
import { jouerLaRun, enLisant, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, noterLeGeste, paquetDuMatch } from '../js/run.js';
import { avancer, REGLE, CARTES, ESSAI } from '../js/combat.js';
import { VARIANTES, poser, jouables, COMPTE, COUVERTURE } from './lib/essai_main.mjs';

const GRAINES = Number(process.env.GRAINES || 64), G0 = Number(process.env.GRAINE0 || 0), CACHE = process.env.CACHE || null;
const NOMS = (process.argv[2] || 'base,jp,jpniveau,cible,jusqua3,echange').split(',');
const pc = (a, b) => `${b ? Math.round((100 * a) / b) : 0} %`, un = x => x.toFixed(1).replace('.', ','), FINI = new Error('fini');

/* ---------- les soirs ---------- */
let soirs;
if (CACHE && fs.existsSync(CACHE)) soirs = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
else {
  soirs = [];
  for (let g = G0; g < G0 + GRAINES; g++) {
    const voulus = [4, 34, 64]; let k = 0;
    try { await jouerLaRun('malin', g, { beta: true, espion: (m, S) => { if (m !== 'soir' || S.R.matchs.length !== voulus[k]) return; soirs.push([g, JSON.parse(JSON.stringify(figer(S))), voulus[k]]); if (++k >= voulus.length) throw FINI; } }); } catch (e) { if (e !== FINI) throw e; }
  }
  if (CACHE) fs.writeFileSync(CACHE, JSON.stringify(soirs));
}

/* ---------- un match, une règle ---------- */
function rejouer(R0, cle, nom) {
  poser(nom);
  const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0)));
  if (!entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {})) return null;
  const choisir = enLisant(cle);
  const r = { n: 0, vides: 0, deux: 0, pleines: 0, main: 0, jouees: 0, raisons: {}, renvoyees: 0, renvJouables: 0, sansRien: 0, sansBase: 0, genres: {} };
  // Les cartes que la règle de JP vient de renvoyer : à l'arrêt suivant, se seraient-elles jouées ? (une lecture, puis on les retire)
  let renvoyees = [];
  const arretDeLaRegle = ESSAI.arret, apresDeLaRegle = ESSAI.apres;
  ESSAI.arret = (M_, x, refaire) => {
    const h = M_.humain;
    if (arretDeLaRegle) arretDeLaRegle(M_, x, refaire);
    // LE PLAFOND DE TOUTE RÈGLE DE PIGE : à un arrêt sans carte jouable, une carte du paquet entier (main, pioche, défausse) s'y jouerait-elle ?
    if (!jouables(x, h).size) {
      const Sx = M_[h], avant = Sx.main;
      Sx.main = [...avant, ...Sx.pioche, ...Sx.defausse]; refaire(h);
      if (!jouables(x, h).size) { r.sansRien++; x.sansRien = true; }
      Sx.main = avant; refaire(h);
    }
    if (renvoyees.length) {
      const Sx = M_[h], avant = Sx.main.slice();
      Sx.main.push(...renvoyees); refaire(h);
      const ici = jouables(x, h); r.renvoyees += renvoyees.length; r.renvJouables += renvoyees.filter(k => ici.has(k.id)).length;
      Sx.main = avant; refaire(h); renvoyees = [];
    }
  };
  ESSAI.apres = apresDeLaRegle ? (M_, x) => { const h = M_.humain, avant = new Set(M_[h].main); apresDeLaRegle(M_, x); renvoyees = [...avant].filter(k => !M_[h].main.includes(k)); } : null;
  const M = matchACartes(S), h = M.humain;
  for (let k = 0; !M.fini && k < 300; k++) {
    const x = M.attente, m = x.m[h], ids = new Set(m.options.filter(o => o.sorte === 'carte').map(o => o.carte.id)), Sx = M[h];
    r.n++; r.main += Sx.main.length;
    if (!ids.size) r.vides++; if (ids.size >= 2) r.deux++;
    if (!ids.size && !m.options.some(o => o.sorte === 'base')) r.sansBase++;
    { const g = x.genres[h], q = (r.genres[g] = r.genres[g] || { n: 0, vides: 0, rien: 0 }); q.n++; if (!ids.size) q.vides++; if (x.sansRien) q.rien++; }
    if (REGLE.MAIN_MAX > 0 && Sx.main.length >= REGLE.MAIN_MAX) r.pleines++;
    for (const y of m.main || []) { const q = `${x.genres[h]} · ${y.carte.cle} · ${String(y.raison).replace(/ :.*$/, '')}`; if (!ids.size) r.raisons[q] = (r.raisons[q] || 0) + 1; }
    const v = choisir(M, k);
    // Le robot rend une clé, ou une liste (plusieurs cartes dans le budget de l'arrêt).
    for (const cle of [v].flat()) { const o = m.options.find(y => y.cle === cle); if (o && o.sorte === 'carte') r.jouees++; }
    noterLeGeste(S, M, { carte: v });
    avancer(M, v);
  }
  ESSAI.arret = null; ESSAI.apres = null;
  return { ...r, gagne: M.vainqueur === h };
}

/* ---------- toutes les règles, les mêmes matchs ---------- */
const res = {};
for (const nom of NOMS) {
  COMPTE.renvoyees = 0; COMPTE.pigees = 0; COMPTE.defaussees = 0; COMPTE.ajoutees = 0;
  res[nom] = soirs.map(([g, R0], i) => rejouer(R0, `revue:${g}:${i}`, nom));
  res[nom].compte = { ...COMPTE };
}
const T = l => {
  const ok = l.filter(Boolean), s = k => ok.reduce((a, x) => a + x[k], 0);
  return { m: ok.length, n: s('n'), vides: s('vides'), deux: s('deux'), pleines: s('pleines'), main: s('main'), jouees: s('jouees'), g: ok.filter(x => x.gagne).length, renvoyees: s('renvoyees'), renvJouables: s('renvJouables'), sansRien: s('sansRien'), sansBase: s('sansBase') };
};
if (NOMS.some(n => /couvre/.test(n))) informer('La carte qui couvre chaque moment', Object.entries(COUVERTURE).map(([g, k]) => g + ' ' + k).join(' · '));
informer('Les matchs', `${soirs.length} soirs (${GRAINES} graines, aux 5e, 35e et 65e matchs) ; main à ${REGLE.MAIN_MAX} au plus, pige ${REGLE.PIGE} plus le budget`);
for (const nom of NOMS) {
  const t = T(res[nom]);
  const paires = nom === 'base' || !res.base ? '' : (() => { let p = 0, q = 0; res[nom].forEach((x, i) => { const a = res.base[i]; if (!x || !a) return; if (x.gagne && !a.gagne) p++; if (a.gagne && !x.gagne) q++; }); return ` · en paires ${p} gagnées de plus, ${q} de moins`; })();
  informer(nom, `${t.m} matchs, ${t.n} arrêts · sans carte jouable ${pc(t.vides, t.n)} (dont aucune carte du paquet entier ne s'y joue : ${pc(t.sansRien, t.n)} ; ni carte ni option de base : ${pc(t.sansBase, t.n)}) · deux ou plus ${pc(t.deux, t.n)} · main pleine ${pc(t.pleines, t.n)} · main moyenne ${un(t.main / Math.max(1, t.n))} · cartes jouées par match ${un(t.jouees / Math.max(1, t.m))} · victoires ${pc(t.g, t.m)}${paires}`
    + (t.renvoyees ? ` · renvoyées sous le paquet ${un(res[nom].compte.renvoyees / Math.max(1, t.m))} par match (deux clubs), dont ${pc(t.renvJouables, t.renvoyees)} se seraient jouées à l'arrêt suivant` : '')
    + (res[nom].compte.pigees ? ` · pigées de plus ${un(res[nom].compte.pigees / Math.max(1, t.m))} par match, défaussées ${un(res[nom].compte.defaussees / Math.max(1, t.m))} (deux clubs)` : '')
    + (res[nom].compte.ajoutees ? ` · cartes ajoutées au paquet ${un(res[nom].compte.ajoutees / Math.max(1, t.m) / 2)} par club et par match` : ''));
}
for (const nom of NOMS) {
  const r = {}; for (const x of res[nom].filter(Boolean)) for (const [k, v] of Object.entries(x.raisons)) r[k] = (r[k] || 0) + v;
  const tot = Object.values(r).reduce((a, b) => a + b, 0);
  informer(`Aux arrêts sans carte (${nom}) : le moment, la carte de ta main, sa raison`, Object.entries(r).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${pc(v, tot)}`).join(' · '));
}
for (const nom of NOMS) {
  const G = {}; for (const x of res[nom].filter(Boolean)) for (const [g, q] of Object.entries(x.genres)) { const t = (G[g] = G[g] || { n: 0, vides: 0, rien: 0 }); t.n += q.n; t.vides += q.vides; t.rien += q.rien; }
  const N = Object.values(G).reduce((a, q) => a + q.n, 0);
  informer(`Par moment (${nom}) : sa part des arrêts, sans carte jouable, sans carte au paquet entier`, Object.entries(G).sort((a, b) => b[1].vides - a[1].vides).map(([g, q]) => `${g} ${pc(q.n, N)} : ${pc(q.vides, q.n)}, ${pc(q.rien, q.n)}`).join(' · '));
}
verdict();
