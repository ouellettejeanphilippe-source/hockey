/*
 * LA SAISON COURTE DE SUR GLACE (js/glace-saison.js ; JP, 29 déc. 2026, sur carte : « Une saison courte »). Sans écran : le calendrier (chacun
 * joue chaque soir, tout le monde se voit avant de se revoir, le domicile partagé), les comptes (les points, les victoires et les défaites
 * de la ligue s'accordent), les séries (elles finissent, une seule Coupe, jamais plus de matchs que prévu), le même dé qui rend la même
 * saison, même gardée et relue à chaque soir, et le poids des cotes.
 *
 *   node scripts/check_glace_saison.mjs      (quelques secondes)
 */
import { borne, exiger, informer, verdict } from './verdict.mjs';
import { SAISON, SERIES, calendrier, classement, formatDesSeries, jouerLeSoir, matchsDe, nouvelleSaison, prochain, relireLaSaison, tirerUnMatch } from '../js/glace-saison.js';
import { FETE, accrocher, bannieresDe, commencerLaFete, dureeDeLaFete, rassembler } from '../js/glace-coupe.js';
import { L as LONG, W, avancer, nouveauMatch } from '../js/physique.js';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { generateur } from '../js/util.js';

const ligue = n => Array.from({ length: n }, (_, i) => ({ code: `C${i}`, ov: 92 - i * 20 / (n - 1 || 1) }));
/* Une saison au complet, tes matchs tirés comme les autres ; `relue` : gardée et relue entre chaque soir. */
function jouer(graine, n, { moi = 0, relue = false, annee = '1995-96', series = 'vraies' } = {}) {
  const L = ligue(n), de = generateur(graine * 7919 + 1);
  let S = nouvelleSaison({ graine: String(graine), annee, toi: L[moi].code, clubs: L, series }), p;
  while ((p = prochain(S))) {
    const o = c => S.clubs.find(x => x.code === c).ov, r = tirerUnMatch(o(S.toi), o(p.contre), de);
    jouerLeSoir(S, { pour: r.d, contre: r.v, dp: r.dp });
    if (relue) S = relireLaSaison(JSON.stringify(S));
  }
  return S;
}

console.log('\nLe calendrier');
for (const n of [14, 16, 17, 18, 21, 22, 24, 26, 27, 28, 30, 31, 32]) {   // chaque taille de ligue de 1970 à 2025
  const codes = ligue(n).map(c => c.code), C = calendrier(codes, SAISON.matchs), chez = Object.fromEntries(codes.map(c => [c, 0])), joues = { ...chez }, vus = {};
  let bon = true;
  for (const soir of C) { if (new Set(soir.flat()).size !== soir.length * 2) bon = false; for (const [d, v] of soir) { chez[d]++; joues[d]++; joues[v]++; const k = [d, v].sort().join(); vus[k] = (vus[k] || 0) + 1; } }
  exiger(`${n} clubs : une fois par soir au plus, ${SAISON.matchs} matchs chacun, jamais trois fois le même club`, bon && codes.every(c => joues[c] === SAISON.matchs) && Math.max(...Object.values(vus)) <= 2);
  borne(`${n} clubs : l'écart de matchs à domicile`, Math.max(...codes.map(c => Math.abs(chez[c] - SAISON.matchs / 2))), 0, 3);
}

console.log('\nLes comptes et les séries');
const titres = Array(24).fill(0);
for (const [annee, n] of [['1972-73', 16], ['1976-77', 18], ['1978-79', 17], ['1984-85', 21], ['1995-96', 24], ['2023-24', 32]]) for (const series of Object.keys(SERIES)) {
  const f = formatDesSeries(annee, series), max = f.gagner.reduce((a, g) => a + 2 * g - 1, 0);
  let accord = true, coupes = true, rangs = true, memes = true, dehors = true, longueur = 0;
  for (let g = 1; g <= 60; g++) {
    const S = jouer(g, n, { moi: g % n, annee, series }), F = Object.values(S.fiches), somme = k => F.reduce((a, x) => a + x[k], 0);
    if (F.some(x => matchsDe(x) !== SAISON.matchs) || somme('v') !== somme('d') + somme('dp') || somme('bp') !== somme('bc')) accord = false;
    if (!S.fin || S.series.rangs.length !== f.clubs || !S.series.rangs.includes(S.fin.coupe) || S.series.passes.length !== f.gagner.length) coupes = false;
    if (S.fin.dedans !== (S.fin.place <= f.clubs) || (S.fin.reste == null) !== (!S.fin.dedans || S.fin.coupe === S.toi)) rangs = false;
    if (S.tiens.filter(t => t.lieu === 'dehors').length !== 1) dehors = false;
    longueur = Math.max(longueur, S.tiens.length);
    if (n === 24) titres[Number(S.fin.coupe.slice(1))]++;
    if (g <= 5 && JSON.stringify(S) !== JSON.stringify(jouer(g, n, { moi: g % n, annee, series, relue: true }))) memes = false;
  }
  const q = `${annee}, ${n} clubs, ${series}`;
  exiger(`${q} : les comptes de la ligue s'accordent, un match dehors`, accord && dehors);
  exiger(`${q} : ${f.clubs} clubs, ${f.gagner.length} tours, une Coupe, et ta sortie dite juste`, coupes && rangs, `${longueur} matchs au plus`);
  borne(`${q} : le plus de matchs que tu joues`, longueur, SAISON.matchs, SAISON.matchs + max);
  exiger(`${q} : gardée et relue à chaque soir, elle finit pareille`, memes);
}
exiger('une saison abîmée ne se relit pas', relireLaSaison('{"v":1}') === null && relireLaSaison('zz') === null && relireLaSaison(null) === null);

console.log('\nLe poids des cotes');
const de = generateur(11), T = 20000; let v = 0, buts = 0;
for (let i = 0; i < T; i++) { const r = tirerUnMatch(90, 72, de); v += r.d > r.v; buts += r.d + r.v; }
borne('un club de 90 contre un de 72 gagne', v / T, 0.68, 0.82);
borne('buts par match', buts / T, 5.5, 7);
informer('la Coupe, du meilleur club au pire', titres.join(' '));
exiger('le tiers du haut gagne plus souvent que le tiers du bas', titres.slice(0, 8).reduce((a, b) => a + b) > 2 * titres.slice(16).reduce((a, b) => a + b));

console.log('\nLa Coupe (js/glace-coupe.js)');
{
  const an = shard('1976-77'), c = t => clubDeGlace(t, an.byTeam[t], an.players), e = nouveauMatch({ graine: 'coupe', A: c('MTL'), B: c('BOS'), periode: 60, humain: 'A', ia: null });
  e.match.periode = 3; e.match.reste = 0.1; e.match.pointage.A = 1; e.mej = null; e.arret = null; e.enJeu = true;
  for (let t = 0; t < 60 && !e.match.fini; t++) avancer(e, {}, 1 / 60);
  const F = commencerLaFete(e, 'A', { droite: { x: 0, y: 1 }, devant: { x: -1, y: 0 } }), miens = e.patineurs.filter(s => s.equipe === 'A'), portent = new Set();
  let dehors = 0, casse = 0, vite = 0;
  for (let t = 0; t < dureeDeLaFete(F); t += 1 / 60) {
    avancer(e, {}, 1 / 60); portent.add(F.qui);
    for (const s of F.gens) { if (Math.abs(s.x) > LONG / 2 || Math.abs(s.y) > W / 2) dehors++; if (![s.x, s.y, s.vx, s.vy].every(Number.isFinite)) casse++; vite = Math.max(vite, Math.hypot(s.vx, s.vy)); }
  }
  exiger('la fête : tout ton club sur la glace, l\'autre rentré', miens.every(s => s.surGlace) && !e.patineurs.some(s => s.equipe === 'B' && s.surGlace) && e.gardiens.find(g => g.equipe === 'B').retire);
  exiger('… la Coupe passe de main en main, une quinzaine de secondes', portent.size === FETE.porteurs && dureeDeLaFete(F) > 13 && dureeDeLaFete(F) < 18, `${portent.size} porteurs, ${dureeDeLaFete(F).toFixed(1)} s`);
  exiger('… personne ne sort de la patinoire', !dehors && !casse, `${dehors} fois dehors`);
  borne('… la pointe du plus rapide, m/s', vite, 4, 10);
  exiger('… et la photo se prend au centre, tous arrêtés', F.photo && F.gens.every(s => Math.hypot(s.x, s.y) < 9 && Math.hypot(s.vx, s.vy) < 1), `le plus loin à ${Math.max(...F.gens.map(s => Math.hypot(s.x, s.y))).toFixed(1)} m, ${Math.max(...F.gens.map(s => Math.hypot(s.vx, s.vy))).toFixed(1)} m/s`);
  const S = { toi: 'MTL', annee: '1976-77', graine: 'g1', fin: { coupe: 'MTL' } }, une = accrocher([], S);
  exiger('une bannière par saison gagnée, pas deux, aucune pour une saison perdue ou en cours', une.length === 1 && accrocher(une, S).length === 1 && !accrocher([], { ...S, fin: { coupe: 'BOS' } }).length && !accrocher([], { ...S, fin: null }).length);
  exiger('… à son club, de la plus vieille à la plus récente', bannieresDe([...accrocher(une, { ...S, annee: '1970-71', graine: 'g2' }), { club: 'BOS', annee: '1971-72' }], 'MTL').map(b => b.annee).join() === '1970-71,1976-77');
  exiger('… et celles venues d\'un autre appareil s\'ajoutent, chacune une fois', rassembler(une, [...une, { club: 'BOS', annee: '1971-72', graine: 'g3' }, null]).length === 2 && rassembler([], une).length === 1);
}
verdict();
