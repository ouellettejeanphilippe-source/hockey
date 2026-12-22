/*
 * SUR GLACE - LE DÉ ET SES VERROUS (21 déc. 2026 ; JP : *possible de random les deux ou juste un et choisir side* ; *pouvoir
 * bloquer année, club, décennie*). Les saisons que le dé d'un club peut tirer (js/sur-glace.js `saisonsDuDe`), et quand il
 * s'éteint (`rienATirer`) :
 *
 *   rien de tenu        toutes les saisons, chacune à chances égales
 *   l'année tenue       sa saison seulement (le dé tire un autre club de cette saison)
 *   la décennie tenue   ses dix saisons (neuf dans les années 2000 : 2004-05, le lock-out, n'existe pas)
 *   le club tenu        les saisons où sa franchise existait, sous tous ses noms (js/franchises.js : les Nordiques et
 *                       l'Avalanche) ; un code hors des franchises garde toutes les saisons, et le dé le cherche dans chacune
 *   l'année et le club  le dé s'éteint ; « même année » et le club, aussi (le club tient dans la saison de l'autre)
 *
 * Le tirage lui-même (une saison des siennes, puis un club de cette saison, chacun à chances égales ; jamais le club-saison
 * d'en face) se joue dans un vrai navigateur : scripts/essai_glace_des.mjs.
 *
 *   node scripts/check_glace_des.mjs      (une seconde)
 */
import { exiger, verdict } from './verdict.mjs';
import { saisonsDuDe, rienATirer } from '../js/sur-glace.js';

const SAISONS = [];
for (let a = 1970; a <= 2025; a++) if (a !== 2004) SAISONS.push(`${a}-${String((a + 1) % 100).padStart(2, '0')}`);
const tous = { annee: false, club: false, decennie: false };
const v = x => ({ ...tous, ...x });
const qc = { saison: '1985-86', club: 'QUE' };

exiger('rien de tenu : toutes les saisons', saisonsDuDe(qc, v({}), SAISONS).length === SAISONS.length, `${SAISONS.length}`);
exiger('l\'année tenue : sa saison seulement', saisonsDuDe(qc, v({ annee: true }), SAISONS).join() === '1985-86');
const d80 = saisonsDuDe(qc, v({ decennie: true }), SAISONS);
exiger('la décennie tenue : les dix saisons des années 80', d80.length === 10 && d80[0] === '1980-81' && d80[9] === '1989-90', d80.join(' '));
const d00 = saisonsDuDe({ saison: '2003-04', club: 'MTL' }, v({ decennie: true }), SAISONS);
exiger('les années 2000 : neuf saisons, sans 2004-05', d00.length === 9 && !d00.includes('2004-05'), d00.join(' '));
const fr = saisonsDuDe(qc, v({ club: true }), SAISONS);
exiger('le club tenu (les Nordiques) : les saisons de la franchise, Québec puis Colorado (1979-80 à aujourd\'hui)', fr[0] === '1979-80' && fr.includes('2000-01') && !fr.includes('1978-79'), `${fr[0]} … ${fr[fr.length - 1]} (${fr.length})`);
const sea = saisonsDuDe({ saison: '1975-76', club: 'CGS' }, v({ club: true }), SAISONS);
exiger('le club tenu (les Golden Seals) : les Seals puis les Barons, 1970-71 à 1977-78', sea.length === 8 && sea[7] === '1977-78', sea.join(' '));
const fd = saisonsDuDe(qc, v({ club: true, decennie: true }), SAISONS);
exiger('le club et la décennie : la franchise dans ces dix saisons', fd.length === 10 && fd.every(s => s.startsWith('198')), fd.join(' '));
exiger('l\'année et le club tenus : le dé s\'éteint', rienATirer(qc, v({ annee: true, club: true }), false));
exiger('« même année » et le club tenu : le dé s\'éteint', rienATirer(qc, v({ club: true }), true));
exiger('l\'année seule, ou la décennie et le club : le dé tire', !rienATirer(qc, v({ annee: true }), false) && !rienATirer(qc, v({ club: true, decennie: true }), false));
exiger('sans club encore (le premier tirage) : toutes les saisons, aucun verrou ne compte', saisonsDuDe(null, v({ annee: true, club: true }), SAISONS).length === SAISONS.length && !rienATirer(null, v({ annee: true, club: true }), true));
verdict('Le dé de Sur glace et ses verrous');
