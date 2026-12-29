/*
 * SUR GLACE — UNE COTE AFFICHÉE EST JOUÉE (20 déc. 2026 ; JP, règle ferme, avec la fiche du joueur : *n'affiche que ce que
 * le moteur de glace lit vraiment*). La fiche (js/cotes-sur-100.js `FICHE`, `ficheDuJoueur`) :
 *
 *   chaque ligne bouge   la cote sur 20 (ou le fait : le poids, la main, le trait, les punitions) changée, chacun des
 *                        paramètres qu'elle annonce change (js/physique.js `parametresDuPatineur`, `parametresDuGardien`) ;
 *   le moteur les lit    chacun de ces paramètres est lu par le moteur (`.p.<paramètre>` dans js/physique.js), ou la masse ;
 *   rien n'est caché     chaque paramètre que le moteur lit d'un joueur vient d'une ligne de la fiche ;
 *   les tuiles aussi     les cotes des tuiles (`joueurSur100` : TIR, JEU, VIT, DÉF, ROB, ARR) sont des lignes de la fiche ;
 *   une vraie fiche      un vrai joueur (Wayne Gretzky, 1984-85 ; Patrick Roy, 1993-94) : ses cotes sur 100, ses faits ;
 *   l'IA aussi           ce que l'IA lit d'un joueur (js/glace-ia.js `coteDe(s, '<clé>')`, le paramètre `cotes.<clé>` ; le lot 5,
 *                        21 déc. 2026) est sur la fiche, sa ligne dit « le placement », et la décision de l'IA bouge pour vrai :
 *                        une scène par cote lue, la même rejouée à 6 et à 16.
 *
 *   node scripts/check_fiche.mjs      (une seconde)
 */
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { shard } from './lib/shards.mjs';
import { parametresDuPatineur, parametresDuGardien, nouveauMatch, avancer, surGlace, BLEUE, LIGNE_BUT } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { TRAITS_GLACE, poserLesTraits } from '../js/glace-traits.js';
import { FICHE, ficheDuJoueur, joueurSur100, lireLeJoueur, surVingt, rangDeSaison, traitsDeGlace, alignementDeGlace } from '../js/cotes-sur-100.js';
import { finitionDeSaison, coupsDe, COUP_MOYEN, badgesDe, copieDeJoueur } from '../js/sim.js';
import { getTraits } from '../js/traits.js';
import { passesRelatives } from '../js/ratings.js';
import { statsDeTable } from '../js/table.js';

const source = fs.readFileSync(new URL('../js/physique.js', import.meta.url), 'utf8');
const lu = new Set([...source.matchAll(/\.p\.(\w+)/g)].map(m => m[1]));
lu.add('masse');   // la masse passe du paramètre au patineur (`patineur`, js/physique.js : `masse: p.masse`), lue en échec
// ce que l'IA lit d'un joueur : ses cotes sur 20 (`cotes.<clé>`)
const sourceIA = fs.readFileSync(new URL('../js/glace-ia.js', import.meta.url), 'utf8');
const luIA = new Set([...sourceIA.matchAll(/coteDe\(\w+, '(\w+)'\)/g)].map(m => `cotes.${m[1]}`));
for (const p of luIA) lu.add(p);
// un paramètre, ou un chemin dans un paramètre (`cotes.defense`)
const val = (o, p) => p.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
// les paramètres d'un joueur, les objets dépliés (`cotes` → `cotes.tir`, `cotes.jeu`, `cotes.defense`)
const chemins = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? Object.keys(v).map(j => `${k}.${j}`) : [k]));
const base = { cote: 10, tir: 10, jeu: 10, defense: 10, robustesse: 10, poidsLb: 200, main: 'G', pim: 1, finition: 10, creation: 10, gabarit: 1, coups: 10, avantage: 10, desavantage: 10, fo: 3, so: 4 };
const autre = { cote: 15, tir: 15, jeu: 15, defense: 15, robustesse: 15, poidsLb: 230, main: 'D', pim: 3, arrets: 15, finition: 15, creation: 15, gabarit: 0, coups: 15, avantage: 15, desavantage: 15, fo: 5, so: 6 };
const bouge = (param, cle, ligne) => {
  const fautes = [];
  for (const p of ligne.params) {
    const a = val(param({ ...base, arrets: 10 }), p), b = val(param({ ...base, arrets: 10, [cle]: autre[cle] }), p);
    if (a === b) fautes.push(`${ligne.mot} ne bouge pas ${p}`);
    if (!lu.has(p)) fautes.push(`${p} (${ligne.mot}) n'est lu nulle part`);
  }
  return fautes;
};
const fautes = [
  ...FICHE.patineur.flatMap(l => bouge(parametresDuPatineur, l.cle, l)),
  ...FICHE.faits.flatMap(l => bouge(parametresDuPatineur, l.cle, l)),
  ...FICHE.gardien.flatMap(l => bouge(parametresDuGardien, l.cle, l)),
];
exiger('chaque ligne de la fiche fait bouger ce qu\'elle annonce, et le moteur le lit', !fautes.length, fautes.join(' ; ') || `${FICHE.patineur.length} cotes de patineur, ${FICHE.faits.length} faits, ${FICHE.gardien.length} de gardien`);

// rien de caché : ce que le moteur lit d'un joueur vient d'une ligne
const annonces = new Set([...FICHE.patineur, ...FICHE.faits, ...FICHE.gardien].flatMap(l => l.params));
const caches = [...chemins(parametresDuPatineur()), ...chemins(parametresDuGardien())].filter(p => lu.has(p) && !annonces.has(p))
  // ce qui ne dépend d'aucun joueur (le même pour tous) n'a rien à montrer
  .filter(p => [parametresDuPatineur, parametresDuGardien].some(f => { const k = chemins(f()); return k.includes(p) && val(f({ ...base, arrets: 10 }), p) !== val(f({ ...autre }), p); }));
exiger('rien de ce que le moteur ou l\'IA lit d\'un joueur n\'est caché', !caches.length, caches.join(', ') || 'chaque paramètre lu vient d\'une ligne');

// LES TRAITS DU ROGUE (JP, 28 déc. 2026 : *les stats et traits du Rogue, ça devrait être fitted avec le Sur glace* ; *plus gros impacts*)
{
  const fautesT = [], base0 = { patineur: parametresDuPatineur(base), gardien: parametresDuGardien() };
  for (const [g, table] of Object.entries(TRAITS_GLACE)) for (const [cle, t] of Object.entries(table)) {
    const gg = g === 'reputations' ? (['VEZINA', 'VOLEUR'].includes(cle) ? 'G' : 'F') : g, o = gg === 'G' ? base0.gardien : base0.patineur;
    const p = poserLesTraits(o, [{ cle, g: gg, force: 1 }]);
    for (const k of Object.keys(t.params)) { if (!(val(p, k) !== val(o, k))) fautesT.push(`${cle} ne bouge pas ${k}`); if (!lu.has(k)) fautesT.push(`${k} (${cle}) n'est lu nulle part`); }
    if (!Object.keys(t.params).length && !new RegExp(`traits\\?\\.${cle}|'${cle}'`).test(source + sourceIA)) fautesT.push(`${cle} ne fait rien`);
  }
  exiger('chaque trait du Rogue fait bouger ce qu\'il annonce, et le moteur le lit', !fautesT.length, fautesT.join(' ; ') || `${Object.values(TRAITS_GLACE).reduce((n, t) => n + Object.keys(t).length, 0)} traits`);
  let n = 0, avec = 0, trop = 0, neufs = 0;
  for (const s of ['1984-85', '2021-22']) {
    const e = shard(s);
    for (const t of Object.keys(e.byTeam)) { const al = alignementDeGlace(e.byTeam[t].map(copieDeJoueur));
      for (const p of [...al.trios.flat(), ...al.paires.flat()]) if (p) { const l = traitsDeGlace(p), rogue = new Set([...badgesDe(p).map(b => b.cle), ...getTraits(p).map(x => x.cle)]); n++; if (l.length) avec++; if (l.length > 3) trop++; neufs += l.filter(x => !rogue.has(x.cle)).length; } }
  }
  exiger('ceux qui se démarquent ont un trait, trois au plus, environ deux joueurs habillés sur trois (JP, sur carte)', !trop && avec / n > 0.55 && avec / n < 0.75, `${Math.round(100 * avec / n)} % de ${n}`);
  exiger('… et aucun n\'est inventé : tous sont sur sa carte au Rogue', !neufs, `${neufs} de trop`);
}

// L'IA AUSSI (le lot 5) : chaque cote qu'elle lit a sa ligne, qui dit « le placement », et la décision de l'IA bouge pour vrai.
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + i, nom: `${tag} ${poste}`, poste, ligne: 0, p: parametresDuPatineur() })),
  ...[0, 1].map(i => ({ id: k0 + 20 + i, nom: `${tag} D${i}`, poste: 'D', ligne: 0, p: parametresDuPatineur() })),
], gardien: { nom: `${tag} G`, p: parametresDuGardien() } });
// Une scène de l'IA : A défend son filet (u < 0) ; `placer(e, a, A, B)` met chacun à sa place et rend [qui décide, qui reçoit la cote].
function scene(placer, cle, c) {
  const e = nouveauMatch({ graine: `fiche-${cle}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, ia: decisionIA });
  for (let t = 0; t < 0.6; t += 1 / 60) avancer(e, {}, 1 / 60);
  e.mej = null; e.enJeu = true;
  const a = e.equipes.A.attaque, A = surGlace(e, 'A'), B = surGlace(e, 'B');
  for (const s of [...A, ...B]) Object.assign(s, { x: a * 20, y: -8 + 3 * (A.includes(s) ? A.indexOf(s) : B.indexOf(s)), vx: 0, vy: 0, cap: 0, priseT: -10 });
  const [qui, lu2] = placer(e, a, A, B);
  lu2.p = { ...lu2.p, cotes: { ...lu2.p.cotes, [cle]: c } };
  const d = decisionIA(e, qui);
  return { x: Math.round(d.x * 1000) / 1000, y: Math.round(d.y * 1000) / 1000 };
}
const porter = (e, s) => Object.assign(e.rondelle, { x: s.x + Math.cos(s.cap) * 0.9, y: s.y + Math.sin(s.cap) * 0.9, vx: s.vx, vy: s.vy, z: 0, vz: 0, porteur: s.id, dernier: { equipe: s.equipe, id: s.id, t: e.t } });
const SCENES = {
  // le dernier défenseur : l'attaquant le plus avancé descend vers notre filet, un coéquipier chasse le porteur ; sa Défense règle
  // la profondeur qu'il garde (`ECART_D`)
  defense: (e, a, A, B) => {
    const D = A.find(s => s.poste === 'D'), C = A.find(s => s.poste === 'C'), P = B.find(s => s.poste === 'C'), X = B.find(s => s.poste === 'AG');
    Object.assign(P, { x: a * 2, y: 0, cap: a > 0 ? Math.PI : 0 }); porter(e, P);
    Object.assign(C, { x: a * 1, y: 1 });
    Object.assign(X, { x: -a * 6, y: 5, vx: -a * 4 });
    Object.assign(D, { x: -a * 10, y: -3 });
    return [D, D];
  },
  // l'homme dangereux : trois des nôtres sont tombés, notre ailier est seul devant deux adversaires sans la rondelle, chez nous ;
  // le plus proche est coté 10, l'autre un peu plus loin : son Tir dit lequel l'ailier prend, l'autre reste libre
  tir: (e, a, A, B) => {
    const C = A.find(s => s.poste === 'C'), AG = A.find(s => s.poste === 'AG'), P = B.find(s => s.poste === 'C'), T1 = B.find(s => s.poste === 'AG'), T2 = B.find(s => s.poste === 'AD');
    for (const s of A) if (s !== C && s !== AG) s.auSol = 1;
    Object.assign(P, { x: -a * 9, y: 0, cap: a > 0 ? Math.PI : 0 }); porter(e, P);
    Object.assign(C, { x: -a * 10.5, y: 0 });
    Object.assign(AG, { x: -a * 15, y: 0.6 });
    Object.assign(T1, { x: -a * 15, y: 5 });
    Object.assign(T2, { x: -a * 15, y: -5 });
    return [AG, T2];
  },
  // se démarquer : notre défenseur monte avec la rondelle (un avant vient l'appuyer, un autre part à la bleue depuis le 24 déc. 2026), le troisième a fini sa course et un couvreur est revenu sur lui ; son Jeu
  // dit combien de temps il attend avant de repartir (`COURSE.pause`)
  jeu: (e, a, A, B) => {
    const C = A.find(s => s.poste === 'D'), M = B.find(s => s.poste === 'D');
    Object.assign(C, { x: a * 5, y: -8, cap: a > 0 ? 0 : Math.PI, priseT: e.t - 1.5 }); porter(e, C);
    A.filter(s => s !== C).forEach((s, i) => Object.assign(s, { x: a * (12 + 2 * i), y: 8 - 3 * i }));
    for (const s of A) if (s !== C) decisionIA(e, s);
    const S = A.find(s => s !== C && s.poste !== 'D' && s.memo && s.memo.course), c = S.memo.course;
    Object.assign(S, { x: c.x, y: c.y });
    Object.assign(M, { x: c.x + a * 0.5, y: c.y });
    c.rendu = e.t - 0.35;
    return [S, S];
  },
  // la boîte du désavantage : A joue à quatre (son ailier droit au cachot), B a la rondelle à la pointe de notre zone ; un
  // défenseur de la boîte, loin du porteur, ne chasse pas : sa DN dit où il se tient (`BOITE_DN`). La situation, comme
  // `enSituation` (js/physique.js) la pose à chaque pas.
  dn: (e, a, A, B) => {
    const AD = A.find(s => s.poste === 'AD'), AG = A.find(s => s.poste === 'AG'), D = A.find(s => s.poste === 'D'), P = B.find(s => s.poste === 'D');
    Object.assign(AD, { surGlace: false, boxe: true, x: 3, y: -20 });
    e.match.penalites.push({ id: AD.id, equipe: 'A', genre: 'accrochage', reste: 20, avantage: 20 });
    Object.assign(P, { x: -a * (BLEUE + 1.5), y: 6, cap: a > 0 ? Math.PI : 0 }); porter(e, P);
    Object.assign(AG, { x: -a * (BLEUE + 4), y: 5 });
    Object.assign(D, { x: -a * (LIGNE_BUT - 4), y: -3 });
    for (const s of surGlace(e, 'A')) s.situ = 'dn';
    return [D, D];
  },
};
const fautesIA = [...luIA].flatMap(p => {
  const k = p.split('.')[1], ligne = FICHE.patineur.find(l => l.params.includes(p));
  if (!ligne) return [`${p} : aucune ligne de la fiche`];
  if (!/placement/.test(ligne.joue)) return [`${ligne.mot} ne dit pas « le placement »`];
  if (!SCENES[k]) return [`${p} : aucune scène`];
  const bas = scene(SCENES[k], k, 6), haut = scene(SCENES[k], k, 16);
  informer(`l'IA, ${ligne.mot} à 6 puis à 16 : sa décision`, `(${bas.x}, ${bas.y}) puis (${haut.x}, ${haut.y})`);
  return bas.x === haut.x && bas.y === haut.y ? [`${ligne.mot} : la décision de l'IA ne bouge pas`] : [];
});
exiger('chaque cote que l\'IA lit est sur la fiche, sa ligne dit « le placement », et sa décision bouge pour vrai (une scène à 6 et à 16)', luIA.size > 0 && !fautesIA.length, fautesIA.join(' ; ') || [...luIA].join(', '));

// les tuiles des trios et de la pause
const MOTS = { TIR: 'tir', JEU: 'jeu', VIT: 'cote', 'DÉF': 'defense', ROB: 'robustesse', ARR: 'arrets' };
const tuiles = ['F', 'D', 'G'].flatMap(p => joueurSur100({ ...base, arrets: 10 }, p).cotes.map(([m]) => m));
const cles = new Set([...FICHE.patineur, ...FICHE.gardien].map(l => l.cle));
exiger('les cotes des tuiles sont des lignes de la fiche', tuiles.every(m => cles.has(MOTS[m])), [...new Set(tuiles)].join(', '));

// deux vrais joueurs
const vrai = (s, nom, poste) => { const e = shard(s), p = e.players.find(x => x.n === nom); return p ? ficheDuJoueur(lireLeJoueur(p, e.players), poste) : null; };
const wg = vrai('1984-85', 'Wayne Gretzky', 'F'), pr = vrai('1993-94', 'Patrick Roy', 'G');
const dire = f => `OV ${f.ov} · ${f.cotes.map(c => `${c.mot} ${c.n}`).join(', ')}${f.faits.length ? ` · ${f.faits.map(x => `${x.mot} ${x.v}`).join(', ')}` : ''}`;
if (wg) informer('Wayne Gretzky, 1984-85', dire(wg));
if (pr) informer('Patrick Roy, 1993-94', dire(pr));
exiger('une vraie fiche : toutes ses cotes sur 100, entre 40 et 99, et ses faits dits', !!wg && !!pr && [...wg.cotes, ...pr.cotes].every(c => Number.isInteger(c.n) && c.n >= 40 && c.n <= 99) && wg.faits.some(f => f.mot === 'Poids') && pr.faits.length > 0 && pr.faits.every(f => /arrêts|vite|filet|retours/.test(f.joue)),
  wg && pr ? `${wg.cotes.length} cotes et ${wg.faits.length} faits ; ${pr.cotes.length} cote de gardien` : 'introuvables');
// LES COTES DU MOTEUR DE SAISON (JP, 21 déc. 2026 : la même cote pour le même geste dans les trois modes) : la précision vient de
// la finition (`finitionDeSaison`), la passe de la création (`passesRelatives`) — et, chez de vrais joueurs d'une même saison, le
// meilleur finisseur vise plus juste que le pire, le meilleur passeur passe plus juste que le pire
{
  const e = shard('2003-04'), J = e.players.filter(p => p.p !== 'G' && (p.gp || 0) >= 40 && (p.sh || 0) >= 60), lus = J.map(p => ({ p, j: lireLeJoueur(p, e.players) }));
  const par = (k, f) => lus.slice().sort((a, b) => a.j[k] - b.j[k]).filter((x, i, l) => i === 0 || i === l.length - 1).map(x => ({ ...x, q: parametresDuPatineur(x.j)[f] }));
  const [pf, mf] = par('finition', 'precision'), [pc, mc] = par('creation', 'passe');
  // leur rang dans la saison, à leur poste (`rangDeSaison`, 23 déc. 2026 ; `surVingt` du rapport à la ligue avant)
  const memes = lus.every(({ p, j }) => j.finition === rangDeSaison(p, e.players, 'finition') && j.creation === rangDeSaison(p, e.players, 'creation'));
  exiger('la précision et la passe viennent du moteur de saison (sa finition, sa création), et le meilleur vise et passe plus juste que le pire',
    memes && mf.q < pf.q && mc.q < pc.q,
    `${mf.p.n} ${mf.j.finition} sur 20, écart ×${mf.q.toFixed(2)} contre ${pf.p.n} ${pf.j.finition}, ×${pf.q.toFixed(2)} ; ${mc.p.n} ${mc.j.creation}, passe ×${mc.q.toFixed(2)} contre ${pc.p.n} ${pc.j.creation}, ×${pc.q.toFixed(2)}`);
}
// LE DÉPART PAR LE PROFIL (JP, 21 déc. 2026, sur carte : *Par le profil*) : le gabarit que Sur table lit (`gb`, sa taille et son
// poids en tiers de sa saison) fait le départ ; chez de vrais patineurs d'une même saison, chaque petit part plus vite que
// chaque matador, quelle que soit sa cote
{
  const e = shard('2003-04'), J = e.players.filter(p => p.p !== 'G' && (p.gp || 0) >= 40).map(p => ({ p, j: lireLeJoueur(p, e.players) }));
  const accel = g => J.filter(x => x.j.gabarit === g).map(x => parametresDuPatineur(x.j).accel);
  const [pe, mo, ma] = [0, 1, 2].map(accel), memes = J.every(x => x.j.gabarit === x.p.gb);
  exiger('le départ vient du gabarit (sa taille et son poids) : le petit part plus vite que le matador',
    memes && pe.length && ma.length && Math.min(...pe) > Math.max(...mo) && Math.min(...mo) > Math.max(...ma),
    `${pe.length} petits ×${(Math.min(...pe) / 27).toFixed(2)}, ${mo.length} moyens ×${(mo[0] / 27).toFixed(2)}, ${ma.length} matadors ×${(Math.max(...ma) / 27).toFixed(2)}`);
}
// LA MISE EN ÉCHEC (JP, 21 déc. 2026 : les cotes qui existent) : ses coups par match, la cote du moteur de saison (`coupsDe` :
// comptés dès 2005-06, estimés avant) ; aux deux époques, le plus gros frappeur renverse à une arrivée plus lente que le plus doux
{
  const dire = [];
  let ok = true;
  for (const s of ['1984-85', '2015-16']) {
    const e = shard(s), J = e.players.filter(p => p.p !== 'G' && (p.gp || 0) >= 40).map(p => ({ p, j: lireLeJoueur(p, e.players) })).sort((a, b) => a.j.coups - b.j.coups);
    const [doux, dur] = [J[0], J[J.length - 1]], ed = parametresDuPatineur(doux.j).echec, eu = parametresDuPatineur(dur.j).echec;
    ok = ok && eu > ed && J.every(x => x.j.coups === Math.round(Math.max(1, Math.min(20, 10 + 5 * Math.log2(coupsDe(x.p) / COUP_MOYEN))) * 10) / 10);
    dire.push(`${s} : ${dur.p.n} ${dur.j.coups} sur 20, ×${eu.toFixed(2)} contre ${doux.p.n} ${doux.j.coups}, ×${ed.toFixed(2)}`);
  }
  exiger('la mise en échec vient du moteur de saison (ses coups par match), et le plus gros frappeur renverse plus facilement', ok, dire.join(' ; '));
}
// LES MISES AU JEU ET LE SOUFFLE DE SUR TABLE (JP, 21 déc. 2026) : FO et SO sont les chiffres de son pion (`statsDeTable`) ; le plus
// fort aux mises au jeu y gagne, le meilleur souffle s'use moins
{
  const e = shard('2003-04'), J = e.players.filter(p => p.p !== 'G' && (p.gp || 0) >= 40).map(p => ({ p, j: lireLeJoueur(p, e.players) }));
  const memes = J.every(x => { const t = statsDeTable(x.p); return x.j.fo === t.FO && x.j.so === t.SO; });
  const par = k => J.slice().sort((a, b) => a.j[k] - b.j[k]), fo = par('fo'), so = par('so');
  const [fb, fh, sb, sh] = [fo[0], fo[fo.length - 1], so[0], so[so.length - 1]].map(x => ({ ...x, q: parametresDuPatineur(x.j) }));
  exiger('les mises au jeu viennent de FO, le souffle de SO (le pion de Sur table) : le plus fort gagne plus de mises au jeu, le meilleur souffle s\'use moins',
    memes && fh.q.mej > fb.q.mej && sh.q.usure < sb.q.usure,
    `${fh.p.n} FO ${fh.j.fo} (×${fh.q.mej.toFixed(2)}) contre ${fb.p.n} FO ${fb.j.fo} (×${fb.q.mej.toFixed(2)}) ; ${sh.p.n} SO ${sh.j.so} (usure ×${sh.q.usure.toFixed(2)}) contre ${sb.p.n} SO ${sb.j.so} (×${sb.q.usure.toFixed(2)})`);
}
verdict('Sur glace - une cote affichée est jouée');
