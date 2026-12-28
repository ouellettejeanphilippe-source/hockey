/**
 * ALIGNER AU MIEUX (oct.) — le bouton de l'alignement fait ce qu'il dit.
 *
 *   node scripts/check_au_mieux.mjs
 *
 * JP : *ajouter bouton best lines et best strategy dans l'alignement pour éviter le gossage*. Sur des vraies équipes,
 * vérifie que :
 *   1. « Le meilleur » voit plus loin que l'IA (`autoRoster`) — JP : *considérer positions, stratégie, etc.* : sur
 *      les buts d'un soir que le moteur joue (`chiffresDuSoir`, poste, côté, zone, minutes et affinité compris), il ne
 *      fait jamais pire (sauf ce que coûte remettre chacun à son poste, `PRIX_DU_POSTE`), et mieux en moyenne ;
 *   2. il remplit les 23 cases, sans doublon, et garde tout le monde ;
 *   (V18 : « Offensif » et « Défensif » sont partis avec les systèmes qui les faisaient pencher ; mesurés sans eux, ils
 *   rendaient le même alignement, ou l'inverse de leur nom — Pittsburgh 2007-08 : le défensif marquait plus.)
 *   4. JP : *les équipes adverses aussi devraient optimiser leurs effectifs* : un club de l'IA s'aligne au mieux en
 *      entrant dans la ligue (`creerLigue`), les mêmes joueurs ; ton club n'est pas touché ;
 *   5. et quand un des siens manque, tout le monde monte : son centre du 1er trio blessé, la case prend le meilleur
 *      qui y convient (un joueur d'une ligne plus bas ou un réserviste), le trou descend au 4e trio, personne deux fois.
 */
import { autoRoster, registerHiddenRatings, SLOTS, createTeam, creerLigue, activeLineup, trioAuMieux, getHiddenRatings, getPositionPenalty, getPersonKey, getPlayerKey, affiniteDeLigne } from '../js/sim.js';
import { alignementAuMieux, chiffresDuSoir, PRIX_DU_POSTE } from '../js/impact.js';
import { equipeReelle } from './lib/vestiaires.mjs';
import { exiger, borne, informer, verdict } from './verdict.mjs';

const CLUBS = [['1995-96', 'DET'], ['1985-86', 'EDM'], ['2007-08', 'PIT'], ['1977-78', 'MTL'], ['2018-19', 'TBL'], ['1999-00', 'NJD']];
const affinite = R => [0, 1, 2, 3].reduce((a, u) => a + affiniteDeLigne(R, u), 0);

console.log('\n  ALIGNER AU MIEUX\n');
// 0. L'alignement automatique (tous les clubs, l'IA comprise ; JP, 28 déc. 2026 : *deux gars bon trio, mais mauvaise position*) :
// dans une ligne, aucun échange de deux joueurs n'épargnerait de la pénalité de poste.
{
  const cases = SLOTS.filter(s => !s.scratch && s.group !== 'G'), mal = [];
  for (const [s, t] of CLUBS) {
    const R = autoRoster(equipeReelle(s, t).flat()), cout = (x, y) => getPositionPenalty(R[x.i], x) + getPositionPenalty(R[y.i], y), croise = (x, y) => getPositionPenalty(R[x.i], y) + getPositionPenalty(R[y.i], x);
    for (const a of cases) for (const b of cases) if (a.i < b.i && a.group === b.group && a.unit === b.unit && R[a.i] && R[b.i] && croise(a, b) < cout(a, b)) mal.push(`${t} ${s} : ${R[a.i].n} et ${R[b.i].n}`);
  }
  exiger('l\'alignement automatique ne croise jamais deux joueurs d\'une même ligne', !mal.length, mal.slice(0, 3).join(' · ') || `${CLUBS.length} clubs`);
}
const pareil = [], gains = [], complets = [];
for (const [s, t] of CLUBS) {
  const joueurs = equipeReelle(s, t).flat().map(x => ({ ...x }));
  joueurs.forEach(registerHiddenRatings);
  const mieux = alignementAuMieux(joueurs);
  const ia = autoRoster(joueurs);
  const lu = R => chiffresDuSoir(createTeam('x', t, R, { season: s }), R);
  const ecart = R => { const m = lu(R); return m.butsPour - m.butsContre; };
  const pen = R => SLOTS.filter(sl => !sl.scratch && R[sl.i]).reduce((a, sl) => a + getPositionPenalty(R[sl.i], sl), 0);
  const [eIa, eMieux] = [ecart(ia), ecart(mieux)];
  gains.push(eMieux - eIa);
  // Le poste d'abord (19 oct.) : le bouton cède au plus PRIX_DU_POSTE but par point de pénalité épargné.
  pareil.push(eMieux >= eIa - PRIX_DU_POSTE * Math.max(0, pen(ia) - pen(mieux)) - 1e-9);
  informer(`${t} ${s} contre l'IA`, `différentiel par match ${eIa.toFixed(2)} → ${eMieux.toFixed(2)} · pénalités de poste ${pen(ia)} → ${pen(mieux)} · affinité ${affinite(ia)} → ${affinite(mieux)}`);
  const pris = Object.values(mieux).filter(Boolean);
  complets.push(SLOTS.filter(sl => !sl.scratch && !sl.extra).every(sl => mieux[sl.i]) && new Set(pris.map(getPersonKey)).size === pris.length);
}
exiger('« Le meilleur » ne fait jamais pire que l\'IA, sauf ce que coûte remettre chacun à son poste', pareil.every(Boolean), `${pareil.filter(Boolean).length}/${pareil.length} clubs`);
borne('« Le meilleur » contre l\'IA, buts par match en moyenne', gains.reduce((a, x) => a + x, 0) / gains.length, 0.05, 1);
exiger('il remplit les 23 cases, sans doublon', complets.every(Boolean), `${complets.filter(Boolean).length}/${complets.length}`);

// 4 et 5 : les clubs de l'IA.
const ligue = CLUBS.map(([s, t]) => { const j = equipeReelle(s, t).flat().map(x => ({ ...x })); j.forEach(registerHiddenRatings); return createTeam(t, t, autoRoster(j), { season: s }); });
ligue[0].isPlayer = true;
const tonAlignement = { ...ligue[0].roster };
const avant = ligue.map(t => new Set(Object.values(t.roster).filter(Boolean)));
// Les joueurs triés par clé (V4.4) : le même effectif donne le même alignement, d'où qu'il vienne.
const attendus = ligue.map(t => trioAuMieux(Object.values(t.roster).filter(Boolean).sort((a, b) => (getPlayerKey(a) < getPlayerKey(b) ? -1 : 1))));
creerLigue(ligue, 82, { graine: 'au-mieux' });
const memes = (t, k) => { const v = Object.values(t.roster).filter(Boolean); return v.length === avant[k].size && v.every(p => avant[k].has(p)); };
exiger('un club de l\'IA s\'aligne au mieux, avec les mêmes joueurs ; le tien ne bouge pas',
  ligue.slice(1).every((t, k) => memes(t, k + 1) && SLOTS.every(sl => t.roster[sl.i] === attendus[k + 1][sl.i]))
  && SLOTS.every(sl => ligue[0].roster[sl.i] === tonAlignement[sl.i]), `${ligue.length - 1} clubs`);
const monte = [];
for (const t of ligue.slice(1)) {
  const c1 = SLOTS.find(sl => sl.group === 'F' && sl.unit === 0 && sl.role === 'C');
  const blesse = t.roster[c1.i];
  t.injured = new Map([[blesse, 5]]);
  const lu = activeLineup(t), habilles = SLOTS.filter(sl => !sl.scratch).map(sl => lu[sl.i]).filter(Boolean);
  const v = p => getHiddenRatings(p).v;
  // Le remplaçant du centre : jamais un réserviste quand un meilleur joueur d'une ligne plus bas pouvait monter.
  const reserve = SLOTS.filter(sl => sl.scratch).map(sl => t.roster[sl.i]).filter(Boolean);
  const venu = lu[c1.i], deReserve = reserve.includes(venu);
  const plusBas = SLOTS.filter(sl => sl.group === 'F' && sl.unit > 0 && !sl.scratch).map(sl => t.roster[sl.i]);
  // Sans réserviste qui convient, le trou descend au 4e trio : c'est là que joue le rappel du club-école.
  const vides = SLOTS.filter(sl => !sl.scratch && !lu[sl.i]);
  monte.push(vides.every(sl => sl.group === 'F' && sl.unit === 3) && vides.length <= 1 && !habilles.includes(blesse) && new Set(habilles).size === habilles.length
    && (!deReserve || plusBas.every(p => v(p) - getPositionPenalty(p, c1) <= v(venu) - getPositionPenalty(venu, c1))));
  informer(`${t.name} sans ${blesse.n}`, `au centre du 1er trio : ${venu.n}${deReserve ? ' (réserviste)' : ''}`);
  t.injured = new Map();
}
exiger('un blessé de l\'IA : tout le monde monte, le trou descend au 4e trio, personne deux fois', monte.every(Boolean), `${monte.filter(Boolean).length}/${monte.length} clubs`);
verdict();
