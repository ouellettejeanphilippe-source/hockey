/*
 * LE FIL DU TOURNOI TIENT CE QUE JP A DÉCIDÉ (V38, docs/refonte-v38-sur-table-le-fil.md ; JP, 19 déc. 2026, sur carte :
 * *Habileté, blessure, etc*, puis *1 sur 12, 1 match*, *Une 2e habileté*, *Oui, mêmes règles*, *La mort d'un joueur*,
 * *Blessures selon matchs joués par le joueur*). Des tournois entiers de six vrais clubs, joués comme l'écran les joue :
 * ton match passe par \`finirMonMatch\` (il ne se rejoue pas, il se garde), les autres par \`avancerJournee\`.
 *
 *   1. LA MÊME GRAINE REJOUE LE MÊME TOURNOI : les mêmes résultats et le même fil, deux fois de suite ;
 *   2. LA SAUVEGARDE GARDE LE FIL : sauvé puis relu (tes matchs relus, les autres rejoués), le même tournoi ;
 *   3. UN BLESSÉ RATE EXACTEMENT UN MATCH : absent de l'alignement de son club au match suivant, de retour au suivant ;
 *   4. UN MORT NE REVIENT PAS : plus jamais dans l'alignement ni au banc de son club ;
 *   5. LE FIL N'A PAS DE PRISE HORS DU TOURNOI : le même match, avec et sans le dé du fil, finit pareil ;
 *   6. les chiffres (rapportés) : les buts par équipe (la cible : 2,6 au moins), les blessés, les morts, les solides et
 *      les fragiles.
 *
 *   node scripts/check_fil.mjs     (TOURNOIS=8 par défaut, une minute environ)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { autoRoster, registerHiddenRatings, getPlayerKey, SLOTS } from '../js/sim.js';
import { exiger, informer, verdict } from './verdict.mjs';
import { equipeDeTable, jouerMatchAuto, fragiliteDe } from '../js/table.js';
import { nouveauTournoi, surTable, finirMonMatch, avancerJournee, avancerRonde, etatDuTournoi, relireTournoi } from '../js/tournoi.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TOURNOIS = Number(process.env.TOURNOIS ?? 8);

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
    if (Object.keys(roster).length >= 20) clubs.push({ nom: `${t} ${shard.season}`, tag: t, roster });
  }
}

/* Les six clubs d'un tournoi, à pas fixe dans la liste. */
const sixClubs = t => [0, 1, 2, 3, 4, 5].map(k => clubs[(t * 97 + k * 211) % clubs.length]);
const habilles = new Set(SLOTS.map((s, i) => (!s.scratch && s.group !== 'G' ? i : -1)).filter(i => i >= 0));
const dans = (roster, garderBanc) => new Set(Object.entries(roster).filter(([i, p]) => p && (garderBanc || habilles.has(+i))).map(([, p]) => getPlayerKey(p)));

/*
 * Joue un tournoi comme l'écran le joue. Chaque journée : on lit l'alignement de chaque club (ce qui entre sur la
 * glace), puis ton match se joue « sur table » (\`finirMonMatch\`) et la journée finit (\`avancerJournee\`).
 */
function jouerTournoi(t) {
  const six = sixClubs(t);
  const T = nouveauTournoi(six, `fil-${t}`);
  const journal = [];   // par journée : { alignes[i] : les clés habillées, banc[i], casse : [{ k, mort, club }] }
  while (!T.series) {
    const alignes = six.map((c, i) => dans(surTable(T, i, 'A').roster, false));
    const banc = six.map((c, i) => dans(surTable(T, i, 'A').roster, true));
    const mien = T.journees[T.jour].find(x => x.a === 0 || x.b === 0);
    const adv = mien.a === 0 ? mien.b : mien.a;
    const r = jouerMatchAuto(surTable(T, 0, 'A'), surTable(T, adv, 'B'), mien.graine, { periodes: T.periodes, fil: true });
    finirMonMatch(T, mien, r, 0);
    const j = T.jour;
    avancerJournee(T);
    const casse = T.journees[j].flatMap(mt => (mt.r.casse || []).map(x => ({ k: getPlayerKey(x.p), mort: x.mort, club: six.findIndex(c => Object.values(c.roster).includes(x.p)) })));
    journal.push({ alignes, banc, casse });
  }
  let garde = 0;
  while (T.champion == null && garde++ < 4) avancerRonde(T);
  return { T, six, journal };
}

const resume = T => JSON.stringify({
  m: [...T.journees.flat(), ...T.series.rondes.flat()].map(mt => mt.r ? [mt.a, mt.b, mt.r.gfA, mt.r.gfB] : null),
  champion: T.champion,
  fil: { b: [...T.fil.blesses].filter(([, n]) => n > 0).sort(), m: [...T.fil.morts].sort(), g: [...T.fil.gagnees].sort() },
});

let exemple = '';
let memeTournoi = 0, sauvegarde = 0, ratesUn = 0, blessesSuivis = 0, revenus = 0, pasRevenus = 0, revenants = 0, morts = 0, blesses = 0, buts = 0, equipesMatchs = 0;
let solides = 0, fragiles = 0, joueurs = 0, gagnees = 0;
for (let t = 0; t < TOURNOIS; t++) {
  const a = jouerTournoi(t);
  const { T, six, journal } = a;
  // 1. La même graine, deux fois.
  if (t < 2 && resume(jouerTournoi(t).T) === resume(T)) memeTournoi++;
  // 2. Sauvé, puis relu.
  if (t < 2) {
    const relu = relireTournoi(JSON.parse(JSON.stringify(etatDuTournoi(T))), six);
    if (relu && resume(relu) === resume(T)) sauvegarde++;
  }
  // 3 et 4. Le blessé rate exactement un match ; le mort ne revient pas.
  for (let j = 0; j < journal.length; j++) for (const x of journal[j].casse) {
    if (x.club < 0) continue;
    if (x.mort) {
      morts++;
      for (let n = j + 1; n < journal.length; n++) if (journal[n].banc[x.club].has(x.k)) revenants++;
      continue;
    }
    blesses++;
    if (j + 1 < journal.length) { blessesSuivis++; if (!journal[j + 1].alignes[x.club].has(x.k)) ratesUn++; }
    // De retour au match d'après, s'il est TITULAIRE de sa case (un réserviste qui remplaçait un absent retourne au banc
    // quand le titulaire revient : ce n'est pas un absent de trop). Il ne peut pas se reblesser : il n'a pas joué.
    // Blessé puis tué dans le même match (mis au sol deux fois) : il ne revient pas, et c'est juste.
    const mortEnsuite = journal.slice(j, j + 2).some(d => d.casse.some(y => y.k === x.k && y.mort));
    if (j + 2 < journal.length && !mortEnsuite && dans(six[x.club].roster, false).has(x.k)) {
      if (journal[j + 2].alignes[x.club].has(x.k)) revenus++; else { pasRevenus++; if (!exemple) exemple = `tournoi ${t}, journée ${j + 1}, ${x.k} (club ${x.club}) : au banc à la journée ${j + 3} ${journal[j + 2].banc[x.club].has(x.k)}, blessé de nouveau ${journal.slice(j + 1, j + 3).some(d => d.casse.some(y => y.k === x.k))}, mort ${journal.some(d => d.casse.some(y => y.k === x.k && y.mort))}`; }
    }
  }
  for (const mt of [...T.journees.flat(), ...T.series.rondes.flat()]) if (mt.r) { buts += mt.r.gfA + mt.r.gfB; equipesMatchs += 2; }
  gagnees += T.fil.gagnees.size;
  for (const c of six) for (const p of Object.values(c.roster)) if (p && p.p !== 'G') { joueurs++; if (fragiliteDe(p) === 'solide') solides++; if (fragiliteDe(p) === 'fragile') fragiles++; }
}

// 5. Hors du tournoi, le dé du fil ne touche à rien.
let pareils = 0;
for (let i = 0; i < 10; i++) {
  const a = clubs[(i * 37) % clubs.length], b = clubs[(i * 53 + 11) % clubs.length];
  const x = jouerMatchAuto(equipeDeTable(a.nom, a.tag, a.roster, 'A'), equipeDeTable(b.nom, b.tag, b.roster, 'B'), `hors-${i}`);
  const y = jouerMatchAuto(equipeDeTable(a.nom, a.tag, a.roster, 'A'), equipeDeTable(b.nom, b.tag, b.roster, 'B'), `hors-${i}`, { fil: true });
  if (x.gfA === y.gfA && x.gfB === y.gfB && x.fil.length === y.fil.length) pareils++;
}

exiger('la même graine rejoue le même tournoi, fil compris', memeTournoi === 2, `${memeTournoi} sur 2`);
exiger('la sauvegarde garde le fil : sauvé puis relu, le même tournoi', sauvegarde === 2, `${sauvegarde} sur 2`);
exiger('un blessé rate le match suivant de son club', blessesSuivis > 0 && ratesUn === blessesSuivis, `${ratesUn} sur ${blessesSuivis}`);
exiger('… et revient au match d\'après', revenus > 0 && !pasRevenus, `${revenus} retour(s), ${pasRevenus} absent(s) de trop${exemple ? ` : ${exemple}` : ''}`);
exiger('un mort ne revient jamais, ni dans l\'alignement ni au banc', revenants === 0, `${revenants} retour(s) sur ${morts} mort(s)`);
exiger('hors du tournoi, le dé du fil ne change rien au match', pareils === 10, `${pareils} sur 10`);
informer('les buts par équipe et par match, avec le fil', `${(buts / equipesMatchs).toFixed(2)} (la cible : 2,6 au moins ; mesurée sur 100 tournois au prototype)`);
informer('les blessés et les morts', `${(blesses / TOURNOIS).toFixed(1)} blessés et ${(morts / TOURNOIS).toFixed(2)} mort par tournoi`);
informer('les habiletés gagnées', `${(gagnees / TOURNOIS).toFixed(1)} par tournoi`);
informer('solides et fragiles', `${Math.round(100 * solides / joueurs)} % solides, ${Math.round(100 * fragiles / joueurs)} % fragiles, parmi les patineurs des alignements`);
verdict('Le fil du tournoi');
