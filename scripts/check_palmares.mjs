/*
 * SEULE LA PREMIÈRE SAISON COMPTE (JP, sur carte, 21 déc. 2026 ; js/palmares.js). La règle sans navigateur :
 *   — « la même équipe » (le même alignement de départ, les mêmes 31 clubs) a la même clé, d'où qu'on la lise (l'ordre
 *     du tirage, l'appareil) ; un joueur ou un club de plus, et c'est une autre équipe ;
 *   — une saison rejouée (la partie le sait, ou le palmarès garde déjà cette équipe sous une autre entrée) se reconnaît ;
 *     la saison qu'on rouvre (son entrée à elle) ne l'est pas ;
 *   — la « meilleure » et les Coupes se comptent sous la règle ; les entrées d'avant restent, et se comptent à part.
 * Le parcours au navigateur (rejouer n'ajoute rien au palmarès, le bilan le dit) : smoke.mjs.
 *
 *   node scripts/check_palmares.mjs     (dans tout.mjs)
 */
import fs from 'node:fs';
import { exiger, verdict } from './verdict.mjs';
import { cleDEquipe, premiereSaison, estRejouee, lirePalmares, entreeDeLaSaison } from '../js/palmares.js';

const cases = { 0: '1993-94_MTL_1', 1: '1993-94_MTL_2', 5: '1985-86_EDM_9' }, clubs = ['1976-77|MTL', '1983-84|EDM', '2001-02|DET'];
const k = cleDEquipe(cases, clubs);
exiger('la même équipe a la même clé, quel que soit l\'ordre des cases et des clubs', k && k === cleDEquipe({ 5: '1985-86_EDM_9', 1: '1993-94_MTL_2', 0: '1993-94_MTL_1' }, clubs.slice().reverse()), k);
exiger('un autre joueur, une autre case ou un autre club : une autre équipe',
  k !== cleDEquipe({ ...cases, 5: '1985-86_EDM_99' }, clubs) && k !== cleDEquipe({ 0: '1993-94_MTL_1', 1: '1993-94_MTL_2', 6: '1985-86_EDM_9' }, clubs) && k !== cleDEquipe(cases, [...clubs.slice(0, 2), '2002-03|DET']));
exiger('une case vide ne compte pas', k === cleDEquipe({ ...cases, 7: null }, clubs));

const premiere = { id: 'a', equipe: k, regle: 1, points: 98, mode: 'CLASSIQUE', W: 45, L: 29, OTL: 8 };
const liste = [{ id: 'z', equipe: 'eautre', regle: 1, points: 120, mode: 'CLASSIQUE' }, premiere];
exiger('la saison qu\'on rouvre (son entrée) n\'est pas rejouée', !estRejouee({ liste, equipe: k, idCourant: 'a' }));
exiger('« Rejouer la saison » : rejouée, même sans entrée au palmarès', estRejouee({ rejouee: true, liste: [], equipe: k }));
exiger('la partie l\'a oublié (une autre machine, une vieille sauvegarde) : le palmarès s\'en souvient', estRejouee({ liste, equipe: k, idCourant: null }) && premiereSaison(liste, k, null) === premiere);
exiger('une reprise qui a perdu son lbId retrouve son entrée (la même équipe, la même graine), sans se croire rejouée',
  entreeDeLaSaison([{ id: 'r', equipe: k, graine: 42 }, { id: 's', equipe: k, graine: 7 }], k, 7).id === 's' && !entreeDeLaSaison([{ id: 'r', equipe: k, graine: 42 }], k, 7)
  && /entreeDeLaSaison\(lireHistorique\(\), equipe, G\.ligue && G\.ligue\.graine\)/.test(fs.readFileSync(new URL('../js/bilan.js', import.meta.url), 'utf8')));
exiger('une équipe neuve n\'est pas rejouée', !estRejouee({ liste, equipe: cleDEquipe({ 0: 'x' }, clubs) }));
exiger('la première saison est la plus vieille entrée de l\'équipe', premiereSaison([{ id: 'b', equipe: k }, { id: 'c', equipe: k }], k, null).id === 'c');

const P = lirePalmares([
  { id: '1', regle: 1, mode: 'CLASSIQUE', points: 98, series: { coupe: true } },
  { id: '2', regle: 1, mode: 'EXPRESS', points: 110 },
  { id: '3', mode: 'CLASSIQUE', points: 131, series: { coupe: true } },   // d'avant la règle : peut-être rejouée
]);
exiger('la « meilleure » se compte sous la règle, par format', P.estMeilleure({ regle: 1, mode: 'CLASSIQUE', points: 98 }) && P.estMeilleure({ regle: 1, mode: 'EXPRESS', points: 110 }) && !P.estMeilleure({ mode: 'CLASSIQUE', points: 131 }));
exiger('les Coupes se comptent sous la règle ; les entrées d\'avant restent, comptées à part', P.coupes === 1 && P.davant === 1 && P.coupesDavant === 1, `${P.coupes} Coupe · ${P.davant} d'avant`);

// Le câblage : le bilan n'écrit pas une saison rejouée, « Rejouer la saison » le dit, la partie le garde, le partage dit la première.
const lire = f => fs.readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8');
const bilan = lire('bilan.js'), game = lire('game.js'), banc = lire('banc.js');
exiger('le bilan : une saison rejouée ne s\'écrit pas au palmarès, la première s\'écrit avec sa clé et la règle', /if \(rejouee\) G\.lbId = null;\s*else G\.lbId = saveLeaderboard\(\{\s*equipe, regle: 1,/.test(bilan));
exiger('« Rejouer la saison » est rejouée, et la partie le garde à la reprise', /rejouee: true/.test(game) && /rejouee: !!G\.ligue\.rejouee/.test(game) && /reprise: true, rejouee \}/.test(game) && /rejouee: !!opts\.rejouee/.test(banc));
exiger('le partage dit la première saison', /const f = premiere \|\|/.test(bilan) && /première saison de cette équipe/.test(bilan));
verdict('Seule la première saison compte');
