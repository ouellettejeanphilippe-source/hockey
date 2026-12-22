/*
 * LA LONGUEUR D'UNE PÉRIODE APPARTIENT AU MATCH (JP, 22 déc. 2026, sur carte : *Une période plus longue*, puis *24 tours*).
 *
 *   l'Éclair                une période de 24 tours : le quota, le gardien retiré au dernier tour, la fin de la période
 *   le Complet              trois périodes de 14 tours, comme avant
 *   les mots                les règles et l'option disent les vraies longueurs, lues des constantes du moteur
 *   un tournoi d'avant      sa sauvegarde n'a pas de longueur : il finit à 14, et ses matchs passés se rejouent pareil
 *   un tournoi neuf         l'Éclair garde ses 24 tours d'une reprise à l'autre
 *
 * Le moteur sans le navigateur, une trentaine de secondes.
 *   node scripts/check_longueur.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { autoRoster, registerHiddenRatings } from '../js/sim.js';
import { exiger, informer, verdict } from './verdict.mjs';
import * as T from '../js/table.js';
import { nouveauTournoi, etatDuTournoi, relireTournoi } from '../js/tournoi.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { PERIODES, PERIODES_ECLAIR, TOURS_PAR_PERIODE, TOURS_PROLONGATION } = T;
const TOURS_ECLAIR = T.TOURS_ECLAIR ?? null;   // absent avant les 24 tours : le juge rougit au lieu de planter

/* ---------- des clubs, à pas fixe ---------- */
const clubs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'data', 'seasons')).filter(x => x.endsWith('.json')).sort()) {
  const shard = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'seasons', f), 'utf8'));
  const par = {};
  for (const p of shard.players) (par[p.t] = par[p.t] || []).push(p);
  for (const [t, ps] of Object.entries(par)) {
    if (ps.length < 20) continue;
    const pool = ps.map(p => ({ ...p })); pool.forEach(registerHiddenRatings);
    const roster = autoRoster(pool);
    if (Object.keys(roster).length >= 20) clubs.push({ nom: `${t} ${shard.season}`, tag: t, roster });
  }
}
const eq = (c, cote) => T.equipeDeTable(c.nom, c.tag, c.roster, cote);

/* ---------- l'Éclair et le Complet : des matchs entiers, IA contre IA ---------- */
function jouer(periodes, n) {
  const S = { n: 0, maxTours: 0, pleins: 0, reglementaires: 0, longueurs: new Set() };
  for (let i = 0; i < n; i++) {
    const a = clubs[(i * 53) % clubs.length], b = clubs[(i * 149 + 7) % clubs.length];
    const m = T.nouveauMatch(eq(a, 'A'), eq(b, 'B'), `longueur-${periodes}-${i}`, { periodes });
    S.longueurs.add(m.toursParPeriode);
    let garde = 0;
    while (!m.fini && garde++ < 8000) {
      if (!m.prolongation) S.maxTours = Math.max(S.maxTours, m.toursJoues.A, m.toursJoues.B);
      T.iaTour(m);
    }
    const r = T.resultatDe(m);
    S.n++;
    if (!r.prolongation) { S.reglementaires++; if (r.A.tours === r.B.tours && r.A.tours === periodes * (m.toursParPeriode ?? TOURS_PAR_PERIODE)) S.pleins++; }
  }
  return S;
}
const E = jouer(PERIODES_ECLAIR, 60), C = jouer(PERIODES, 30);
informer('les matchs', `${E.n} en Éclair, ${C.n} en Complet`);
exiger('un match Éclair a des périodes de 24 tours', TOURS_ECLAIR === 24 && E.longueurs.size === 1 && E.longueurs.has(24), `${[...E.longueurs].join(', ') || 'aucune longueur au match'} (TOURS_ECLAIR : ${TOURS_ECLAIR})`);
exiger('l\'Éclair va jusqu\'à son 24e tour et jamais au-delà, chaque club ses 24', E.maxTours === 24 && E.pleins === E.reglementaires && E.reglementaires > 0,
  `au plus ${E.maxTours} tours ; ${E.pleins} matchs sur ${E.reglementaires} finis en temps réglementaire ont 24 tours chacun`);
exiger('un match Complet garde trois périodes de 14 tours', C.longueurs.size === 1 && C.longueurs.has(14) && C.maxTours === 14 && C.pleins === C.reglementaires && C.reglementaires > 0,
  `longueur ${[...C.longueurs].join(', ')}, au plus ${C.maxTours} tours, ${C.pleins} sur ${C.reglementaires} à 3 × 14`);

/* ---------- le gardien retiré au dernier tour : il lit la longueur du match ---------- */
{
  const desert = toursJoues => {
    const m = T.nouveauMatch(eq(clubs[0], 'A'), eq(clubs[1], 'B'), 'longueur-desert', { periodes: PERIODES_ECLAIR });
    m.periode = m.periodes; m.toursJoues = { A: toursJoues, B: toursJoues }; m.B.buts = 1; m.A.buts = 0;
    return T.peutRetirerGardien(m, 'A');
  };
  const a22 = desert(22), a23 = desert(23);
  exiger('en Éclair, le gardien se retire au dernier tour (le 24e), pas au 14e', !desert(13) && !a22 && a23, `13 tours joués : ${desert(13)} ; 22 : ${a22} ; 23 : ${a23}`);
}

/* ---------- les mots : les règles et l'option disent les vraies longueurs ---------- */
{
  const regles = T.reglesDuPlateau().flatMap(s => s.points).join(' ');
  const option = (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<strong>Format<\/strong><span>([^<]*)<\/span>/) || [])[1] || '';
  informer('l\'option', option);
  exiger('les règles disent 14 tours en Complet et 24 en Éclair', regles.includes(`${TOURS_PAR_PERIODE} tours`) && regles.includes(`${TOURS_ECLAIR} tours`), regles.match(/Trois périodes[^.]*\./)?.[0] || '(introuvable)');
  exiger('l\'option du format dit 14 tours en Complet et 24 en Éclair', option.includes(`${TOURS_PAR_PERIODE} tours`) && option.includes(`${TOURS_ECLAIR} tours`), option);
  void TOURS_PROLONGATION;
}

/* ---------- les tournois ---------- */
{
  const six = [0, 7, 14, 21, 28, 35].map(i => clubs[i % clubs.length]);
  // Le tournoi d'avant : un Éclair à 14 tours, deux journées jouées à vide. Sa sauvegarde, comme elle était, sans longueur.
  const avant = nouveauTournoi(six, 'longueur-vieux', PERIODES_ECLAIR);
  const jouees = avant.journees.slice(0, 2).flat();
  for (const mt of jouees) {
    mt.r = T.jouerMatchAuto(eq(six[mt.a], 'A'), eq(six[mt.b], 'B'), mt.graine, { periodes: PERIODES_ECLAIR, tours: 14 });
    mt.auto = true;
  }
  avant.jour = 2;
  const etat = etatDuTournoi(avant);
  delete etat.tours;
  const repris = relireTournoi(JSON.parse(JSON.stringify(etat)), six);
  const memes = repris && repris.journees.slice(0, 2).flat().every((mt, k) => mt.r && mt.r.gfA === jouees[k].r.gfA && mt.r.gfB === jouees[k].r.gfB
    && mt.r.A.tirs === jouees[k].r.A.tirs && mt.r.B.tirs === jouees[k].r.B.tirs && mt.r.A.tours === jouees[k].r.A.tours);
  exiger('un tournoi commencé avant (sa sauvegarde sans longueur) finit à 14 tours', repris && repris.tours === 14, `repris à ${repris && repris.tours}`);
  exiger('ses matchs passés se rejouent pareil (pointage, lancers, tours)', !!memes,
    jouees.map(mt => `${mt.r.gfA}-${mt.r.gfB}`).join(' ') + ' → ' + (repris ? repris.journees.slice(0, 2).flat().map(mt => mt.r ? `${mt.r.gfA}-${mt.r.gfB}` : '?').join(' ') : 'refusé'));

  // Le tournoi neuf : l'Éclair à 24 tours, et il les garde d'une reprise à l'autre.
  const neuf = nouveauTournoi(six, 'longueur-neuf', PERIODES_ECLAIR);
  const e2 = etatDuTournoi(neuf);
  const r2 = relireTournoi(JSON.parse(JSON.stringify(e2)), six);
  exiger('un tournoi Éclair neuf joue 24 tours et les garde à la reprise', neuf.tours === 24 && e2.tours === 24 && r2 && r2.tours === 24, `neuf ${neuf.tours}, sauvé ${e2.tours}, repris ${r2 && r2.tours}`);
  const complet = nouveauTournoi(six, 'longueur-complet', PERIODES);
  exiger('un tournoi Complet joue 14 tours', complet.tours === 14, `${complet.tours}`);
}

verdict('check_longueur');
