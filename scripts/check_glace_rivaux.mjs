/*
 * SUR GLACE, LES RIVALITÉS DE TA SAISON (js/glace-rivaux.js ; JP, 31 déc. 2026, sur carte : « Des rivalités dans la saison ») : la chaleur
 * suit ce qui s'est passé, le calendrier ramène le rival sans changer le nombre de matchs de personne, la phrase dit vrai, et un match
 * chaud brasse plus, des deux côtés.
 *
 *   node scripts/check_glace_rivaux.mjs      (une minute et demie ; GLACE_MATCHS, 18 par défaut : à 6, le hasard décidait, JP, 1er janv. 2027)
 */
import { exiger, borne, verdict } from './verdict.mjs';
import { SAISON, jouerLeSoir, matchsDe, nouvelleSaison, prochain, tirerUnMatch } from '../js/glace-saison.js';
import { RIVAUX, chaleurDe, compteARegler, vieilleChicane } from '../js/glace-rivaux.js';
import { nouveauMatch, avancer } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { generateur } from '../js/util.js';

console.log('\nLa chaleur');
const S0 = (...tiens) => ({ toi: 'MTL', annee: '1984-85', tiens: tiens.map(t => ({ contre: 'LAK', dp: false, ...t })) });
const h = (...t) => chaleurDe(S0(...t), 'LAK');
exiger('rien de joué : aucun compte, sauf une vieille chicane', h() === 0 && compteARegler(S0(), 'LAK') === null && compteARegler(S0(), 'BOS')?.titre === 'Une vieille chicane');
exiger('… l\'année compte : Québec après 1995, Detroit et Chicago après 2013, plus rien', vieilleChicane('QUE', 'MTL', '1992-93') && !vieilleChicane('MTL', 'QUE', '1995-96') && !vieilleChicane('CHI', 'DET', '2015-16'));
exiger('une défaite chauffe, une volée plus, une bagarre encore plus', h({ bp: 2, bc: 3 }) >= RIVAUX.chaud && h({ bp: 0, bc: 6 }) > h({ bp: 2, bc: 3 }) && h({ bp: 0, bc: 6, gants: true }) > h({ bp: 0, bc: 6 }));
exiger('les battre règle le compte', compteARegler(S0({ bp: 2, bc: 3 }, { bp: 4, bc: 1 }), 'LAK') === null);
const dit = (...t) => compteARegler(S0(...t), 'LAK').dit;
exiger('la phrase dit ce qui s\'est passé', /passé dessus, 6 à 0/.test(dit({ bp: 0, bc: 6 })) && /volé 3 à 2/.test(dit({ bp: 2, bc: 3, dp: true })) && /gants/.test(dit({ bp: 2, bc: 3, gants: true })) && /battu 3 à 2/.test(dit({ bp: 2, bc: 3 })));
const autres = [{ contre: 'NYR', bp: 3, bc: 1, coups: 10 }, { contre: 'STL', bp: 3, bc: 1, coups: 12 }];
exiger('… « frappé » seulement s\'ils ont frappé plus que les autres', /frappé 20 fois/.test(dit(...autres, { bp: 2, bc: 3, coups: 20 })) && !/frappé/.test(dit(...autres, { bp: 2, bc: 3, coups: 11 })));

console.log('\nLe calendrier ramène le rival');
for (const [annee, n] of [['1976-77', 18], ['1978-79', 17], ['1995-96', 26], ['2023-24', 32]]) {
  let juste = true, colles = 0, trop = 0, retours = 0; const N = 40;
  for (let g = 0; g < N; g++) {
    const L = Array.from({ length: n }, (_, i) => ({ code: `C${i}`, ov: 90 - i * 18 / n })), de = generateur(g * 7919 + 1), S = nouvelleSaison({ graine: `r${g}`, annee, toi: L[g % n].code, clubs: L });
    for (let p; (p = prochain(S)) && !p.ronde;) {
      const soir = S.soirs[S.soir], avant = S.tiens.filter(t => t.contre === p.contre), r = tirerUnMatch(80, 80, de);
      if (new Set(soir.flat()).size !== soir.length * 2) juste = false;
      if (RIVAUX.retours.includes(p.match) && avant.length && chaleurDe(S, p.contre) >= RIVAUX.chaud) retours++;
      if (S.tiens.at(-1)?.contre === p.contre) colles++;
      if (avant.length >= RIVAUX.fois + 1) trop++;
      jouerLeSoir(S, { pour: r.d, contre: r.v, dp: r.dp });
    }
    if (Object.values(S.fiches).some(f => matchsDe(f) !== SAISON.matchs)) juste = false;
  }
  exiger(`${n} clubs : ${SAISON.matchs} matchs chacun, une fois par soir au plus, jamais deux soirs de suite contre le même`, juste && !colles && !trop, `${colles} de suite, ${trop} de trop`);
  borne(`${n} clubs : les retours d'un rival par saison`, retours / N, 1.5, RIVAUX.retours.length);
}

console.log('\nLe match chaud');
const N = +(process.env.GLACE_MATCHS || 18), E = shard('1985-86'), club = t => clubDeGlace(t, E.byTeam[t], E.players), T = { 0: { A: 0, B: 0 }, 1: { A: 0, B: 0 } };
for (const chaleur of [0, 1]) for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `rival${g}`, A: club('EDM'), B: club('CGY'), periode: 60, humain: null, ia: decisionIA });
  e.match.chaleur = chaleur;
  for (let i = 0; i < 60 * 900 && !e.match.fini; i++) avancer(e, {}, 1 / 60);
  for (const eq of ['A', 'B']) T[chaleur][eq] += e.match.echecs[eq];
}
borne('un match au plus chaud : les mises en échec, fois un match ordinaire', (T[1].A + T[1].B) / (T[0].A + T[0].B), 1.1, 2);
exiger('… des deux côtés', T[1].A > T[0].A && T[1].B > T[0].B, `${T[0].A} → ${T[1].A} et ${T[0].B} → ${T[1].B}`);
verdict();
