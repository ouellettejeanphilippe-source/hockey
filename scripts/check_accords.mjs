/*
 * LES ACCORDS (la revue du 82-0, 21 déc. 2026 : un critique a joué 18 saisons et relevé « 1 match ratés », « tombée au demi-finales »,
 * « le 3e trio ont laissé passer 5 buts », « grâce à les jambes »). Deux juges en un :
 *
 *   1. DANS LE CODE : aucun nom qui prend son « s » au nombre suivi d'un participe toujours au pluriel (`match${n > 1 ? 's' : ''} ratés`),
 *      aucune ronde collée à « au » ou « du » (`au ${nomRonde(r)}` : « au demi-finales ») ;
 *   2. RENDUES : les causes d'un tir (« grâce aux jambes de… et au power forward ») et d'un match (« les badges qui étouffent le
 *      3e trio ont laissé passer »), sur une feuille posée à la main.
 *   3. L'ÉLISION (26 déc. 2026 : « But de Ovechkin », « La fiche de Ilya Kovalchuk », « à la hauteur de Oilers », une cinquantaine de
 *      phrases) : un nom de joueur derrière « de » passe par `deNom`, un club par `avecArticle` (js/util.js). Sur glace, hors d'ici.
 *
 *   node scripts/check_accords.mjs     (une seconde ; dans tout.mjs)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, verdict } from './verdict.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url)), JS = path.join(ICI, '..', 'js');
const fautes = { participe: [], ronde: [], rang: [], joues: [], elision: [] };
for (const f of fs.readdirSync(JS).filter(x => x.endsWith('.js'))) {
  fs.readFileSync(path.join(JS, f), 'utf8').split('\n').forEach((l, i) => {
    const ou = `${f}:${i + 1}`;
    const m = /\? '(s|x)' : ''\}\s+([a-zàâéèêîôûç]+(?:és|ées))\b/.exec(l);
    if (m) fautes.participe.push(`${ou} « ${m[2]} »`);
    if (/\b(au|du) \$\{[^}]*nomRonde/.test(l)) fautes.ronde.push(ou);
    // « 1 matchs » (la revue du 21 déc. 2026, « Fragile ×N ») : les matchs joués de la vraie saison (p.gp, .gp) valent
    // parfois 0 ou 1 ; derrière eux, « match » prend son « s » au nombre.
    if (/\$\{[pv]\.gp(?: \|\| 0)?\} matchs/.test(l)) fautes.joues.push(ou);
    // « But de Ovechkin » : un nom posé dans la phrase s'élide. Les gestes et les écrans de Sur glace ont leurs propres phrases.
    if (!/^(sur-glace|glace-)/.test(f) && /\bde \$\{(?:ctx\.)?(?:esc\()?(?:nomDe\(|nomCourt\(|court\(|surnom\(|p\.n\b|[SB]\.(?:tag|nom)\b)/.test(l)) fautes.elision.push(ou);
    // « 1e de la ligue » (la revue du 82-0) : un rang tiré d'une variable s'écrit « 1re » ou « 1er » au premier.
    if (/\$\{\w+\}e (de la ligue|sur \$\{)/.test(l)) fautes.rang.push(ou);
  });
}
exiger('1. aucun participe resté au pluriel derrière un nom qui s\'accorde au nombre', fautes.participe.length === 0, fautes.participe.slice(0, 4).join(' ; ') || 'aucun');
exiger('1. aucun rang en « ${n}e » qui écrirait « 1e de la ligue »', fautes.rang.length === 0, fautes.rang.join(' ; ') || 'aucun');
exiger('1. aucun « ${p.gp} matchs » qui écrirait « 1 matchs » (les matchs joués de la vraie saison)', fautes.joues.length === 0, fautes.joues.join(' ; ') || 'aucun');
exiger('1. aucune ronde collée à « au » ou « du » (« au demi-finales »)', fautes.ronde.length === 0, fautes.ronde.join(' ; ') || 'aucune');
exiger('3. aucun « de ${nomCourt(…)} » qui écrirait « de Ovechkin »', fautes.elision.length === 0, fautes.elision.slice(0, 6).join(' ; ') || 'aucun');
const { deNom, elider, avecArticle } = await import('../js/util.js');
const ELISIONS = [['Ovechkin', "d'Ovechkin"], ['Ilya Kovalchuk', "d'Ilya Kovalchuk"], ['Émile Francis', "d'Émile Francis"], ['Yzerman', "d'Yzerman"], ['Yashin', 'de Yashin'], ['Hossa', 'de Hossa'], ['un joueur', "d'un joueur"], ['Gretzky', 'de Gretzky']];
const rates = ELISIONS.filter(([n, dit]) => deNom(n) !== dit || (n !== 'un joueur' && elider(`but de ${n}`) !== `but ${dit}`)).map(([n]) => deNom(n));
exiger("3. « d'Ovechkin », « d'Yzerman », mais « de Yashin » et « de Hossa »", rates.length === 0, rates.join(' ; ') || `${ELISIONS.length} noms`);
const clubs = ['Oilers', 'Avalanche', 'Wild'].map(n => avecArticle('de', n)).join(', ');
exiger("3. un club prend son article : « des Oilers, de l'Avalanche, du Wild »", clubs === "des Oilers, de l'Avalanche, du Wild", clubs);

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
/* 4. Les noms et les clubs dans une phrase (26 déc. 2026, une première partie jouée comme un nouveau). */
const { nomCourt, couperLeNom, phraseDeClubs } = await import('../js/util.js');
const NOMS = [['Martin St. Louis', 'St. Louis'], ['James van Riemsdyk', 'van Riemsdyk'], ['Syl Apps Jr.', 'Apps'], ['John Paul Kelly', 'Kelly'], ['Wayne Gretzky', 'Gretzky'], ['Pierre-Luc Dubois', 'Dubois'], ['Guy', 'Guy'], ['', '']];
const coupes = NOMS.filter(([n, dit]) => nomCourt(n) !== dit).map(([n]) => `${n} → ${nomCourt(n)}`);
exiger('4. le nom de famille au complet : « St. Louis », jamais « Louis » ; « Apps », sans « Jr. »', coupes.length === 0, coupes.join(' ; ') || `${NOMS.length} noms`);
exiger('4. sur la carte, « Syl » et « Apps Jr. »', couperLeNom('Syl Apps Jr.').join('|') === 'Syl|Apps Jr.' && couperLeNom('Guy').join('|') === '|Guy', couperLeNom('Syl Apps Jr.').join(' | '));
const dite = (W, L) => phraseDeClubs("{le W} s'{W:impose|imposent} face {à L}", { W, L });
const DITES = [[dite('Penguins', 'NHL Stars'), "les Penguins s'imposent face aux NHL Stars"], [dite('Avalanche 1995-96', 'Wild'), "l'Avalanche 1995-96 s'impose face au Wild"], [dite('le club', "l'adversaire"), "le club s'impose face à l'adversaire"]];
const fausses = DITES.filter(([a, b]) => a !== b).map(([a]) => a);
exiger('4. un club porte son article et le verbe suit son nombre', fausses.length === 0, fausses.join(' ; ') || DITES[0][0]);
exiger("4. un nom qui porte déjà « les » le garde", dite('les Blues', 'les Stars') === "les Blues s'imposent face aux Stars", dite('les Blues', 'les Stars'));
/* Les voix du Rogue disaient « contre STL » et l'écran « Perdu contre Avalanche », « Avalanche battus » (26 déc. 2026). */
const { HISTOIRES } = await import('../js/histoires.js');
const revanche = HISTOIRES.laRevanche.mots({ ronde: { adv: "l'Avalanche", ficheSaison: { d: 3 } } }, { n: 'Joe Un' });
exiger('4. la revanche : « L\'Avalanche nous a battus »', revanche.startsWith("L'Avalanche nous a battus 3 fois"), revanche.slice(0, 40));
const scenes = fs.readFileSync(path.join(JS, 'run-scenes.js'), 'utf8'), sansArticle = scenes.match(/(?:contre|Battre) \$\{esc\(surnom\(|surnom\([^)]*\)\)\} (?:battus|te )/g) || [];
exiger('4. les scènes du Rogue : un club porte son article, et les voix reçoivent son nom, jamais son code', sansArticle.length === 0 && /club: leClub/.test(fs.readFileSync(path.join(JS, 'run-jeu.js'), 'utf8')), sansArticle.join(' ; ') || '« contre les Blues »');
const nus = [];
for (const f of fs.readdirSync(JS).filter(x => x.endsWith('.js') && !/^(sur-glace|glace-)/.test(x))) {
  fs.readFileSync(path.join(JS, f), 'utf8').split('\n').forEach((l, i) => {
    if (/\$\{(?:ctx\.)?(?:esc\()?(?:cap\()?(?:ctx\.)?(?:nm\[|nom[VPAB]\}|n[AB]\}|teamShort\(|court\()[^}]*\}(?:<\/b>)? (?:gagne|bat|mène|remporte|l'emporte|élimine|s'impose|a (?:dominé|écopé|converti))\b/.test(l)) nus.push(`${f}:${i + 1}`);
  });
}
exiger('4. aucun « ${club} gagne » sans article (« Canadiens gagne »)', nus.length === 0, nus.join(' ; ') || 'aucun');
const { recitDeBut } = await import('../js/recit.js');
const butDits = new Set();
for (let g = 0; g < 3000; g++) for (const arch of ['F', 'D']) butDits.add(recitDeBut({ marqueur: { n: `Joe Un${g}`, p: arch }, instant: g / 50, passeurs: [], gardien: { n: 'Linus Ullmark' } }));
const nonElides = [...butDits].filter(t => /\b(de|que) Ullmark/.test(t));
exiger("4. le récit d'un but : « le retour qu'Ullmark a laissé traîner »", nonElides.length === 0 && [...butDits].some(t => /(d|qu)'Ullmark/.test(t)), nonElides[0] || [...butDits].find(t => /(d|qu)'Ullmark/.test(t)) || 'phrase jamais tirée');
/* Le commentateur et le panel télé : « Canadiens ouvre la marque » dans 180 gabarits (26 déc. 2026). Un club y porte toujours son article. */
const nusDuDirect = [];
for (const [f, cles] of [['commentaire.js', 'eq|autre|att|def'], ['panel-tv.js', 'eq|autre|lead|tard']]) {
  const prep = f === 'commentaire.js' ? '(?<!(?:^| )(?:de|à|pour|sur) )' : '', bare = new RegExp(`${prep}(?<!–)\\{(?:${cles})\\}(?!–)`);
  for (const [, t] of fs.readFileSync(path.join(JS, f), 'utf8').replace(/^\s*(?:\*|\/\/).*$/gm, '').matchAll(/'((?:\\'|[^'\n])*)'/g)) if (bare.test(t)) nusDuDirect.push(t.slice(0, 60));
}
exiger('4. le commentateur et le panel : chaque club porte son article, son verbe suit son nombre', nusDuDirect.length === 0, nusDuDirect.slice(0, 4).join(' ; ') || 'aucun club nu');
/* Le récit d'après-match, rendu sur cent graines et quatre pointages : jamais un club nu devant son verbe, jamais une clé oubliée. */
const { apresMatch } = await import('../js/apres-match.js');
const but = (cote, instant, n) => ({ cote, instant, marqueur: { n }, passeurs: [], gardien: { n: 'Al Gardien' } });
const FEUILLES = [
  [but('A', 5, 'Syl Apps Jr.'), but('A', 12, 'Joe Un'), but('B', 33, 'Al Deux')], [but('B', 5, 'Al Deux'), but('B', 12, 'Al Deux'), but('A', 33, 'Joe Un'), but('A', 41, 'Joe Trois'), but('A', 52, 'Joe Un')],
  [but('A', 21, 'Joe Un'), but('A', 25, 'Joe Un'), but('A', 33, 'Joe Un'), but('A', 41, 'Joe Trois')], [but('A', 21, 'Joe Un'), but('B', 25, 'Al Deux'), but('A', 63, 'Joe Un')],
].map((buts, k) => ({ buts, punitions: [{ cote: 'A', instant: 14, joueur: { n: 'Joe Un' } }, { cote: 'B', instant: 44, joueur: { n: 'Al Deux' } }], physique: [{ type: 'bagarre', instant: 30, joueur: { n: 'Joe Un' }, cible: { n: 'Al Deux' }, gagnant: 'A', minutes: 5 }],
  tirs: { A: [9, 9, 9 + k], B: [9, 11, 9] }, arrets: { A: 28, B: 24 }, gardienA: { n: 'Bo Gardien' }, gardienB: { n: 'Al Gardien' }, serie: ['3-1', '2-3', '4-0', '1-1'][k] }));
const louches = new Set();
let dits4 = 0;
for (const f of FEUILLES) for (let g = 0; g < 25; g++) {
  const x = apresMatch(f, { eq: 'Canadiens 1976-77', autre: 'NHL Stars', cote: 'A', fiche: { v: 3, d: 1, pr: 0 } }, `accord${g}`);
  for (const t of [...x.resume, ...x.lignes]) { dits4++; if (/(?<!\b[Ll]es )(?:Canadiens 1976-77|NHL Stars) [a-z]+(?! arrêt)/.test(t.replace(/\b(des|aux) (Canadiens 1976-77|NHL Stars)/g, '')) || /[{}]|undefined|\.\.(?!\.)|\b(à|de) les\b/.test(t)) louches.add(t); }
}
exiger('4. le récit d\'après-match : aucun club nu devant un mot, aucune clé oubliée', louches.size === 0, [...louches].slice(0, 6).join(' ; ') || `${dits4} phrases`);
verdict('Les accords');
