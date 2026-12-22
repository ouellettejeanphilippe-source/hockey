/*
 * LES ACCORDS (la revue du 82-0, 21 déc. 2026 : un critique a joué 18 saisons et relevé « 1 match ratés », « tombée au demi-finales »,
 * « le 3e trio ont laissé passer 5 buts », « grâce à les jambes »). Deux juges en un :
 *
 *   1. DANS LE CODE : aucun nom qui prend son « s » au nombre suivi d'un participe toujours au pluriel (`match${n > 1 ? 's' : ''} ratés`),
 *      aucune ronde collée à « au » ou « du » (`au ${nomRonde(r)}` : « au demi-finales ») ;
 *   2. RENDUES : les causes d'un tir (« grâce aux jambes de… et au power forward ») et d'un match (« les badges qui étouffent le
 *      3e trio ont laissé passer »), sur une feuille posée à la main.
 *
 *   node scripts/check_accords.mjs     (une seconde ; dans tout.mjs)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, verdict } from './verdict.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url)), JS = path.join(ICI, '..', 'js');
const fautes = { participe: [], ronde: [], rang: [], joues: [] };
for (const f of fs.readdirSync(JS).filter(x => x.endsWith('.js'))) {
  fs.readFileSync(path.join(JS, f), 'utf8').split('\n').forEach((l, i) => {
    const ou = `${f}:${i + 1}`;
    const m = /\? '(s|x)' : ''\}\s+([a-zàâéèêîôûç]+(?:és|ées))\b/.exec(l);
    if (m) fautes.participe.push(`${ou} « ${m[2]} »`);
    if (/\b(au|du) \$\{[^}]*nomRonde/.test(l)) fautes.ronde.push(ou);
    // « 1 matchs » (la revue du 21 déc. 2026, « Fragile ×N ») : les matchs joués de la vraie saison (p.gp, .gp) valent
    // parfois 0 ou 1 ; derrière eux, « match » prend son « s » au nombre.
    if (/\$\{[pv]\.gp(?: \|\| 0)?\} matchs/.test(l)) fautes.joues.push(ou);
    // « 1e de la ligue » (la revue du 82-0) : un rang tiré d'une variable s'écrit « 1re » ou « 1er » au premier.
    if (/\$\{\w+\}e (de la ligue|sur \$\{)/.test(l)) fautes.rang.push(ou);
  });
}
exiger('1. aucun participe resté au pluriel derrière un nom qui s\'accorde au nombre', fautes.participe.length === 0, fautes.participe.slice(0, 4).join(' ; ') || 'aucun');
exiger('1. aucun rang en « ${n}e » qui écrirait « 1e de la ligue »', fautes.rang.length === 0, fautes.rang.join(' ; ') || 'aucun');
exiger('1. aucun « ${p.gp} matchs » qui écrirait « 1 matchs » (les matchs joués de la vraie saison)', fautes.joues.length === 0, fautes.joues.join(' ; ') || 'aucun');
exiger('1. aucune ronde collée à « au » ou « du » (« au demi-finales »)', fautes.ronde.length === 0, fautes.ronde.join(' ; ') || 'aucune');

/* 2. Les causes, rendues : un tir aux sujets au masculin et au pluriel, une saison avec les badges qui étouffent un trio. */
const { causesDuMatch } = await import('../js/causes.js');
const lancer = (k, qui, d = 'but') => ({ c: 'A', k, d, f: 1.2, qui });
const joueur = { n: 'Ryan Getzlaf' };
const feuille = { gfA: 1, gfB: 0, lancers: [
  { cote: 'A', but: true, instant: 600, tireur: joueur, causes: { liste: [lancer('jambes', joueur), lancer('power'), lancer('robustesse')], groupes: [] } },
  { cote: 'B', but: true, instant: 900, tireur: { n: 'Steve Yzerman' }, causes: { liste: [lancer('badges', { rang: 2, d: false }, 'passe')], groupes: [] } },
] };
const r = causesDuMatch(feuille, 'A');
const dits = [...r.tirs.map(t => t.texte), ...r.pour.map(x => x.texte), ...r.contre.map(x => x.texte)];
const malContractes = dits.filter(t => /\b(à|de) (le|les) /.test(t));
exiger('2. « grâce à » et « à cause de » se contractent (« aux jambes », « au power forward »)', malContractes.length === 0 && dits.some(t => /grâce aux jambes de Getzlaf, au power forward/.test(t)), malContractes[0] || dits[0]);
const badges = r.contre.find(x => /badges/.test(x.texte));
exiger('2. « les badges qui étouffent le 3e trio ont laissé passer » : le verbe suit les badges, sans deux-points', !!badges && /^les badges qui étouffent le 3e trio ont laissé passer 1 but$/.test(badges.texte), badges && badges.texte);
verdict('Les accords');
