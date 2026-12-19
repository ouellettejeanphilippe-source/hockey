/*
 * LE FIL DU TOURNOI, MESURÉ HORS DU JEU (V38 ; JP, 19 déc. 2026, sur carte : *Habileté, blessure, etc*).
 *
 * Des tournois de six vrais clubs joués IA contre IA sur le moteur du tour d'équipe (la V37), comme js/tournoi.js
 * les joue : cinq journées en cercle de Berger, puis 1 contre 4, 2 contre 3 et la finale. Chaque variante rejoue les
 * MÊMES tournois (mêmes clubs, mêmes graines) : la différence entre deux variantes est celle du fil, pas du tirage.
 *
 *   node fil.mjs <variante> [tournois]     une variante, 100 tournois par défaut (une ligne JSON)
 *   node fil.mjs --verifier                 le moteur copié joue au but près comme le vrai, sans le fil
 *
 * Les variantes : V0 (rien ne survit, aujourd'hui) ; B12-1, B6-1, B6-2 (la blessure : une chance sur 12 ou sur 6
 * quand un contact met au sol, une ou deux absences) ; P-hab, P-2fois, P-cote (le joueur du match gagne une
 * deuxième habileté, une deuxième utilisation de la sienne, ou +1 à son meilleur nombre) ; et deux mélanges.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { batir } from './adaptateur.mjs';
import { longueurDeSaison } from './saisons.mjs';
import { autoRoster, registerHiddenRatings, getHiddenRatings, SLOTS } from '../../js/sim.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(ICI, '..', '..');
const T = await import(pathToFileURL(batir()).href);

/* ---------- les clubs : ceux de check_table, leur force = la moyenne de la cote cachée de l'alignement ---------- */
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

/* ---------- un hasard semé par un mot : les mêmes tournois et les mêmes jets de blessure d'une variante à l'autre ---------- */
function rng(mot) {
  let h = 2166136261;
  for (const ch of String(mot)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e9) / 1e9; };
}

const VARIANTES = {
  'V0': {},
  'B12-1': { blessure: { p: 1 / 12, matchs: 1 } },
  'B6-1': { blessure: { p: 1 / 6, matchs: 1 } },
  'B6-2': { blessure: { p: 1 / 6, matchs: 2 } },
  'P-hab': { progres: 'hab' },
  'P-2fois': { progres: '2fois' },
  'P-cote': { progres: 'cote' },
  'P-hab+B12-1': { progres: 'hab', blessure: { p: 1 / 12, matchs: 1 } },
  'P-2fois+B12-1': { progres: '2fois', blessure: { p: 1 / 12, matchs: 1 } },
  // LES RÉPONSES DE JP (19 déc.) : une 2e habileté, 1 sur 12 et un match, les mêmes règles pour tous ; le remplaçant
  // est le joueur suivant du banc (le réserviste de sa position, sinon celui au choix). Puis la mort, à trois fréquences.
  'JP': { progres: 'hab', blessure: { p: 1 / 12, matchs: 1 }, banc: true },
  'JP-M72': { progres: 'hab', blessure: { p: 1 / 12, matchs: 1 }, banc: true, mort: 1 / 72 },
  'JP-M288': { progres: 'hab', blessure: { p: 1 / 12, matchs: 1 }, banc: true, mort: 1 / 288 },
  'JP-M864': { progres: 'hab', blessure: { p: 1 / 12, matchs: 1 }, banc: true, mort: 1 / 864 },
  // LE FIL DE JP AU COMPLET (19 déc.) : la blessure selon les matchs joués par le joueur (trois paliers, la moyenne
  // à 1 sur 12), et la mort qui suit la blessure (une blessure sur 72 est mortelle : 1 sur 864 en moyenne).
  'JP-final': { progres: 'hab', blessure: { p: 1 / 12, matchs: 1 }, banc: true, fragile: true, mortPart: 1 / 72 },
};

/* La chance de blessure d'un joueur mis au sol, selon la part de sa saison qu'il a jouée. */
const chanceBlessure = p => {
  const part = Math.min(1, (p.gp || 0) / longueurDeSaison(p.s));
  return part >= 0.9 ? 1 / 16 : part < 0.6 ? 1 / 6 : 1 / 10;
};

/* Le joueur suivant du banc : pour chaque absent, le réserviste de sa position, sinon le réserviste au choix ; sinon la case reste vide (un rappel). */
function alignementSans(roster, absent) {
  const r = { ...roster };
  const reserve = g => SLOTS.findIndex(x => x.scratch && x.group === g);
  for (const [i, s] of SLOTS.entries()) {
    if (s.scratch || s.group === 'G' || !r[i] || !absent(r[i])) continue;
    delete r[i];
    for (const j of [reserve(s.group), reserve('ANY')]) {
      if (j >= 0 && r[j] && !absent(r[j])) { r[i] = r[j]; delete r[j]; break; }
    }
  }
  return r;
}

/* L'habileté qu'un joueur gagne : celle du geste de son meilleur nombre, s'il ne l'a pas déjà. */
const HAB_DU_NOMBRE = { TI: 'DECOCHE', MA: 'VOILEE', FO: 'EPAULE', PA: 'PATIN', DE: 'ACTIF' };
function habGagnee(p) {
  const st = T.statsDeTable(p), sienne = T.habileteDe(p);
  return Object.keys(HAB_DU_NOMBRE).sort((a, b) => st[b] - st[a]).map(k => HAB_DU_NOMBRE[k]).find(h => h !== sienne) || null;
}

/* Le joueur du match : le plus de points (deux par but, un par passe) chez le gagnant ; à défaut, le plus de mises en échec. */
function joueurDuMatch(r) {
  const cote = T.gagnantDuMatch(r) === 'A' ? r.A : r.B;
  const pts = (cote.marqueurs || []).filter(x => x.p).map(x => ({ p: x.p, v: 2 * x.buts + x.passes }));
  if (pts.length) return pts.sort((a, b) => b.v - a.v)[0].p;
  const ph = (cote.physique || []).filter(x => x.p).sort((a, b) => b.echecs - a.echecs)[0];
  return ph ? ph.p : null;
}

function calendrier(n) {
  const idx = [...Array(n).keys()], journees = [];
  for (let j = 0; j < n - 1; j++) {
    const ms = [];
    for (let k = 0; k < n / 2; k++) ms.push([idx[k], idx[n - 1 - k]]);
    journees.push(ms);
    idx.splice(1, 0, idx.pop());
  }
  return journees;
}

function jouerUnTournoi(t, V, M) {
  const tirage = rng(`fil-tournoi-${t}`);
  const six = [];
  while (six.length < 6) { const c = clubs[Math.floor(tirage() * clubs.length)]; if (!six.includes(c)) six.push(c); }
  const rangForce = [...six].sort((a, b) => b.force - a.force);
  const blesses = new Map();      // joueur -> matchs d'absence qui restent
  const morts = new Set();         // les joueurs qui ont quitté le tournoi
  const progres = new Map();      // joueur -> { habs: [], encore: false, bonus: 0 }
  const fiches = six.map(() => ({ V: 0, PTS: 0, BP: 0, BC: 0 }));
  const jetBlessure = rng(`fil-blessure-${t}`);
  let numero = 0;

  const jouer = (ia, ib, graine, phase) => {
    numero++;
    const absent = p => morts.has(p) || (blesses.get(p) || 0) > 0;
    const sans = club => {
      for (const p of Object.values(club.roster)) if (absent(p)) M.absences++;
      if (V.banc) return alignementSans(club.roster, absent);
      const r = { ...club.roster };
      for (const [k, p] of Object.entries(r)) if (absent(p)) delete r[k];
      return r;
    };
    const A = T.equipeDeTable(six[ia].nom, six[ia].tag, sans(six[ia]), 'A');
    const B = T.equipeDeTable(six[ib].nom, six[ib].tag, sans(six[ib]), 'B');
    const auSol = [], encore = new Map();
    globalThis.__fil = {
      st: (st, p) => { const x = p && progres.get(p); if (!x || !x.bonus) return st; const k = ['PA', 'MA', 'TI', 'FO', 'DE'].sort((a, b) => st[b] - st[a])[0]; return { ...st, [k]: st[k] + x.bonus }; },
      habs: p => (p && progres.get(p) ? progres.get(p).habs : []),
      encore: (m, piece) => {
        const x = piece.p && progres.get(piece.p);
        if (!x || !x.encore) return false;
        const cle = `${m.periode}|${m.prolongation ? 'P' : ''}`;
        const deja = encore.get(piece.p);
        if (deja === cle) return false;
        encore.set(piece.p, cle); M.deuxiemes++;
        return true;
      },
      auSol: (m, cible) => { if (cible.p && !cible.gardien) auSol.push(cible.p); },
    };
    const m = T.nouveauMatch(A, B, graine, { periodes: T.PERIODES });
    let g = 0;
    while (!m.fini && g++ < 4000) T.iaTour(m);
    globalThis.__fil = null;
    const r = T.resultatDe(m);
    // Le cachot au coup de sifflet final : ce qu'un report emporterait au match suivant.
    for (const eq of [m.A, m.B]) for (const pen of eq.penalites) { M.cachotFin++; M.cachotTours += pen.tours; }
    // Les absences purgées, puis les blessures de ce match.
    // Seuls les deux clubs qui viennent de jouer purgent une absence : les autres n'ont pas encore joué leur match de la journée.
    for (const p of [...Object.values(six[ia].roster), ...Object.values(six[ib].roster)]) if ((blesses.get(p) || 0) > 0) blesses.set(p, blesses.get(p) - 1);
    M.auSol += auSol.length;
    // Un seul jet par contact qui met au sol : d'abord la mort (rare), puis la blessure.
    if (V.blessure) for (const p of auSol) {
      const x = jetBlessure();
      if (V.fragile) {
        const pb = chanceBlessure(p);
        M.chanceSomme += pb; M.chanceN++;
        if (x < pb * V.mortPart) { morts.add(p); M.morts++; } else if (x < pb) { blesses.set(p, V.blessure.matchs); M.blessures++; }
        continue;
      }
      if (V.mort && x < V.mort) { morts.add(p); M.morts++; }
      else if (x < (V.mort || 0) + V.blessure.p) { blesses.set(p, V.blessure.matchs); M.blessures++; }
    }
    // Le joueur du match progresse.
    const mvp = V.progres && joueurDuMatch(r);
    if (mvp) {
      const x = progres.get(mvp) || { habs: [], encore: false, bonus: 0 };
      if (V.progres === 'hab' && !x.habs.length) { const h = habGagnee(mvp); if (h) { x.habs.push(h); M.progres++; M.progresFort += rangForce.indexOf(six[T.gagnantDuMatch(r) === 'A' ? ia : ib]) < 2 ? 1 : 0; } }
      if (V.progres === '2fois' && !x.encore) { x.encore = true; M.progres++; M.progresFort += rangForce.indexOf(six[T.gagnantDuMatch(r) === 'A' ? ia : ib]) < 2 ? 1 : 0; }
      if (V.progres === 'cote' && x.bonus < 2) { x.bonus++; M.progres++; M.progresFort += rangForce.indexOf(six[T.gagnantDuMatch(r) === 'A' ? ia : ib]) < 2 ? 1 : 0; }
      progres.set(mvp, x);
    }
    // Ce qui se mesure : le plus fort gagne-t-il, et plus souvent à mesure que le tournoi avance ?
    const gagneA = T.gagnantDuMatch(r) === 'A';
    const fortA = six[ia].force > six[ib].force;
    const parPhase = M.phases[phase];
    parPhase.n++; if (gagneA === fortA) parPhase.fort++;
    M.matchs++; M.buts += r.gfA + r.gfB;
    return gagneA ? ia : ib;
  };

  calendrier(6).forEach((ms, j) => ms.forEach(([a, b], k) => {
    const gagnant = jouer(a, b, `fil-${t}-j${j}-${k}`, j < 2 ? 'debut' : 'fin');
    fiches[gagnant].V++; fiches[gagnant].PTS += 2;
  }));
  const cl = six.map((c, i) => i).sort((x, y) => fiches[y].PTS - fiches[x].PTS || fiches[y].V - fiches[x].V);
  const d0 = jouer(cl[0], cl[3], `fil-${t}-d0`, 'series');
  const d1 = jouer(cl[1], cl[2], `fil-${t}-d1`, 'series');
  const champion = jouer(d0, d1, `fil-${t}-f`, 'series');
  M.tournois++;
  if (morts.size) M.tournoisMort = (M.tournoisMort || 0) + 1;
  if (six[champion] === rangForce[0]) M.championFort++;
  if (six[d0] === rangForce[0] || six[d1] === rangForce[0]) M.finaleFort++;
}

const arg = process.argv[2] || 'V0';
if (arg === '--verifier') {
  // Sans le fil, le moteur copié et le vrai jouent les mêmes matchs, au but près.
  const vrai = await import(pathToFileURL(path.join(ROOT, 'js', 'table.js')).href);
  let ecarts = 0;
  for (let i = 0; i < 30; i++) {
    const a = clubs[(i * 37) % clubs.length], b = clubs[(i * 53 + 11) % clubs.length];
    const x = vrai.jouerMatchAuto(vrai.equipeDeTable(a.nom, a.tag, a.roster, 'A'), vrai.equipeDeTable(b.nom, b.tag, b.roster, 'B'), `verif-${i}`);
    const y = T.jouerMatchAuto(T.equipeDeTable(a.nom, a.tag, a.roster, 'A'), T.equipeDeTable(b.nom, b.tag, b.roster, 'B'), `verif-${i}`);
    if (x.gfA !== y.gfA || x.gfB !== y.gfB || x.fil.length !== y.fil.length) ecarts++;
  }
  console.log(`${clubs.length} clubs · 30 matchs, ${ecarts} écart(s) entre le moteur copié et le vrai`);
  process.exit(ecarts ? 1 : 0);
}
const V = VARIANTES[arg];
if (!V) throw new Error(`variante inconnue : ${arg} (${Object.keys(VARIANTES).join(', ')})`);
const N = Number(process.argv[3] || 100);
const M = { variante: arg, morts: 0, chanceSomme: 0, chanceN: 0, tournois: 0, matchs: 0, buts: 0, championFort: 0, finaleFort: 0, auSol: 0, blessures: 0, absences: 0, progres: 0, progresFort: 0, deuxiemes: 0, cachotFin: 0, cachotTours: 0,
  phases: { debut: { n: 0, fort: 0 }, fin: { n: 0, fort: 0 }, series: { n: 0, fort: 0 } } };
for (let t = 0; t < N; t++) jouerUnTournoi(t, V, M);
const pc = (a, b) => +(100 * a / Math.max(1, b)).toFixed(1);
const equipesMatchs = 2 * M.matchs;
console.log(JSON.stringify({
  variante: arg, tournois: M.tournois, matchs: M.matchs,
  butsParEquipe: +(M.buts / equipesMatchs).toFixed(2),
  fortGagne: pc(M.phases.debut.fort + M.phases.fin.fort + M.phases.series.fort, M.matchs),
  fortGagneDebut: pc(M.phases.debut.fort, M.phases.debut.n), fortGagneFin: pc(M.phases.fin.fort, M.phases.fin.n), fortGagneSeries: pc(M.phases.series.fort, M.phases.series.n),
  championLePlusFort: pc(M.championFort, M.tournois), finalisteLePlusFort: pc(M.finaleFort, M.tournois),
  auSolParEquipe: +(M.auSol / equipesMatchs).toFixed(2), blessuresParEquipe: +(M.blessures / equipesMatchs).toFixed(3), absentsParEquipe: +(M.absences / equipesMatchs).toFixed(3),
  chanceMoyenne: M.chanceN ? `1 sur ${(M.chanceN / M.chanceSomme).toFixed(2)}` : null,
  mortsParTournoi: +(M.morts / Math.max(1, M.tournois)).toFixed(2), tournoisAvecUnMort: M.tournoisMort,
  progres: M.progres, progresDesDeuxPlusForts: pc(M.progresFort, M.progres), deuxiemesUtilisations: M.deuxiemes,
  cachotAuSifflet: pc(M.cachotFin, equipesMatchs), cachotToursMoyens: +(M.cachotTours / Math.max(1, M.cachotFin)).toFixed(1),
}));
