/*
 * UN PASSIF PAR JOUEUR (js/passifs.js, js/passifs-histoires.js ; JP, 31 déc. 2026 : *ajouter des passifs à chaque joueur* ; *une douzaine de passifs
 * par catégorie* ; sur carte : *choisis par sa vraie saison*). Sans navigateur : tous les joueurs de toutes les saisons, puis des soirs du malin.
 *
 *   LES CATÉGORIES  seize, douze passifs chacune, aucun nom deux fois dans le jeu, chaque moment et chaque effet connus du match ;
 *   LE CHOIX        chaque joueur en a un, toujours le même ; chaque passif sort, et aucun ne prend plus du cinquième de sa catégorie ;
 *   LES HISTOIRES   le joueur a bien joué cette saison-là, chaque fait a sa source, et la carte de ce joueur-là porte la sienne ;
 *   AU MATCH        une fois chacun, un seul par club et par moment, deux à six par club ; la même graine redonne le même match ;
 *   L'ÉQUILIBRE     leurs tirs marquent comme une carte, jamais à coup sûr ; avec ou sans les passifs, tu gagnes à peu près autant.
 *
 *   node scripts/check_passifs.mjs          # GRAINES=7,11 ; SOIRS=12 par run ; FOIS=4 reprises de chaque soir
 */
import { exiger, borne, informer, verdict } from './verdict.mjs';
import fs from 'node:fs';
import { SAISONS, shard } from './lib/shards.mjs';
import { soirsDuMalin, rouvrir } from './lib/run_robot.mjs';
import { preparerAuxCartes } from '../js/run.js';
import { jouerLeMatchACartes, CARTES } from '../js/combat.js';
import { getPlayerKey } from '../js/sim.js';
import { passifDe, metierDe, typeDeTrio, poidsDuTrio, TYPES, appelDe, CATEGORIES, DES_TRAITS, MOMENTS, EFFETS } from '../js/passifs.js';
import { HISTOIRES, SURNOMS, adresseDe } from '../js/passifs-histoires.js';

const dire = (l, bon) => l.slice(0, 4).join(' ; ') || bon;

/* ---------- les catégories ---------- */
const toutes = Object.values(CATEGORIES).flat(), traits = Object.values(DES_TRAITS).flat();
exiger('seize catégories, douze passifs chacune, une stat différente chacun', Object.keys(CATEGORIES).length === 16 && Object.values(CATEGORIES).every(l => l.length === 12 && new Set(l.map(x => x.stat)).size === 12), `${toutes.length} passifs`);
const noms = [...toutes.map(x => x.nom), ...traits.map(x => x[3]), ...HISTOIRES.map(x => x[2]), ...Object.values(SURNOMS).map(x => x[0]), ...Object.values(CARTES).map(x => x.nom)];
exiger('aucun nom ne sert deux fois, cartes du match comprises', new Set(noms).size === noms.length, dire(noms.filter((x, i) => noms.indexOf(x) !== i), `${noms.length} noms`));
const inconnus = [...toutes.map(x => [x.nom, x.quand, x.fait]), ...traits.map(x => [x[3], x[1], x[2]]), ...HISTOIRES.map(x => [x[2], x[3], x[4]])].filter(x => !MOMENTS[x[1]] || !EFFETS[x[2]]);
exiger('chaque passif a un moment et un effet que le match connaît', !inconnus.length, dire(inconnus.map(x => x[0]), `${Object.keys(MOMENTS).length} moments, ${Object.keys(EFFETS).length} effets`));

/* ---------- chaque joueur ---------- */
const parCat = {}, sans = [], vus = new Set(); let n = 0, legendes = 0;
for (const s of SAISONS) for (const p of shard(s).players) {
  const x = passifDe(p); n++;
  if (!x || !x.nom || !x.texte || !x.dit || /undefined|NaN|null/.test(x.texte + x.dit)) sans.push(`${p.n} ${s}`);
  else if (x.categorie) (parCat[x.categorie] ||= []).push(x.stat); else legendes++;
  if (HISTOIRES.some(h => h[0] === p.id && h[1] === s && x.nom === h[2])) vus.add(`${p.id}|${s}`);
}
exiger('chaque joueur de chaque saison a son passif, et la fiche dit pourquoi', !sans.length, dire(sans, `${n} joueurs-saisons, dont ${legendes} avec un trait ou une histoire`));
const parts = Object.entries(CATEGORIES).flatMap(([k, l]) => l.map(x => [`${k} ${x.nom}`, parCat[k].filter(s => s === x.stat).length / parCat[k].length, parCat[k].length]));
exiger('chaque passif sort', parts.every(x => x[1] > 0 || x[2] < 200), dire(parts.filter(x => !x[1] && x[2] >= 200).map(x => x[0]), `le plus rare, ${(100 * Math.min(...parts.filter(x => x[2] >= 200).map(x => x[1]))).toFixed(1)} %`));
exiger('aucun passif ne prend plus du cinquième de sa catégorie', parts.every(x => x[1] <= 0.2 || x[2] < 200), dire(parts.filter(x => x[1] > 0.2 && x[2] >= 200).map(x => `${x[0]} ${Math.round(100 * x[1])} %`), `le plus courant, ${(100 * Math.max(...parts.filter(x => x[2] >= 200).map(x => x[1]))).toFixed(1)} %`));

/* ---------- les vraies histoires ---------- */
const orphelines = HISTOIRES.filter(h => !vus.has(`${h[0]}|${h[1]}`)), sansSource = [...HISTOIRES.map(h => [h[2], h[6]]), ...Object.values(SURNOMS)].filter(x => !x[1] || !/^https:\/\/[^ ]+$/.test(adresseDe(x[1])));
exiger('chaque histoire est à un joueur qui a joué cette saison-là, et sa carte la porte', !orphelines.length, dire(orphelines.map(h => `${h[2]} (${h[0]}, ${h[1]})`), `${HISTOIRES.length} histoires`));
exiger('chaque histoire et chaque surnom a sa source', !sansSource.length, dire(sansSource.map(x => x[0]), `${HISTOIRES.length + Object.keys(SURNOMS).length} sources`));

/* ---------- ce qui sort du lot sur une saison (data/histoires.json) ---------- */
const EXPLOITS = JSON.parse(fs.readFileSync(new URL('../data/histoires.json', import.meta.url), 'utf8')), mauvais = [], doubles = [], perdus = [], parClub = new Map(); let exploits = 0;
for (const s of SAISONS) {
  const J = new Map(shard(s).players.map(p => [`${p.id}|${p.t}`, p])), vusIci = new Set();
  for (const p of shard(s).players) if (!parClub.has(`${s} ${p.t}`)) parClub.set(`${s} ${p.t}`, 0);
  for (const [id, club, nom, quand, dit] of EXPLOITS[s] || []) {
    exploits++;
    const p = J.get(`${id}|${club}`);
    if (!p) { perdus.push(`${nom} (${id}, ${club}, ${s})`); continue; }
    parClub.set(`${s} ${club}`, parClub.get(`${s} ${club}`) + 1);
    if (!MOMENTS[quand] || !/\d|[Tt]ous|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize/i.test(dit) || /undefined|NaN|\bnull\b/.test(nom + dit)) mauvais.push(`${nom} : ${dit} (${s})`);
    if (vusIci.has(`${club}|${nom}`)) doubles.push(`${nom} (${club}, ${s})`); vusIci.add(`${club}|${nom}`);
    const x = passifDe(p); if (x.exploit && (x.dit !== dit || x.quand !== quand || x.legende || !x.source)) mauvais.push(`${p.n} ${s} ne porte pas le sien`);
  }
}
const nParClub = [...parClub.values()].sort((a, b) => a - b), avecUn = nParClub.filter(n => n).length / nParClub.length;
exiger('chaque tendance est à un joueur de ce club-là, cette saison-là', !perdus.length, dire(perdus, `${exploits} tendances`));
exiger('chaque tendance a son moment et son compte, et le joueur la porte avec sa source', !mauvais.length, dire(mauvais, `${exploits} lus`));
exiger('deux joueurs d\'un même club n\'ont jamais le même nom de tendance', !doubles.length, dire(doubles, `${parClub.size} clubs-saisons`));
borne('clubs-saisons avec au moins une tendance', 100 * avecUn, 80, 100, ' %');
informer('par club et par saison', `${(exploits / parClub.size).toFixed(1)} en moyenne, de ${nParClub[0]} à ${nParClub.at(-1)}`);

/* ---------- au match ---------- */
const GRAINES = (process.env.GRAINES || '7,11').split(',').map(Number), SOIRS = Number(process.env.SOIRS || 12), FOIS = Number(process.env.FOIS || 10);
const soirs = []; for (const g of GRAINES) soirs.push(...await soirsDuMalin(g, SOIRS));
const jouer = (R, i, passifs) => { const P = preparerAuxCartes(rouvrir(R)); P.graine += `:p${i}`; if (passifs) P.passifs = passifs; return [jouerLeMatchACartes(P), P.humain]; };
const issue = M => JSON.stringify([M.pointage, M.lignes.map(l => [l.t, l.texte, l.passif && l.passif.nom])]);
let partis = 0, clubs = 0, tirs = 0, buts = 0, avec = 0, sansEux = 0, matchs = 0, plus = 0; const deux = [], pareil = [], muets = [], horsTrio = []; let appeles = 0;
soirs.forEach((R, k) => { for (let i = 0; i < FOIS; i++) {
  const [M, h] = jouer(R, i), [N] = jouer(R, i, () => 0); matchs++;
  avec += M.vainqueur === h; sansEux += N.vainqueur === h; plus += M.pointage.A + M.pointage.B - N.pointage.A - N.pointage.B;
  if (!i && issue(M) !== issue(jouer(R, i)[0])) pareil.push(`soir ${k}`);
  for (const c of ['A', 'B']) {
    const L = M[c].passifsDuSoir; clubs++; partis += L.length;
    if (new Set(L.map(x => x.p)).size !== L.length) deux.push(`soir ${k}`);
    for (const x of L) { if (['tir', 'passe', 'echappee'].includes(x.fait)) { tirs++; buts += !!x.but; } if (!M.lignes.some(l => l.passif && l.passif.p === x.p)) muets.push(`${x.nom} (${x.fait}), soir ${k}`); }
    // Le relais : l'appelé fait le métier qui suit (`appelDe` ne cherche que dans le trio) ; un vrai coéquipier se trouve sans ça, chez toi seulement.
    for (const x of L.filter(y => y.appele)) {
      const q = x.appele, suit = { recupere: 'passe', passe: 'tire' }[metierDe(q)] === metierDe(x.p), ami = c === h && q.t === x.p.t && q.s === x.p.s;
      appeles++; if (!(suit || ami)) horsTrio.push(`${q.n} appelle ${x.p.n}, soir ${k}`);
    }
    if (N[c].passifsDuSoir.length) deux.push('un passif part quand ils sont coupés');
  }
} });
exiger('un passif n\'appelle que le suivant de son trio', !horsTrio.length && appeles > 0, dire(horsTrio, `${appeles} relais`));
/* Lu sur de vrais joueurs d'une saison : un de chaque métier, trois du même, deux d'un même club. */
const avants = [...new Map(soirs.flatMap(R => { const P = preparerAuxCartes(rouvrir(R)); return ['A', 'B'].flatMap(c => P[c].U.F.flat()); }).map(p => [getPlayerKey(p), p])).values()];
const seuls = avants.filter((p, i) => avants.findIndex(q => q.t === p.t && q.s === p.s) === i), de = m => seuls.filter(p => metierDe(p) === m);
const [R1, P1, T1] = ['recupere', 'passe', 'tire'].map(m => de(m)[0]), T = de('tire'), memeClub = p => avants.filter(q => q.t === p.t && q.s === p.s), club = memeClub(avants.find(p => memeClub(p).length > 2)), libre = () => true;
const [R2, P2, T2, V1, V2] = [de('recupere')[1], de('passe')[1], T[1], ...avants.filter(p => metierDe(p) === 'reveille')];
exiger('un trio de trois métiers fait le relais, de vrais coéquipiers s\'entendent, chez toi seulement', appelDe([R1, P1, T1], R1, libre)[0] === P1 && appelDe([R1, P1, T1], P1, libre)[0] === T1
  && !appelDe([R1, P1, T1], T1, libre) && !appelDe(T.slice(0, 3), T[0], libre) && appelDe(club.slice(0, 3), club[0], libre)[1] === 1 && !(appelDe(club.slice(0, 3), club[0], libre, false)?.[1] === 1 && !passifDe(club[0]).legende), `${seuls.length} avants de clubs différents`);
// Les cinq types (JP, 2 janv. 2027) : deux du même métier suffisent, un de chaque fait le relais, l'ordre ne compte pas, un trio sans paire n'en a pas.
const cas = [[[R1, P1, T1], 'relais'], [[T1, R1, T2], 'tire'], [[T1, T2, V1], 'tire'], [[P1, P2, T1], 'passe'], [[R1, R2, P1], 'recupere'], [[V1, V2, T1], 'reveille'], [[V1, T1, P1], null], [[T1, null, T2], 'tire'], [[T1], null]];
const faux = cas.filter(([l, cle]) => [l, l.slice().reverse()].some(x => typeDeTrio(x) !== cle));
exiger('cinq types de trios, lus des trois métiers seulement', !faux.length && Object.keys(TYPES).length === 5, dire(faux.map(([l, cle]) => `${cle} : ${typeDeTrio(l)}`), Object.values(TYPES).map(x => x.nom).join(', ')));
const pc = x => `${x > 1 ? '+' : '−'}${Math.round(100 * Math.abs(x - 1))} %`, menteurs = Object.values(TYPES).filter(x => !Object.values(x.k).every(k => `${x.plus} ${x.moins}`.includes(pc(k))));
exiger('chaque type a un plus et un moins, et l\'écran dit les vrais chiffres', !menteurs.length && Object.entries(TYPES).every(([k, x]) => x.plus && (k === 'relais' || (x.moins && Object.keys(x.k).length === 2))) && poidsDuTrio([R1, P1, T1], 'tirs') === 1, menteurs.map(x => x.nom).join(', '));
exiger('un passif part une fois par match au plus', !deux.length, dire(deux, `${partis} partis en ${matchs} matchs`));
exiger('un passif qui part se lit dans le fil, avec celui qui l\'a', !muets.length, dire(muets, `${partis} lignes`));
exiger('la même graine redonne le même match', !pareil.length, dire(pareil, `${soirs.length} soirs rejoués`));
borne('passifs par club et par match', partis / clubs, 2, 6);
borne('un tir de passif marque', 100 * buts / tirs, 5, 25, ' %');
borne('tes victoires, avec moins sans les passifs', 100 * (avec - sansEux) / matchs, -12, 12, ' points');
informer('la mesure', `${matchs} matchs, ${(plus / matchs).toFixed(2)} but de plus par match avec les passifs, les deux clubs ensemble`);
verdict('Les passifs');
