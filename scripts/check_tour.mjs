/*
 * LE TOUR D'ÉQUIPE TIENT CE QUE LE DEVIS PROMET (V37, docs/refonte-v37-sur-table-tour-equipe.md).
 *
 * JP, 19 déc. 2026, sur carte : le tour d'équipe à la Blood Bowl, *avec le revirement qui finit le tour*, un contact
 * raté qui le finit aussi, *14 tours* par période, *les soutiens oui*. Le dépôt avait déjà essayé le revirement dur
 * et s'y était cassé deux fois : à la S32, en alternance, il affamait le jeu (1,4 activation par présence) ; à la S36,
 * deux pièces qui coopéraient sans rien risquer faisaient 38 mises en échec par équipe. Ce juge tient les deux bornes
 * et le reste de la promesse, sur le vrai moteur, IA contre IA :
 *
 *   les règles, en scènes posées sans tirage   une pièce ne s'active qu'une fois ; le revirement et le contact raté
 *                                               finissent le tour ; la période compte quatorze tours chacun ; les
 *                                               soutiens et les trois issues du contact
 *   les activations ne s'affament pas           au moins 3,0 par tour d'équipe (la S32 : 1,4 ; le prototype : 3,6)
 *   le contact n'explose pas                     au plus 22 mises en échec tentées par équipe (la main : 18,6 ; la S36 : 38)
 *   le revirement mord                           15 à 40 % des tours coupés (le prototype : 28 %)
 *   l'ouvreur n'a pas d'avantage                 45 à 55 % au camp qui ouvre, chaque paire jouée les côtés échangés
 *   la durée                                     au plus 220 gestes de l'IA d'un camp par match (la main : 181)
 *   la prolongation                              environ 60 % réglées avant les tirs de barrage (la LNH)
 *
 *   node scripts/check_tour.mjs            200 paires, 400 matchs (une minute et demie environ)
 *   PAIRES=40 node scripts/check_tour.mjs  un coup d'œil (les bornes s'impriment sans se juger sous 100 paires)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { autoRoster, registerHiddenRatings, getHiddenRatings } from '../js/sim.js';
import { exiger, borne, informer, verdict } from './verdict.mjs';
import {
  equipeDeTable, nouveauMatch, iaTour, resultatDe, gagnantDuMatch, eqDe, porteur, surLaGlace,
  activer, deplacer, deplacementsDe, finirTour, actives, TOURS_PAR_PERIODE, TOURS_PROLONGATION, MJ_CENTRE, issuesDe, duelEchec, soutiensDe,
  mettreEnEchec, appliquerEchec, passer, appliquerPasse, receveursDe,
} from '../js/table.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// 400 (30 déc. 2026) : sur 200, les prolongations se comptaient sur une vingtaine de matchs, et leur part bougeait de dix points d'un tirage à l'autre.
const PAIRES = Number(process.env.PAIRES ?? 400);

/* ---------- les clubs : ceux de check_table, à pas fixe ---------- */
const clubs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'data', 'seasons')).filter(x => x.endsWith('.json')).sort()) {
  const shard = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'seasons', f), 'utf8'));
  const par = {};
  for (const p of shard.players) (par[p.t] = par[p.t] || []).push(p);
  for (const [t, ps] of Object.entries(par)) {
    if (ps.length < 20) continue;
    const pool = ps.map(p => ({ ...p }));
    pool.forEach(registerHiddenRatings);
    const roster = autoRoster(pool);
    if (Object.keys(roster).length < 20) continue;
    const vals = Object.values(roster).map(p => getHiddenRatings(p).v);
    clubs.push({ nom: `${t} ${shard.season}`, tag: t, roster, force: vals.reduce((a, b) => a + b, 0) / vals.length });
  }
}
clubs.sort((a, b) => b.force - a.force);
const match = (a, b, graine) => nouveauMatch(equipeDeTable(a.nom, a.tag, a.roster, 'A'), equipeDeTable(b.nom, b.tag, b.roster, 'B'), graine);

/* ---------- les règles, en scènes posées sans tirage ---------- */
{
  /*
   * LA PIÈCE RESTE OUVERTE (JP, 21 déc. 2026 : *Elle reste ouverte*). Une pièce patine, une autre patine : la
   * première garde son geste. Puis la seconde agit (`activer(…, true)`, ce que fait tout geste d'action) : la
   * première est fermée, son geste perdu, et elle ne joue plus ce tour-ci. Un toucher de plus ne la rouvre pas.
   */
  const m = match(clubs[3], clubs[40], 'regle-1');
  const cote = m.tour;
  const q = porteur(m) && porteur(m).eq === cote ? porteur(m) : null;
  const [p1, p2] = eqDe(m, cote).pieces.filter(x => x !== q && !x.gardien);
  const v1 = deplacementsDe(m, p1)[0], v2 = deplacementsDe(m, p2)[0];
  activer(m, p1); deplacer(m, p1, v1);
  activer(m, p2); deplacer(m, p2, v2);
  const ouverte = actives(m).includes(p1) && !p1.fait && !p1.agi;
  exiger('une pièce qui a patiné reste ouverte quand une autre patine (son geste lui reste)', ouverte && m.encours.activees === 2,
    `${p1.fait ? 'fermée' : 'ouverte'} · ${m.encours.activees} activées`);
  activer(m, p2, true);
  exiger('une pièce dont une autre a agi est fermée : elle ne joue plus ce tour-ci', p1.fait && !actives(m).includes(p1) && m.encours.activees === 2,
    `${p1.fait ? 'fermée' : 'encore ouverte'} · ${m.encours.activees} activées`);
  activer(m, p2);
  exiger('retoucher une pièce ouverte ne la compte pas deux fois', m.encours.activees === 2, `${m.encours.activees} activées`);
  const avant = m.toursJoues[cote];
  finirTour(m);
  exiger('finir son tour le compte, et l\'autre camp joue', m.toursJoues[cote] === avant + 1 && m.tour !== cote);
}
/*
 * LE CONTACT RATÉ FINIT LE TOUR, jugé dans ses deux cas (JP, V37 : *Oui, il finit le tour*) :
 *   - dans la même période, le compte des tours du camp vaut +1, et la main passe à l'autre club (sauf si ce camp
 *     est en retard de tours : il rouvre la ronde suivante, la règle des tours qui alternent, S39) ;
 *   - au dernier tour de la période (14e, ou 4e en prolongation), la période vaut +1, les deux comptes sont à 0,
 *     la main revient au club qui ouvre les périodes et la période s'ouvre par une mise au jeu au centre.
 * Le second cas était écarté (la scène s'arrêtait au premier match, qui n'en avait pas sur main) : il est jugé.
 * `avant` : le camp, son compte de tours, la période et la prolongation, lus juste avant le raté.
 */
function raterFinitLeTour(avant, m) {
  const { cote, tours, periode, prolongation } = avant, autre = cote === 'A' ? 'B' : 'A';
  if (m.periode === periode) {
    if (m.toursJoues[cote] !== tours + 1) return `même période, compte ${tours} -> ${m.toursJoues[cote]}`;
    if (m.tour === cote && !(m.toursJoues[cote] < m.toursJoues[autre])) return 'même période, la main reste au camp qui a raté';
    return null;
  }
  const quota = prolongation ? TOURS_PROLONGATION : TOURS_PAR_PERIODE;
  if (tours + 1 !== quota) return `la période change au tour ${tours + 1}, pas au dernier (${quota})`;
  if (m.periode !== periode + 1) return `période ${periode} -> ${m.periode}`;
  if (m.toursJoues.A !== 0 || m.toursJoues.B !== 0) return `période neuve, comptes ${m.toursJoues.A}-${m.toursJoues.B}`;
  if (m.tour !== m.premier) return 'période neuve, la main n\'est pas au club qui ouvre';
  const mj = (m.fil || []).find(x => x.genre === 'mj');
  if (!mj || mj.periode !== m.periode || m.pointMJ !== MJ_CENTRE) return 'période neuve sans mise au jeu au centre';
  return null;
}
{
  // Le contact raté finit le tour ; les soutiens comptent ; les trois issues font cent.
  // La scène joue jusqu'à avoir jugé cinq ratés au dernier tour d'une période (TOUT=1 : ses 400 matchs, sans s'arrêter).
  let vu = { rate: false, soutien: false, somme: true, pousse: false, rates: 0, finPeriode: 0, mauvais: [], force: null };
  for (let g = 0; g < 400 && (process.env.TOUT || !(vu.rate && vu.soutien && vu.pousse && vu.finPeriode >= 5)); g++) {
    const m = match(clubs[g % clubs.length], clubs[(g * 7 + 3) % clubs.length], `regle-c${g}`);
    for (let i = 0; i < 200 && !m.fini; i++) {
      const cote = m.tour;
      const frappeur = eqDe(m, cote).pieces.find(x => !x.etourdi && eqDe(m, cote === 'A' ? 'B' : 'A').pieces.some(c => !c.etourdi && Math.max(Math.abs(c.r - x.r), Math.abs(c.c - x.c)) === 1));
      if (!frappeur) { iaTour(m); continue; }
      const cible = eqDe(m, cote === 'A' ? 'B' : 'A').pieces.find(c => !c.etourdi && Math.max(Math.abs(c.r - frappeur.r), Math.abs(c.c - frappeur.c)) === 1);
      const d = duelEchec(m, frappeur, cible);
      const is = issuesDe(d);
      if (Math.abs(is[0] + is[1] + is[2] - 1) > 1e-9) vu.somme = false;
      if (soutiensDe(m, frappeur, cible).pour.length) vu.soutien = true;
      activer(m, frappeur);
      const jet = mettreEnEchec(m, frappeur, cible);
      const avant = { cote, tours: m.toursJoues[cote], periode: m.periode, prolongation: m.prolongation || 0 };
      appliquerEchec(m, frappeur, cible, jet);
      if (jet.issue === 'pousse') vu.pousse = true;
      if (jet.issue === 'rate' && !m.fini) {
        vu.rates++;
        if (m.periode !== avant.periode) {
          vu.finPeriode++;
          // LE JUGE MORD : la même scène, la période laissée telle quelle (ou le compte pas remis à zéro), doit être refusée.
          if (!vu.force) vu.force = [
            raterFinitLeTour(avant, { ...m, periode: avant.periode, toursJoues: { ...m.toursJoues, [cote]: 0 } }),
            raterFinitLeTour(avant, { ...m, toursJoues: { A: avant.tours, B: avant.tours } }),
          ];
        }
        const faute = raterFinitLeTour(avant, m);
        if (faute) vu.mauvais.push(faute);
      }
      if (jet.issue === 'rate') vu.rate = true;
      if (m.tour === cote && !m.fini) iaTour(m);
    }
  }
  exiger('un contact a trois issues, et leurs chances font cent', vu.somme && vu.pousse);
  exiger('un contact raté finit le tour (même période : +1 et la main passe ; dernier tour : période +1, comptes à 0, mise au jeu au centre)',
    vu.rate && vu.finPeriode > 0 && !vu.mauvais.length,
    `${vu.rates} ratés, dont ${vu.finPeriode} au dernier tour d'une période ; ${vu.mauvais.length} faux${vu.mauvais.length ? ' : ' + vu.mauvais[0] : ''}`);
  exiger('un raté au dernier tour qui ne change pas la période est refusé (le juge mord)',
    !!vu.force && vu.force.every(Boolean), vu.force ? vu.force.join(' / ') : 'aucun raté au dernier tour vu');
  exiger('un coéquipier collé à la cible soutient le contact', vu.soutien);
}
{
  // Une passe ratée (un revirement) finit le tour.
  let vu = false, mauvais = 0;
  for (let g = 0; g < 200 && !vu; g++) {
    const m = match(clubs[(g * 5) % clubs.length], clubs[(g * 11 + 1) % clubs.length], `regle-p${g}`);
    for (let i = 0; i < 300 && !m.fini && !vu; i++) {
      const p = porteur(m);
      if (!p || p.gardien || p.eq !== m.tour) { iaTour(m); continue; }
      const cible = receveursDe(m, p).sort((a, b) => Math.max(Math.abs(b.r - p.r), Math.abs(b.c - p.c)) - Math.max(Math.abs(a.r - p.r), Math.abs(a.c - p.c)))[0];
      if (!cible) { iaTour(m); continue; }
      const cote = m.tour, tours = m.toursJoues[cote];
      activer(m, p);
      const jet = passer(m, p, cible);
      appliquerPasse(m, p, cible, jet);
      if (!jet.reussi && porteur(m) && porteur(m).eq !== cote) { vu = true; if (m.tour === cote || m.toursJoues[cote] !== tours + 1) mauvais++; }
      if (m.tour === cote && !m.fini) iaTour(m);
    }
  }
  exiger('une passe interceptée finit le tour', vu && !mauvais, vu ? '' : 'aucune vue');
}

/* ---------- les matchs, IA contre IA ---------- */
const S = { n: 0, buts: 0, tirs: 0, echecs: 0, tours: 0, activations: 0, coupes: 0, gestes: 0, prol: 0, prolReglees: 0, victoiresA: 0, pointages: new Map(), periodes: true };
for (let i = 0; i < PAIRES; i++) {
  const c1 = clubs[(i * 53) % clubs.length], c2 = clubs[(i * 149 + 7) % clubs.length];
  for (const [a, b] of [[c1, c2], [c2, c1]]) {
    const m = match(a, b, `tour${i}`);
    let garde = 0, maxTours = 0;
    while (!m.fini && garde++ < 4000) {
      if (!m.prolongation) maxTours = Math.max(maxTours, m.toursJoues.A, m.toursJoues.B);
      iaTour(m);
    }
    if (maxTours > TOURS_PAR_PERIODE) S.periodes = false;
    const r = resultatDe(m);
    S.n++;
    S.buts += r.gfA + r.gfB; S.tirs += r.A.tirs + r.B.tirs; S.echecs += r.A.echecs + r.B.echecs;
    for (const f of [r.A, r.B]) { S.tours += f.tours; S.activations += f.activations; S.coupes += f.toursCoupes; S.gestes += f.gestes; }
    if (r.prolongation) { S.prol++; if (!r.fusillade) S.prolReglees++; }
    if (gagnantDuMatch(r) === 'A') S.victoiresA++;
    const cle = `${Math.max(r.gfA, r.gfB)}-${Math.min(r.gfA, r.gfB)}`;
    S.pointages.set(cle, (S.pointages.get(cle) || 0) + 1);
  }
}
const e = 2 * S.n;
exiger('une période ne dépasse jamais ses quatorze tours', S.periodes);
const top = [...S.pointages.entries()].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${k} (${Math.round(100 * v / S.n)} %)`).join(', ');
informer('les matchs', `${S.n} (${PAIRES} paires, les côtés échangés)`);
informer('pointages les plus fréquents', top);
const juger = PAIRES >= 100 ? borne : (nom, v, a, b) => informer(nom, `${v.toFixed(2)} (attendu ${a} à ${b} ; ${PAIRES} paires, trop peu pour juger)`);
// TROIS RÉGLAGES, 14 TOURS GARDÉS (JP, 21 déc. 2026, sur carte) : le tir plus tentant pour l'IA, un seul poursuivant, une case
// de plus pour tirer. Avant : 5,5 tirs par équipe ; avec : 7,6 (200 matchs Pro). Le plancher garde ce que JP a demandé.
juger('tirs par équipe par match (avant les trois réglages : 5,5)', S.tirs / e, 7, 12);
juger('buts par équipe par match', S.buts / e, 2.6, 4.2);
juger('activations par tour d\'équipe (la S32 : 1,4)', S.activations / S.tours, 3.0, 5);
juger('mises en échec tentées par équipe (la S36 : 38)', S.echecs / e, 0, 22);
juger('part des tours coupés par un revirement', S.coupes / S.tours, 0.15, 0.40);
juger('part des victoires du camp qui ouvre', S.victoiresA / S.n, 0.45, 0.55);
juger('gestes de l\'IA d\'un camp par match (la main : 181)', S.gestes / e, 0, 220);
informer('prolongations', `${Math.round(100 * S.prol / S.n)} % des matchs ; ${S.prol ? Math.round(100 * S.prolReglees / S.prol) : 0} % réglées avant les tirs de barrage (la LNH : environ 60 %)`);
if (PAIRES >= 100) borne('part des prolongations réglées avant les tirs de barrage', S.prol ? S.prolReglees / S.prol : 0.6, 0.4, 0.8);
verdict('Le tour d\'équipe');
