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
 * UNE RÉCOMPENSE PARMI TROIS (JP, 21 déc. 2026, sur carte) : après chaque match, une seule chose — la 2e habileté de
 * ton meilleur du match, guérir un blessé, ou le meilleur réserviste du club que tu viens d'affronter.
 *   7. CHAQUE CARTE OFFERTE EST VRAIE : ★ un joueur de ton club, vivant, sans habileté gagnée ; ✚ un blessé, jamais un
 *      mort (JP, Q3) ; ⇄ un réserviste en santé du club d'en face, qui ne joue plus jamais pour lui ensuite ;
 *   8. LA SAUVEGARDE GARDE TES CHOIX (le test 2, les récompenses comprises) ;
 *   9. EN ÉCLAIR, UN VRAI CHOIX (deux cartes ou plus) au moins deux fois sur trois (JP : sinon, la question lui revient) ;
 *  10. PAS DE BOULE DE NEIGE : la part des récompenses qui va aux deux clubs les plus forts reste près du tiers.
 *
 *   node scripts/check_fil.mjs     (TOURNOIS=8 en Complet et ECLAIR=20 en Éclair par défaut, deux minutes environ)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { autoRoster, registerHiddenRatings, getPlayerKey, SLOTS } from '../js/sim.js';
import { exiger, informer, borne, verdict } from './verdict.mjs';
import { equipeDeTable, jouerMatchAuto, fragiliteDe, statsDeTable, PERIODES, PERIODES_ECLAIR } from '../js/table.js';
import { nouveauTournoi, surTable, finirMonMatch, avancerJournee, avancerRonde, etatDuTournoi, relireTournoi, rosterDe, choixEnAttente, choisir, regleDeLOrdinateur } from '../js/tournoi.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TOURNOIS = Number(process.env.TOURNOIS ?? 8), ECLAIR = Number(process.env.ECLAIR ?? 20);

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
    const v = Object.values(roster).filter(p => p && p.p !== 'G').map(p => { const s = statsDeTable(p); return s.PA + s.MA + s.TI + s.DE + s.FO; });
    if (Object.keys(roster).length >= 20) clubs.push({ nom: `${t} ${shard.season}`, tag: t, roster, force: v.reduce((a, b) => a + b, 0) / v.length });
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
/*
 * Ton choix, dans le juge : la carte que la politique `t % 4` préfère (0 : la règle de l'ordinateur ; 1 : ★ ; 2 : ✚ ;
 * 3 : ⇄), sinon la première offerte — pour que chaque carte soit prise quelque part. Chaque moment est noté.
 */
const PREFERE = [null, 'habilete', 'guerir', 'reserviste'];
function choisirPour(T, t, moments) {
  const a = choixEnAttente(T);
  if (!a) return;
  moments.push({ T, a, jour: T.series ? T.journees.length : T.jour - 1 });
  const o = a.offres, q = PREFERE[t % 4];
  const pris = q && o[q] ? o[q] : t % 4 === 0 ? regleDeLOrdinateur(T, 0, o) : (o.habilete || o.guerir || o.reserviste);
  if (pris) choisir(T, pris.quoi); else T.fil.choix.set(a.cle, '0');
}
function jouerTournoi(t, periodes = PERIODES) {
  const six = sixClubs(t);
  const T = nouveauTournoi(six, `fil-${t}`, periodes);
  const journal = [];   // par journée : { alignes[i] : les clés habillées, banc[i], casse : [{ k, mort, club }] }
  const moments = [];
  const clubDe = (mt, p) => [mt.a, mt.b].find(i => Object.values(rosterDe(T, i)).includes(p)) ?? -1;
  while (!T.series) {
    const alignes = six.map((c, i) => dans(surTable(T, i, 'A').roster, false));
    const banc = six.map((c, i) => dans(surTable(T, i, 'A').roster, true));
    const mien = T.journees[T.jour].find(x => x.a === 0 || x.b === 0);
    const adv = mien.a === 0 ? mien.b : mien.a;
    const r = jouerMatchAuto(surTable(T, 0, 'A'), surTable(T, adv, 'B'), mien.graine, { periodes: T.periodes, fil: true });
    finirMonMatch(T, mien, r, 0);
    const j = T.jour;
    avancerJournee(T);
    const casse = T.journees[j].flatMap(mt => (mt.r.casse || []).map(x => ({ k: getPlayerKey(x.p), mort: x.mort, club: clubDe(mt, x.p) })));
    journal.push({ alignes, banc, casse });
    choisirPour(T, t, moments);
  }
  let garde = 0;
  while (T.champion == null && garde++ < 4) { avancerRonde(T); choisirPour(T, t, moments); }
  return { T, six, journal, moments };
}

const resume = T => JSON.stringify({
  m: [...T.journees.flat(), ...T.series.rondes.flat()].map(mt => mt.r ? [mt.a, mt.b, mt.r.gfA, mt.r.gfB] : null),
  champion: T.champion,
  fil: { b: [...T.fil.blesses].filter(([, n]) => n > 0).sort(), m: [...T.fil.morts].sort(), g: [...T.fil.gagnees].sort(), p: T.fil.pris.map(x => [x.club, x.cle, x.quoi, x.k]), c: [...T.fil.choix].sort() },
});

let exemple = '';
let memeTournoi = 0, sauvegarde = 0, ratesUn = 0, blessesSuivis = 0, revenus = 0, pasRevenus = 0, revenants = 0, morts = 0, blesses = 0, buts = 0, equipesMatchs = 0;
let solides = 0, fragiles = 0, joueurs = 0, gagnees = 0;
let cartesFausses = 0, exempleCarte = '', partisRevenus = 0, partis = 0, momentsVus = 0;
const parType = {};
for (let t = 0; t < TOURNOIS; t++) {
  const a = jouerTournoi(t);
  const { T, six, journal, moments } = a;
  // 7. Chaque carte offerte est vraie, et un réserviste pris ne rejoue jamais pour son ancien club.
  for (const { a: x } of moments) {
    momentsVus++;
    const o = x.offres, k = getPlayerKey;
    const faux = [];
    if (o.nombre < 1 || o.nombre > 3) faux.push(`${o.nombre} cartes`);
    if (o.guerir && T.fil.morts.has(k(o.guerir.p)) && !T.fil.pris.some(y => y.quoi === 'guerir' && y.k === k(o.guerir.p))) faux.push('✚ un mort');
    if (o.habilete && !o.habilete.h) faux.push('★ sans habileté');
    if (o.reserviste && o.reserviste.de === 0) faux.push('⇄ de ton propre club');
    if (faux.length) { cartesFausses++; if (!exempleCarte) exempleCarte = `tournoi ${t}, ${x.cle} : ${faux.join(', ')}`; }
  }
  for (const x of T.fil.pris) parType[x.quoi] = (parType[x.quoi] || 0) + 1;
  for (const x of T.fil.pris.filter(y => y.quoi === 'reserviste' && /^j\d/.test(y.cle))) {
    partis++;
    const j = Number(x.cle.slice(1).split('-')[0]);
    for (let n = j + 1; n < journal.length; n++) if (journal[n].banc[x.de].has(x.k)) partisRevenus++;
  }
  // Le guéri ne rate pas son match : il sort du compte « rate exactement un match ».
  const gueris = new Set(T.fil.pris.filter(y => y.quoi === 'guerir').map(y => y.k));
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
    if (gueris.has(x.k)) continue;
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
exiger('chaque carte offerte est vraie (★ vivant et sans habileté gagnée, ✚ jamais un mort, ⇄ du club d\'en face)', momentsVus > 0 && !cartesFausses, `${cartesFausses} moment(s) faux sur ${momentsVus}${exempleCarte ? ` : ${exempleCarte}` : ''}`);
exiger('un réserviste pris ne rejoue jamais pour son ancien club', !partisRevenus, `${partisRevenus} retour(s) sur ${partis} réserviste(s) pris`);
exiger('chaque carte est prise quelque part (★, ✚, ⇄)', ['habilete', 'guerir', 'reserviste'].every(q => parType[q] > 0), JSON.stringify(parType));

/* 9 et 10. En Éclair (le format d'office) : le vrai choix, et la part des récompenses aux deux clubs les plus forts. */
let eMoments = 0, eVrais = 0, ePris = 0, eForts = 0;
for (let t = 0; t < ECLAIR; t++) {
  const { T, six, moments } = jouerTournoi(1000 + t * 4, PERIODES_ECLAIR);
  for (const { a: x } of moments) { eMoments++; if (x.offres.nombre >= 2) eVrais++; }
  const forts = six.map((c, i) => [i, c.force]).sort((x, y) => y[1] - x[1]).slice(0, 2).map(x => x[0]);
  for (const x of T.fil.pris) { ePris++; if (forts.includes(x.club)) eForts++; }
}
borne('Éclair · un vrai choix (deux cartes ou plus) à tes moments de choix (JP : deux fois sur trois au moins)', eVrais / Math.max(1, eMoments), 2 / 3, 1);
borne('Éclair · la part des récompenses aux deux clubs les plus forts (un tiers si rien ne penche)', ePris ? eForts / ePris : 0, 0.25, 0.42);
informer('les buts par équipe et par match, avec le fil', `${(buts / equipesMatchs).toFixed(2)} (la cible : 2,6 au moins ; mesurée sur 100 tournois au prototype)`);
informer('les blessés et les morts', `${(blesses / TOURNOIS).toFixed(1)} blessés et ${(morts / TOURNOIS).toFixed(2)} mort par tournoi`);
informer('les habiletés gagnées', `${(gagnees / TOURNOIS).toFixed(1)} par tournoi`);
informer('les récompenses prises, par sorte (les six clubs, Complet)', JSON.stringify(parType));
informer('Éclair · tes moments de choix', `${eMoments} sur ${ECLAIR} tournois ; ${eVrais} avec deux cartes ou plus`);
informer('solides et fragiles', `${Math.round(100 * solides / joueurs)} % solides, ${Math.round(100 * fragiles / joueurs)} % fragiles, parmi les patineurs des alignements`);

/*
 * 11. UN TOURNOI COMMENCÉ AVANT LE FIL SE FINIT SANS LUI (22 déc. 2026 ; JP : un match passé qui change de score est
 * inacceptable). Sa sauvegarde n'a ni `tours` ni `choix`. Relu, il ne jette aucun dé du fil, n'offre aucun choix, ne
 * blesse ni ne tue personne, va jusqu'à son champion, et le reste d'une reprise à l'autre ; ses deux journées jouées à
 * vide, sans le fil, se rejouent pareil. Un tournoi neuf, lui, garde son fil à la reprise.
 */
{
  const six = sixClubs(3);
  const vieux = nouveauTournoi(six, 'fil-vieux', PERIODES_ECLAIR, 14, { avecFil: false });
  // Ses deux premières journées, comme le code d'avant les jouait : à vide, sans le fil, à 14 tours.
  for (const mt of vieux.journees.slice(0, 2).flat()) {
    mt.r = jouerMatchAuto(surTable(vieux, mt.a, 'A'), surTable(vieux, mt.b, 'B'), mt.graine, { periodes: PERIODES_ECLAIR, tours: 14 });
    mt.auto = true;
  }
  vieux.jour = 2;
  const etat = etatDuTournoi(vieux);
  delete etat.tours; delete etat.choix; delete etat.sansFil;   // la sauvegarde telle qu'elle était
  const T = relireTournoi(JSON.parse(JSON.stringify(etat)), six);
  const avant = vieux.journees.slice(0, 2).flat().map(mt => `${mt.r.gfA}-${mt.r.gfB}`).join(' ');
  const apres = T ? T.journees.slice(0, 2).flat().map(mt => (mt.r ? `${mt.r.gfA}-${mt.r.gfB}` : '?')).join(' ') : 'refusé';
  exiger('un tournoi d\'avant le fil : ses matchs passés se rejouent pareil', !!T && avant === apres, `${avant} → ${apres}`);
  let choixVus = 0, cassesVues = 0, garde = 0;
  if (T) {
    while (!T.series && garde++ < 20) {
      const mien = T.journees[T.jour].find(x => x.a === 0 || x.b === 0);
      const adv = mien.a === 0 ? mien.b : mien.a;
      const r = jouerMatchAuto(surTable(T, 0, 'A'), surTable(T, adv, 'B'), mien.graine, { periodes: T.periodes, tours: T.tours, fil: T.avecFil });
      finirMonMatch(T, mien, r, 0);
      const j = T.jour;
      avancerJournee(T);
      cassesVues += T.journees[j].reduce((n, mt) => n + ((mt.r && mt.r.casse) || []).length, 0);
      if (choixEnAttente(T)) choixVus++;
    }
    while (T.champion == null && garde++ < 30) { avancerRonde(T); if (choixEnAttente(T)) choixVus++; }
  }
  const F = T ? T.fil : null;
  exiger('il se finit sans le fil : ni choix, ni blessé, ni mort, jusqu\'au champion',
    !!T && !T.avecFil && T.champion != null && choixVus === 0 && cassesVues === 0 && F.blesses.size === 0 && F.morts.size === 0 && F.pris.length === 0,
    T ? `fil ${T.avecFil ? 'OUI' : 'non'}, champion ${T.champion}, ${choixVus} choix, ${cassesVues} blessés ou morts, ${F.pris.length} récompenses` : 'refusé');
  const encore = T && relireTournoi(JSON.parse(JSON.stringify(etatDuTournoi(T))), six);
  exiger('il le reste d\'une reprise à l\'autre, et se relit pareil', !!encore && !encore.avecFil && resume(encore) === resume(T), encore ? `fil ${encore.avecFil ? 'OUI' : 'non'}` : 'refusé');
  const neuf = nouveauTournoi(six, 'fil-neuf', PERIODES_ECLAIR);
  const neufRelu = relireTournoi(JSON.parse(JSON.stringify(etatDuTournoi(neuf))), six);
  exiger('un tournoi neuf garde son fil à la reprise', neuf.avecFil && !!neufRelu && neufRelu.avecFil, `${neuf.avecFil} → ${neufRelu && neufRelu.avecFil}`);
}
verdict('Le fil du tournoi');
