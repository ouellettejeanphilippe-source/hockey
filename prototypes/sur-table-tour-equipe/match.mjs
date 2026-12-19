/*
 * UNE VARIANTE, N MATCHS — code jetable (voir LISEZ-MOI).
 *
 *   node match.mjs '{"nom":"V2","equipe":true,"revirement":true}' [paires]
 *   node match.mjs --verifier        la copie, réglée « aujourd'hui », rejoue le vrai js/table.js au but près
 *
 * Rend une ligne JSON : les sommes de la variante sur 2 × paires matchs.
 * Chaque paire de clubs se joue deux fois, les côtés échangés, sur la même graine :
 * c'est ce qui mesure l'avantage d'ouvrir le match.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { generer } from './adaptateur.mjs';
import { VARIANTES } from './variantes.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(ICI, '..', '..');
const arg = process.argv[2] || 'V0';
const VERIFIER = arg === '--verifier';
const cfg = VERIFIER ? { nom: 'verif', equipe: false } : arg.startsWith('{') ? JSON.parse(arg) : { nom: arg, ...VARIANTES[arg] };
if (!VERIFIER && !arg.startsWith('{') && !VARIANTES[arg]) throw new Error(`variante inconnue : ${arg}`);
const PAIRES = Number(process.argv[3] || 100);
if (cfg.poss) process.env.POSS = String(cfg.poss);

const url = generer();
const E = await import(url);
const { autoRoster, registerHiddenRatings, getHiddenRatings } = await import(pathToFileURL(path.join(ROOT, 'js', 'sim.js')).href);
globalThis.__TOUR = cfg;

/* ---------- les clubs : ceux de check_table, pris à pas fixe ---------- */
const clubs = [];
const DIR = path.join(ROOT, 'data', 'seasons');
for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.json')).sort()) {
  const shard = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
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

if (VERIFIER) {
  // La copie, règles d'aujourd'hui, contre le vrai moteur : mêmes clubs, mêmes graines, même pointage.
  const V = await import(pathToFileURL(path.join(ROOT, 'js', 'table.js')).href);
  let ecarts = 0;
  for (let i = 0; i < 30; i++) {
    const a = clubs[(i * 53) % clubs.length], b = clubs[(i * 149 + 7) % clubs.length];
    const r1 = V.jouerMatchAuto(V.equipeDeTable(a.nom, a.tag, a.roster, 'A'), V.equipeDeTable(b.nom, b.tag, b.roster, 'B'), `v${i}`);
    const r2 = E.jouerMatchAuto(E.equipeDeTable(a.nom, a.tag, a.roster, 'A'), E.equipeDeTable(b.nom, b.tag, b.roster, 'B'), `v${i}`);
    if (r1.gfA !== r2.gfA || r1.gfB !== r2.gfB || r1.A.tirs !== r2.A.tirs || r1.fil.length !== r2.fil.length) ecarts++;
  }
  console.log(JSON.stringify({ verifier: true, matchs: 30, ecarts }));
  process.exit(ecarts ? 1 : 0);
}

/* ---------- l'IA du tour d'équipe ---------- */
/*
 * Elle reprend la balance du jeu (`optionsDe` : chances × ce que ça rapporte,
 * moins le prix de l'échec) et n'ajoute qu'un ORDRE : d'abord la pièce dont le
 * meilleur geste est sûr (sans dé), puis les paris, du plus rentable au moins
 * rentable. Une pièce activée joue ses gestes jusqu'à n'avoir plus rien qui vaille ;
 * en activer une autre la finit (la règle de Blood Bowl).
 */
const aDe = (m, p, g) => (g.type === 'deplacer' ? E.esquiveRequise(m, p, g.vers) || E.bataillePossible(m, p, g.vers) : true);
function meilleur(m, p) {
  if (!E.enJeu(m, p) || p.gardien) return null;
  let opts = E.optionsDe(m, p);
  if (cfg.esquiveTous) {
    // Sans la rondelle, une esquive ratée met au sol et finit le tour : la balance le paie.
    opts = opts.map(o => {
      if (o.type !== 'deplacer' || E.porteur(m) === p || !E.esquiveRequise(m, p, o.vers)) return o;
      const c = E.chancesDe(E.duelEsquive(m, p, o.vers));
      return { ...o, val: c * o.val - (1 - c) * 4 };
    });
  }
  if (cfg.revirement) {
    // LE PRIX DU TOUR : un raté qui finit le tour coûte aussi les activations qui restent (0,6 chacune).
    const restants = E.eqDe(m, p.eq).pieces.filter(x => x !== p && !x.fait && !x.gardien && !x.etourdi && x !== m.actif).length;
    opts = opts.map(o => {
      const c = chanceQuiCoupe(m, p, o);
      return c === null ? o : { ...o, val: o.val - (1 - c) * 0.6 * restants };
    });
  }
  return opts.sort((a, b) => b.val - a.val)[0] || null;
}
/* Les chances d'un geste dont l'échec finirait le tour, sous ces règles ; null s'il ne le finit pas. */
function chanceQuiCoupe(m, p, o) {
  const porte = E.porteur(m) === p;
  if (o.type === 'deplacer') {
    if (!E.esquiveRequise(m, p, o.vers) || (!porte && !cfg.esquiveTous)) return null;
    return E.chancesDe(E.duelEsquive(m, p, o.vers));
  }
  if (o.type === 'passe') return o.cible.st ? E.chancesDe(E.duelPasse(m, p, o.cible)) : null;
  if (o.type === 'tir') return E.chancesDe(E.duelTir(m, p));
  if (o.type === 'devie') return E.chancesDe(E.duelDevie(m, p, o.cible));
  if (o.type === 'dejouer') return E.chancesDe(E.duelFeinte(m, p, o.cible));
  if (!cfg.contactRevirement) return null;
  if (o.type === 'echec') return E.chancesDe(E.duelEchec(m, p, o.cible));
  if (o.type === 'vol') return E.chancesDe(E.duelVol(m, p, o.cible));
  return null;
}

function tourEquipe(m, S) {
  const cote = m.tour, t0 = m.tours, mn0 = m.mains[cote];
  const enCours = () => !m.fini && m.tour === cote && m.tours === t0 && m.mains[cote] === mn0;
  E.retirerGardien(m, cote);
  if (enCours()) E.iaChanger(m, cote);
  const eq = E.eqDe(m, cote);
  let acts = 0, gestes = 0, de = 0;
  const coupeAvant = globalThis.__STATS.coupes;
  m.actif = null;
  const jouer = (p, g) => {
    E.activer(m, p);
    const jet = E.jouerGeste(m, p, g, cote, true);
    gestes++; if (jet) de++;
    if ((g.type === 'echec' || g.type === 'vol') && cfg.blitz && (p.patine || 0) > (cfg.patinContact ?? E.PATIN_CONTACT)) m.__blitz = true;
  };
  const toucher = p => {
    if (m.actif && m.actif !== p) m.actif.fait = true;
    m.actif = p; acts++;
    if (cfg.souffle === 'activation' && p.p) eq.souffle.set(p.p, Math.max(0, E.souffleDe(m, p) - 1));
  };
  let garde = 0;
  while (enCours() && garde++ < 80) {
    const x = E.receptionPossible(m);
    if (x && E.chancesDe(E.duelTir(m, x)) >= 0.25) { E.jouerGeste(m, x, { type: 'reception' }, cote, true); gestes++; de++; continue; }
    const r = E.repreneursDe(m).map(y => ({ y, c: E.chancesDe(E.duelReprise(m, y)) })).sort((a, b) => b.c - a.c)[0];
    if (r && r.c >= 0.2) { E.jouerGeste(m, r.y, { type: 'reprise' }, cote, true); gestes++; de++; continue; }
    let a = m.actif;
    if (a && (!E.enJeu(m, a) || a.fait)) { m.actif = null; a = null; }
    if (a) {
      const g = meilleur(m, a);
      if (g && g.val > 0) { jouer(a, g); continue; }
      a.fait = true; m.actif = null; continue;
    }
    if (cfg.activations && acts >= cfg.activations) break;
    const cands = E.actives(m).filter(p => !p.fait && !p.gardien).map(p => ({ p, g: meilleur(m, p) })).filter(c => c.g && c.g.val > 0);
    if (!cands.length) break;
    const sures = cands.filter(c => !aDe(m, c.p, c.g));
    // `ordre: 'valeur'` : le témoin de l'ordre — la plus grosse valeur d'abord, sûre ou non.
    // `ordreB` : seul le camp B joue dans cet ordre-là ; « 1er à jouer gagne » dit alors qui des deux ordres gagne.
    const ordre = cote === 'B' && cfg.ordreB ? cfg.ordreB : cfg.ordre;
    const pick = (sures.length && ordre !== 'valeur' ? sures : cands).sort((u, v) => v.g.val - u.g.val)[0];
    toucher(pick.p);
    jouer(pick.p, pick.g);
  }
  if (enCours()) E.finirMain(m);
  S.tours++; S.acts += acts; S.gestes += gestes; S.de += de;
  if (cote === 'A') S.decisionsA += gestes;
  if (globalThis.__STATS.coupes > coupeAvant) S.toursCoupes++;
  S.histActs[Math.min(5, acts)]++;
}

function presenceTemoin(m, S) {
  const cote = m.tour;
  const rev0 = globalThis.__STATS.revirements;
  const gs = E.iaPresence(m);
  S.tours++;
  S.acts += new Set(gs.map(g => g.piece)).size;
  S.gestes += gs.length;
  S.de += gs.filter(g => g.jet).length;
  if (cote === 'A') S.decisionsA += gs.length;
  if (globalThis.__STATS.revirements > rev0) S.toursCoupes++;
  S.histActs[Math.min(5, new Set(gs.map(g => g.piece)).size)]++;
}

/* ---------- les matchs ---------- */
const S = { matchs: 0, buts: 0, tirs: 0, echecs: 0, echecsReussis: 0, vols: 0, revirements: 0, coupes: 0, revContact: 0,
  esquivesRatees: 0, contacts: { sol: 0, pousse: 0, rate: 0 },
  tours: 0, toursCoupes: 0, acts: 0, gestes: 0, de: 0, decisionsA: 0, histActs: [0, 0, 0, 0, 0, 0],
  prolong: 0, victoiresA: 0, victoiresFort: 0, pointages: {}, toursReglementaires: 0, blanchissages: 0, plusDe6: 0, ms: 0 };
const t0 = Date.now();
for (let i = 0; i < PAIRES; i++) {
  const c1 = clubs[(i * 53) % clubs.length], c2 = clubs[(i * 149 + 7) % clubs.length];
  for (const [a, b] of [[c1, c2], [c2, c1]]) {
    globalThis.__STATS = { revirements: 0, coupes: 0, revContact: 0, esquivesRatees: 0, contacts: { sol: 0, pousse: 0, rate: 0 } };
    const m = E.nouveauMatch(E.equipeDeTable(a.nom, a.tag, a.roster, 'A'), E.equipeDeTable(b.nom, b.tag, b.roster, 'B'), `p${i}`);
    let garde = 0;
    while (!m.fini && garde++ < 6000) {
      if (cfg.equipe) tourEquipe(m, S); else presenceTemoin(m, S);
    }
    const r = E.resultatDe(m);
    const st = globalThis.__STATS || {};
    S.matchs++;
    S.buts += r.gfA + r.gfB; S.tirs += r.A.tirs + r.B.tirs;
    for (const g of [r.gfA, r.gfB]) { if (g === 0) S.blanchissages++; if (g > 6) S.plusDe6++; }
    S.echecs += r.A.echecs + r.B.echecs;
    for (const f of [r.A, r.B]) for (const l of (f.physique || [])) { S.echecsReussis += l.echecs; S.vols += l.vols; }
    S.revirements += r.A.revirements + r.B.revirements;
    S.coupes += st.coupes || 0; S.revContact += st.revContact || 0; S.esquivesRatees += st.esquivesRatees || 0;
    for (const k of ['sol', 'pousse', 'rate']) S.contacts[k] += (st.contacts && st.contacts[k]) || 0;
    if (r.prolongation) S.prolong++;
    const g = E.gagnantDuMatch(r);
    if (g === 'A') S.victoiresA++;
    if ((g === 'A') === (a.force >= b.force)) S.victoiresFort++;
    const cle = `${Math.max(r.gfA, r.gfB)}-${Math.min(r.gfA, r.gfB)}`;
    S.pointages[cle] = (S.pointages[cle] || 0) + 1;
  }
}
S.ms = Date.now() - t0;
console.log(JSON.stringify({ cfg, S }));
