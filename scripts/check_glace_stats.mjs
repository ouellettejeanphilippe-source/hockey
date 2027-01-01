/*
 * SUR GLACE, LES STATS DE TES JOUEURS (js/glace-stats.js ; JP, 31 déc. 2026, sur carte : « Les stats de tes joueurs »). De vrais matchs du
 * moteur, joués dans une vraie saison : ce que la saison additionne est ce que chaque match a écrit à son journal ; puis les trophées, le
 * joueur chaud et la saison commencée avant.
 *
 *   node scripts/check_glace_stats.mjs      (une demi-minute ; GLACE_MATCHS, 8 par défaut)
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLeSoir, nouvelleSaison, prochain, relireLaSaison } from '../js/glace-saison.js';
import { CHAUD, efficacite, meneurs, motDuChaud, motDuManque, noterLesJoueurs, trophees } from '../js/glace-stats.js';
import { avancer, nouveauMatch } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';

const E = shard('1976-77'), club = t => clubDeGlace(t, E.byTeam[t], E.players), N = +(process.env.GLACE_MATCHS || 8);
const vrai = id => { const p = E.byTeam.MTL.find(x => x.id === id); return p?.gp && p.g != null ? [p.gp, p.g, p.pt] : null; };
const neuve = () => nouvelleSaison({ graine: 'stats', annee: '1976-77', toi: 'MTL', clubs: Object.keys(E.byTeam).map((code, i) => ({ code, ov: 90 - i })) });

console.log('\nDe vrais matchs');
let S = neuve();
const J = { buts: 0, aides: 0, tirs: 0, contre: 0, arrets: 0 };
for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `stats-${g}`, A: club('MTL'), B: club(prochain(S).contre), periode: 60, humain: null, ia: decisionIA }), M = e.match;
  while (!M.fini) avancer(e, {}, 1 / 60);
  jouerLeSoir(S, { pour: M.pointage.A, contre: M.pointage.B, dp: !!(M.prolongation || M.fusillade) });
  noterLesJoueurs(S, e, 'A', vrai);
  const miens = M.journal.filter(j => j.equipe === 'A' && !j.fusillade && j.qui);
  J.buts += miens.length; J.aides += miens.reduce((a, j) => a + j.aides.length, 0); J.contre += M.journal.filter(j => j.equipe === 'B' && !j.fusillade).length;
  J.tirs += e.patineurs.filter(s => s.equipe === 'A').reduce((a, s) => a + s.stats.tirs, 0); J.arrets += e.gardiens.find(x => x.equipe === 'A').arrets + (e.equipes.A.auxiliaire?.arrets || 0);
  S = relireLaSaison(JSON.stringify(S));   // gardée et relue entre chaque soir
}
const { patineurs: P, gardiens: G } = meneurs(S, 'saison'), somme = (L, i) => L.reduce((a, x) => a + x.l[i], 0);
informer('les trois premiers', P.slice(0, 3).map(x => `${x.n} ${x.l[1]} B ${x.l[2]} A`).join(', '));
exiger('les buts, les passes et les tirs de tes joueurs sont ceux des journaux', somme(P, 1) === J.buts && somme(P, 2) === J.aides && somme(P, 3) === J.tirs, `${somme(P, 1)} buts sur ${J.buts}, ${somme(P, 2)} passes sur ${J.aides}`);
exiger('les arrêts et les buts contre de tes gardiens aussi', somme(G, 1) === J.arrets && somme(G, 2) >= J.contre - N && somme(G, 2) <= J.contre, `${somme(G, 2)} accordés sur ${J.contre}`);
exiger('dix-huit patineurs, chacun de tous les matchs, du plus de points au moins', P.length === 18 && P.every(x => x.l[0] === N) && P.every((x, i) => !i || P[i - 1].l[1] + P[i - 1].l[2] >= x.l[1] + x.l[2]));
exiger('la saison au complet reste légère à synchroniser', JSON.stringify(S.joueurs).length < 4000, `${JSON.stringify(S.joueurs).length} caractères`);
exiger('rien en séries avant les séries', !meneurs(S, 'series').patineurs.length);

console.log('\nLes trophées, le joueur chaud, la saison déjà partie');
const faux = (L, mats = {}) => ({ etat: { patineurs: L.map(([visage, poste, buts, aides]) => ({ equipe: 'A', visage, nom: visage, poste, stats: { buts, aides, tirs: buts + 2 } })), gardiens: [{ equipe: 'A', visage: 'Mur', nom: 'Mur', arrets: 20, contre: mats.contre || 0 }], equipes: { A: { auxiliaire: { visage: 'Banc', nom: 'Banc', arrets: 0, contre: 0 } } }, match: { journal: Array.from({ length: mats.contre || 0 }, () => ({ equipe: 'B' })) } } });
const soir = (T, L, m) => noterLesJoueurs(T, faux(L, m).etat, 'A', id => (id === 'Un' ? [80, 56, 136] : null));
const T = { tiens: [{}] };
soir(T, [['Un', 'C', 2, 2], ['Deux', 'AD', 1, 0], ['Trois', 'D', 0, 1]]); T.tiens.push({});
exiger('un match ne fait pas un joueur chaud', motDuChaud(T) === null);
for (let i = 1; i < CHAUD; i++) { soir(T, [['Un', 'C', 0, 2], ['Deux', 'AD', 1, 0], ['Trois', 'D', 0, 1]], { contre: 2 }); T.tiens.push({}); }
exiger(`${CHAUD} matchs de suite avec un but, et l'écran le dit ; celui qui s'arrête n'y est plus`, motDuChaud(T) === `Deux a compté à ses ${CHAUD} derniers matchs.` && !T.joueurs.gens.Un.chaud);
T.tiens.pop();
const prix = trophees(T), qui = nom => prix.find(t => t.nom === nom);
exiger('le moteur a le plus de points, et sa vraie année à côté', qui('Le moteur')?.id === 'Un' && qui('Le moteur').dit === '8 points en 3 matchs.' && qui('Le moteur').vrai === 'En vrai, 136 en 80 matchs.', qui('Le moteur')?.dit);
exiger('personne ne prend deux trophées de la saison', new Set(prix.map(t => t.id)).size === prix.length && qui('La gâchette')?.id === 'Deux' && qui('Le général')?.id === 'Trois', prix.map(t => `${t.nom} : ${t.n}`).join(', '));
exiger('le gardien a ses arrêts et son blanchissage, l\'auxiliaire qui n\'a pas joué n\'est pas compté', /1 blanchissage/.test(qui('Le mur')?.dit) && !T.joueurs.gens.Banc && efficacite(meneurs(T, 'saison').gardiens[0].l) === '93,8 %', qui('Le mur')?.dit);
exiger('pas de héros des séries sans séries', !qui('Le héros des séries'));
T.tiens.push({ ronde: 1 }); soir(T, [['Un', 'C', 0, 0], ['Deux', 'AD', 2, 0], ['Trois', 'D', 0, 0]]);
exiger('les séries se comptent à part', trophees(T).at(-1).nom === 'Le héros des séries' && trophees(T).at(-1).id === 'Deux' && meneurs(T, 'saison').patineurs[0].l[0] === CHAUD);
exiger('tout compté, rien à dire ; une saison déjà partie le dit', motDuManque(T) === null && /^Compté sur 4 de tes 9 matchs/.test(motDuManque({ ...T, tiens: Array(9).fill({}) })));
exiger('une saison sans stats ne casse rien', !trophees({ tiens: [] }).length && motDuChaud({ tiens: [] }) === null && !meneurs({ tiens: [] }, 'saison').patineurs.length);
verdict();
