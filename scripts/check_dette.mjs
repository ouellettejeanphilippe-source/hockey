/*
 * LA DETTE (V35, docs/refonte-v35-maths-a.md ; la régression vers la moyenne). JP, 14 déc. 2026 : *plus forte plus le joueur
 * est poche* ; *ses stats droppent le reste de la saison pour faire la loi de la moyenne*. Une carte avance des buts, elle
 * n'en ajoute pas (`DETTE`, `compterLaDette`, js/sim.js). Deux parts, sans navigateur.
 *
 *   LE MOTEUR, dans une ligue du Rogue de 32 clubs (la même ligue rejouée, un visé par club, toute la saison dans le même
 *   état, pour que le tirage ne décide rien) :
 *     1. pendant l'avance, un petit marqueur marque au rythme d'un premier trio, au moins deux fois son rythme sans elle ;
 *     2. en dette, il marque nettement moins que sans elle ;
 *     3. plus forte plus il est poche : l'avance donne bien plus au petit marqueur qu'au gros.
 *   LA RUN, le robot bâtisseur en bêta (scripts/lib/run_robot.mjs), « La séquence de sa vie » (`poserLaSequence`, js/run.js) posée au dixième
 *   soir sur son attaquant habillé au plus petit vrai rythme :
 *     4. le compte tient : chaque soir habillé, sa dette bouge de ses buts moins son vrai rythme ;
 *     5. l'avance dure ses dix matchs habillés, puis la dette prend le relais ou s'éteint, jamais les deux ;
 *     6. la sauvegarde porte la dette tant qu'elle dure, et aucune sans carte ;
 *     7. la carte se pose sur un patineur à qui elle sert, jamais sur un gardien, une seule à la fois ; finie, la place se libère,
 *        jamais pour celui qui doit encore (JP, 28 déc. 2026 : *une séquence à la fois*).
 *   LE GARDIEN (`DETTE_G`), dans la même ligue, tous les gardiens de chaque club dans le même état :
 *     8. en avance il accorde moins de buts par départ que sans elle, en dette il en accorde plus.
 *   LES DEUX SŒURS, chacune dans une run en bêta :
 *     9. Le trio de l'heure pose l'avance sur au moins deux attaquants du même trio, et chacun porte sa dette ;
 *    10. Le substitut qui vole le filet se pose sur un gardien seulement, son compte suit ses buts accordés, départ par départ.
 *
 *   node scripts/check_dette.mjs          # deux minutes
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, borne, informer, verdict } from './verdict.mjs';
import { jouerLaRun } from './lib/run_robot.mjs';
import { equipeReelle } from './lib/vestiaires.mjs';
import { figer, sequencesPour, sequenceEnCours, poserLaSequence } from '../js/run.js';
import { SLOTS, getPlayerKey, activeLineup, autoRoster, registerHiddenRatings, createTeam, creerLigue, jouerJusqua, lanceeDe, DETTE, DETTE_G, avanceDuGardien } from '../js/sim.js';
import '../js/greffes.js';

const vrai = p => (p.gp > 0 ? p.g / p.gp : 0);

/* ---------- le moteur ---------- */
const DIR = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'data', 'seasons');
const SAISONS = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort(), LUS = new Map();
const shard = f => { if (!LUS.has(f)) LUS.set(f, JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))); return LUS.get(f); };
function ligue(seed, n = 32) {
  let x = seed; const rnd = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const out = [], vus = new Set();
  while (out.length < n) {
    const sh = shard(SAISONS[Math.floor(rnd() * SAISONS.length)]), tags = [...new Set(sh.players.map(p => p.t))], tag = tags[Math.floor(rnd() * tags.length)];
    if (vus.has(`${sh.season}|${tag}`)) continue;
    let un; try { un = equipeReelle(sh.season, tag); } catch { continue; }
    if (un[0].length < 12 || un[1].length < 6 || un[2].length < 2) continue;
    vus.add(`${sh.season}|${tag}`);
    const p = un.flat().map(y => ({ ...y })); p.forEach(registerHiddenRatings);
    out.push(createTeam(`${tag} ${sh.season}`, tag, autoRoster(p), { season: sh.season }));
  }
  return out;
}
/* Une saison ; un visé par club (`gros` : son attaquant au plus grand vrai rythme, sinon son troisième plus petit), tenu dans `etat` toute la saison. Rend ses buts par soir habillé. */
function saison(seed, { gros = false, etat = null } = {}) {
  const teams = ligue(seed), vises = new Set();
  for (const t of teams) { const F = Object.values(t.roster).filter(p => p && p.p !== 'G' && !/D/.test(p.p) && p.gp >= 40).sort((a, b) => vrai(a) - vrai(b)), p = gros ? F[F.length - 1] : F[Math.min(2, F.length - 1)]; if (p) vises.add(p); }
  const L = creerLigue(teams, 82, { graine: `dette:${seed}`, courbe: true });
  if (etat) for (const p of vises) p._dette = etat === 'avance' ? { n: 1e9, du: 0 } : { n: 0, du: 1e9 };
  jouerJusqua(L, Infinity);
  let b = 0, m = 0, v = 0;
  for (const jour of L.calendrier) for (const x of jour) for (const cote of ['A', 'B']) for (const p of x.feuille.alignes[cote]) if (vises.has(p)) { m++; v += vrai(p); b += x.feuille.buts.filter(y => y.cote === cote && y.marqueur === p).length; }
  return { r: b / m, v: v / m };
}
const SEEDS = [11, 23], moy = mode => { const l = SEEDS.map(s => saison(s, mode)); return { r: l.reduce((a, x) => a + x.r, 0) / l.length, v: l.reduce((a, x) => a + x.v, 0) / l.length }; };
const sans = moy(), avance = moy({ etat: 'avance' }), dette = moy({ etat: 'dette' }), grosSans = moy({ gros: true }), grosAvance = moy({ gros: true, etat: 'avance' });
const d = x => x.toFixed(3).replace('.', ',');
informer('le petit marqueur, buts par soir', `vrai rythme ${d(sans.v)} · sans carte ${d(sans.r)} · en avance ${d(avance.r)} · en dette ${d(dette.r)}`);
informer('le gros marqueur, buts par soir', `vrai rythme ${d(grosSans.v)} · sans carte ${d(grosSans.r)} · en avance ${d(grosAvance.r)}`);
borne(`en avance, le petit marqueur approche le rythme d'un premier trio (${DETTE.rythme} but par soir)`, avance.r, DETTE.rythme * 0.7, DETTE.rythme * 1.3);
exiger('en avance, il marque au moins deux fois plus que sans elle', avance.r >= 2 * sans.r, `${d(avance.r)} contre ${d(sans.r)}`);
borne('en dette, ce qu\'il marque de son rythme sans carte', dette.r / sans.r, 0.3, 0.7);
exiger('plus forte plus il est poche : l\'avance donne au moins trois fois plus au petit qu\'au gros', avance.r - sans.r >= 3 * Math.max(0, grosAvance.r - grosSans.r), `+${d(avance.r - sans.r)} contre +${d(grosAvance.r - grosSans.r)}`);

/* ---------- le gardien ---------- */
function filets(seed, etat) {
  const teams = ligue(seed), L = creerLigue(teams, 82, { graine: `dette:${seed}`, courbe: true });
  if (etat) for (const t of teams) for (const g of Object.values(t.roster)) if (g && g.p === 'G') g._dette = etat === 'avance' ? { n: 1e9, du: 0 } : { n: 0, du: 1e9 };
  jouerJusqua(L, Infinity);
  let b = 0, m = 0;
  for (const jour of L.calendrier) for (const x of jour) { b += x.feuille.gfA + x.feuille.gfB; m += 2; }
  return b / m;
}
const fil = etat => SEEDS.map(s => filets(s, etat)).reduce((a, x) => a + x, 0) / SEEDS.length, fSans = fil(), fAvance = fil('avance'), fDette = fil('dette');
informer('les gardiens, buts accordés par départ', `sans carte ${d(fSans)} · en avance ${d(fAvance)} · en dette ${d(fDette)}`);
borne('en avance, un gardien accorde moins (au plus ce que `max` permet)', fAvance / fSans, DETTE_G.max - 0.03, 0.97);
borne('en dette, il en accorde plus', fDette / fSans, 1.04, DETTE_G.rend + 0.03);

/* ---------- les deux sœurs ---------- */
process.env.SANS_SEQUENCE = '1';   // le robot n'en lance pas d'autre : le compte suit celle du juge
const sœurs = { trio: { ok: false, n: 0, memeTrio: false, encore: true, dettes: 0 }, substitut: { ok: false, patineur: true, comptes: 0, ecart: 0, cle: null, dette: null, fini: false } };
for (const cle of ['trio', 'substitut']) {
  let fait = false; const w = sœurs[cle];
  await jouerLaRun('malin', Number(process.env.GRAINE || 3), { beta: true, espion: (m, S, x) => {
    if (m === 'soir' && !fait && S.R.matchs.length >= 10) {
      fait = true;
      if (cle === 'trio') {
        const q = sequencesPour(S, 'trio')[0];
        if (!q) return;
        w.memeTrio = [1, 2, 3, 4, 0].some(u => q.eux.every(p => SLOTS.some(s => s.group === 'F' && !s.scratch && s.unit === u && S.roster[s.i] === p)));
        w.ok = poserLaSequence(S, 'trio', getPlayerKey(q.p)); w.n = q.eux.filter(p => p._dette && p._dette.n === q.matchs).length; w.encore = poserLaSequence(S, 'sequence') || poserLaSequence(S, 'substitut'); w.eux = q.eux;
      } else {
        const L = sequencesPour(S, 'substitut'), q = L[0];
        w.patineur = L.some(x => x.p.p !== 'G');
        if (!q) return;
        w.ok = poserLaSequence(S, 'substitut', getPlayerKey(q.p)); w.cle = getPlayerKey(q.p); w.dette = { ...q.p._dette }; w.f = avanceDuGardien(q.p);
      }
    }
    if (m !== 'match' || !fait) return;
    if (cle === 'trio') { if (w.eux) w.dettes = Math.max(w.dettes, w.eux.filter(p => p._dette).length); return; }
    const g = [...Object.values(S.roster), S.toi.rappelG].find(q => q && getPlayerKey(q) === w.cle);
    if (!g || !w.dette) return;
    const apres = g._dette ? { ...g._dette } : null, parti = x.feuille && [x.feuille.gardienA, x.feuille.gardienB].includes(g);
    if (parti && apres) { const ga = x.ga, attendu = w.dette.n > 0 ? ga * (1 / w.f - 1) : -ga * (1 - 1 / DETTE_G.rend); w.comptes++; w.ecart = Math.max(w.ecart, Math.abs(apres.du - w.dette.du - attendu)); }
    if (!parti && apres && apres.du !== w.dette.du) w.ecart = 1;
    if (!apres) w.fini = true;
    w.dette = apres;
  } });
}
exiger('Le trio de l\'heure : au moins deux attaquants du même trio, chacun sa dette', sœurs.trio.ok && sœurs.trio.n >= 2 && sœurs.trio.memeTrio && !sœurs.trio.encore && sœurs.trio.dettes >= 2, `posée ${sœurs.trio.ok ? 'oui' : 'non'} · ${sœurs.trio.n} en avance · une deuxième ${sœurs.trio.encore ? 'oui' : 'non'}`);
exiger('Le substitut qui vole le filet : un gardien seulement, son compte suit ses buts accordés', sœurs.substitut.ok && !sœurs.substitut.patineur && sœurs.substitut.comptes >= 5 && sœurs.substitut.ecart < 1e-9, `posée ${sœurs.substitut.ok ? 'oui' : 'non'} · ${sœurs.substitut.comptes} départs lus, écart ${sœurs.substitut.ecart.toExponential(1)}${sœurs.substitut.fini ? ' · dette rendue' : ''}`);

/* ---------- la run ---------- */
// Un homme blessé, en civil ou parti avant ses dix matchs ne prouve rien (30 déc. 2026 : blessé dès le premier soir, le compte n'avait qu'un soir) :
// on prend la graine d'après, quatre au plus ; les exigences sont les mêmes.
const SOIR = 10, N = 10, NEUF = () => ({ cle: null, v: 0, dette: null, soirs: 0, comptes: 0, ecart: 0, avant: true, garde: false, melange: false, etats: new Set(), offerte: false, posee: false, encore: true, gardien: true, perdu: false });
let pose = false, vu = NEUF(), graine = Number(process.env.GRAINE || 3);
for (let essai = 0; essai < 4; essai++, graine++) {
pose = false; vu = NEUF();
await jouerLaRun('malin', graine, { beta: true, espion: (m, S, x) => {
  if (m === 'soir' && !pose && S.R.matchs.length >= SOIR) {
    pose = true;
    figer(S); vu.avant = !S.R.joueurs.some(j => j.dt);
    const F = SLOTS.filter(s => s.group === 'F' && !s.scratch && S.roster[s.i] && S.roster[s.i].gp >= 30 && !S.toi.injured.has(S.roster[s.i])).sort((a, b) => vrai(S.roster[a.i]) - vrai(S.roster[b.i])), i = F[0].i, p = S.roster[i];
    const L = sequencesPour(S, 'sequence'), q = L.find(x => x.p === p);
    vu.offerte = !!q && q.matchs === N; vu.gardien = L.some(x => x.p.p === 'G');
    vu.posee = poserLaSequence(S, 'sequence', getPlayerKey(p)); vu.encore = poserLaSequence(S, 'trio') || poserLaSequence(S, 'sequence');
    vu.cle = getPlayerKey(p); vu.v = vrai(p); vu.dette = p._dette ? { ...p._dette } : null;
    figer(S); vu.garde = S.R.joueurs.some(j => j.k === vu.cle && j.dt && j.dt.n === N);
  }
  if (m !== 'match' || !pose) return;
  const p = Object.values(S.roster).find(q => q && getPlayerKey(q) === vu.cle);
  if (vu.soirs < N && (!p || S.toi.injured.has(p) || SLOTS.some(s => s.scratch && S.roster[s.i] === p))) vu.perdu = true;
  if (!p || !vu.dette) return;
  const apres = p._dette ? { ...p._dette } : null, b = ((x.feuille && x.feuille.buts) || []).filter(y => !y.fusillade && y.marqueur === p).length;
  // Un soir en civil ou blessé, rien ne bouge ; un soir habillé, la dette bouge de ses buts moins son vrai rythme.
  if (!apres || apres.du !== vu.dette.du) {
    vu.soirs++;
    if (apres) { vu.comptes++; vu.ecart = Math.max(vu.ecart, Math.abs(apres.du - vu.dette.du - (b - vu.v))); if (apres.n !== Math.max(0, vu.dette.n - 1)) vu.melange = true; }
    else if (vu.dette.n > 1 || vu.dette.du + b - vu.v > 1e-9) vu.melange = true;
  }
  if (apres) vu.etats.add(lanceeDe(p, p._recents));
  // Finie, la place se libère : une autre se pose, jamais sur lui tant qu'il doit.
  if (apres && apres.n <= 0 && vu.libre == null) vu.libre = !sequenceEnCours(S) && sequencesPour(S, 'sequence').length > 0 && !sequencesPour(S, 'sequence').some(x => x.p === p);
  vu.dette = apres;
} });
if (!vu.perdu) break;
}
informer('la graine lue : son homme joue ses dix matchs', `${graine}`);
exiger('le compte tient : chaque soir habillé, la dette bouge de ses buts moins son vrai rythme', vu.comptes >= N - 1 && vu.ecart < 1e-9, `${vu.comptes} soirs lus, écart ${vu.ecart.toExponential(1)}`);
// La dette prend le relais, ou l'avance s'éteint (il a tout rendu) : la règle dit les deux (l'audit des modes, 19 déc. 2026 : le code exigeait la dette).
exiger('l\'avance dure ses dix matchs habillés, puis la dette prend le relais ou s\'éteint', !vu.melange && vu.etats.has('avance') && (vu.etats.has('dette') || !vu.dette), `${[...vu.etats].join(' puis ')}${vu.dette ? ` · doit encore ${d(vu.dette.du)}` : ' · éteinte'}`);
exiger('la sauvegarde porte la dette tant qu\'elle dure, et aucune sans carte', vu.avant && vu.garde, `avant ${vu.avant ? 'aucune' : 'une clé dt'} · posée ${vu.garde ? 'gardée' : 'perdue'}`);
exiger('La séquence de sa vie se pose sur un patineur à qui elle sert, jamais sur un gardien, et une seule court à la fois', vu.offerte && vu.posee && !vu.encore && !vu.gardien, `offerte ${vu.offerte ? 'oui' : 'non'} · posée ${vu.posee ? 'oui' : 'non'} · une deuxième ${vu.encore ? 'oui' : 'non'} · au gardien ${vu.gardien ? 'oui' : 'non'}`);
exiger('finie, la place se libère pour un autre, jamais pour celui qui doit encore', vu.libre !== false, vu.libre == null ? 'il a tout rendu avant la fin' : 'libre');
verdict('La dette : une carte avance des buts, elle n\'en ajoute pas');
