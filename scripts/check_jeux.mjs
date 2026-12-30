/*
 * UNE CARTE, UN JEU, ET SON TEXTE LE DIT (V36, tranche 1, docs/refonte-v36-banque-de-cartes.md ; JP, 18 déc. 2026, sur carte :
 * *une carte, un jeu, et son texte le dit : réécrire pour le jeu gardé* ; *quand le jeu gardé nuit au joueur, on change le jeu*).
 * Sans match ni navigateur : il lit `CARTES` et `ADJOINTS` (js/combat.js), et la source de `JEUX`, entrée par entrée.
 *
 *   un seul jeu      chaque carte de jeu ou à condition a son entrée dans JEUX, et elle tend un seul jeu (le second, que le
 *                    `slice(0, 1)` du 14 déc. 2026 rendait mort, est parti) ;
 *   le texte         aucun texte ne promet un choix qui n'existe plus (« , ou ») ni ne dit « souffle » (vocabulaire.md : jambes) ;
 *   les chiffres     chaque chiffre du texte est un chiffre du jeu : « tes tirs +30 % » un X.plus(1.3), « leurs tirs −15 % » un
 *                    X.moins(0.85), « ×1,9 » la qualité d'une chance, « 3 min » une durée, « part 50 % » ou « vu 30 % » une
 *                    chance du jeu (la part de base, ou son complément pour la mesure) ;
 *   rien ne nuit     un jeu qui te fait lancer moins (X.plus sous 1) ou eux plus (X.moins au-dessus de 1) le dit en chiffres
 *                    sur la carte : c'est un prix affiché, jamais un piège ;
 *   la banque        (V36, tranche 3) 68 cartes, chacune son étage, son usage, sa famille, une seule situation, une ligne
 *                    de dos ; la table de conversion honnête ; chaque adjoint son jeu ; aucune carte morte par construction :
 *                    chaque carte à porteur en trouve un dans le quart au moins des clubs-saisons des données ;
 *   qui la porte     (V36, tranche 4, § 3.5) le match et la face lisent le même calcul (`porteursDe`, `tenantsDe`), une seule fois
 *                    écrit ; sur une run du robot, chaque carte dit qui la porte chez toi, et une carte de badge nomme le porteur
 *                    que le match prendrait si toute l'unité sautait ; chaque condition a sa forme courte pour le dos (`siCourt`).
 *
 *   node scripts/check_jeux.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARTES, ADJOINTS, REGLE, bornesDe } from '../js/combat.js';
import { exiger, informer, verdict } from './verdict.mjs';
import { SAISONS, shard } from './lib/shards.mjs';
import { badgesDe, autoRoster, copieDeJoueur } from '../js/sim.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = fs.readFileSync(path.join(ICI, '..', 'js', 'combat.js'), 'utf8');

/* ---------- la source de JEUX, entrée par entrée ---------- */
const debut = SOURCE.indexOf('const JEUX = {'), fin = SOURCE.indexOf('\n};', debut);
const bloc = SOURCE.slice(debut, fin).split('\n').filter(l => !/^\s*(\/\/|\/\*|\*)/.test(l)).join('\n');
const CORPS = {};
{ const re = /^ {2}(\w+): X =>/gm, pos = []; let m; while ((m = re.exec(bloc))) pos.push([m[1], m.index]);
  pos.forEach(([k, i], j) => { CORPS[k] = bloc.slice(i, j + 1 < pos.length ? pos[j + 1][1] : bloc.length); }); }
// Le code sans ses chaînes : un chiffre d'un texte d'option ou d'une lecture n'est pas un chiffre du jeu.
const sansChaines = s => s.replace(/`(?:\\.|[^`\\])*`/g, '``').replace(/'(?:\\.|[^'\\])*'/g, '\'\'');
// Les appels `X.nom(...)` d'un corps : la liste de leurs arguments, coupés aux virgules du premier niveau.
function appels(code, nom) {
  const out = [], tete = `X.${nom}(`;
  for (let i = code.indexOf(tete); i >= 0; i = code.indexOf(tete, i + 1)) {
    let p = 0, a = i + tete.length, args = [], cur = '';
    for (let j = a; j < code.length; j++) {
      const c = code[j];
      if ('([{'.includes(c)) p++;
      if (')]}'.includes(c)) { if (p === 0) { args.push(cur); break; } p--; }
      if (c === ',' && p === 0) { args.push(cur); cur = ''; } else cur += c;
    }
    out.push(args.map(s => s.trim()));
  }
  return out;
}
const litteraux = s => [...String(s || '').matchAll(/(?<![\w.$])\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
const regles = s => [...String(s || '').matchAll(/REGLE\.(\w+)/g)].map(m => REGLE[m[1]]).filter(v => typeof v === 'number');
const pres = (a, b) => Math.abs(a - b) < 0.51;

/* ---------- ce que le texte d'une carte dit en chiffres ---------- */
const MOTS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
const nombre = s => Number(String(s).replace(',', '.'));
function chiffresDu(texte) {
  const t = texte.replace(/−/g, '-'), out = [];
  for (const m of t.matchAll(/([+-]?)\s?(\d+(?:,\d+)?)\s?%/g)) {
    const avant = t.slice(0, m.index), phrase = avant.slice(Math.max(avant.lastIndexOf('.'), avant.lastIndexOf('('), avant.lastIndexOf(';')) + 1);
    const cote = [...phrase.matchAll(/\b(tes tirs|leurs tirs|les leurs|vu|part)\b/gi)].pop();
    const sorte = !m[1] || !cote || /^(vu|part)$/i.test(cote[1]) ? 'part' : /^tes/i.test(cote[1]) ? 'tes' : 'leurs';
    out.push({ sorte, v: nombre(m[2]) * (m[1] === '-' ? -1 : 1), dit: m[0].trim() });
  }
  for (const m of t.matchAll(/×\s?(\d+(?:,\d+)?)/g)) {
    const avant = t.slice(0, m.index), phrase = avant.slice(Math.max(avant.lastIndexOf('.'), avant.lastIndexOf(';'), avant.lastIndexOf(':')) + 1), k = nombre(m[1]);
    const cote = [...phrase.matchAll(/\b(tes tirs|ses tirs|toi|leurs tirs|leurs jambes|les leurs|eux|chance)\b/gi)].pop();
    const sorte = !cote ? 'x' : /^chance$/i.test(cote[1]) ? 'q' : /^(tes|ses|toi)/i.test(cote[1]) ? 'tes' : 'leurs';
    out.push(sorte === 'tes' || sorte === 'leurs' ? { sorte, v: Math.round(100 * (k - 1)), dit: m[0] } : { sorte, v: k, dit: m[0] });
  }
  for (const m of t.matchAll(/(\d+(?:,\d+)?)\s?min\b/g)) out.push({ sorte: 'min', v: nombre(m[1]), dit: m[0] });
  for (const m of t.matchAll(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix) minutes?\b/gi)) out.push({ sorte: 'min', v: MOTS[m[1].toLowerCase()], dit: m[0] });
  return out;
}
/* ---------- ce que le jeu d'une carte applique ---------- */
function jeuDe(cle) {
  const code = sansChaines(CORPS[cle]), ligne = SOURCE.split('\n').find(l => l.startsWith(`  ${cle}: {`)) || '';
  const plus = appels(code, 'plus'), moins = appels(code, 'moins'), chance = appels(code, 'chance'), bulle = appels(code, 'bulle');
  // Un effet lu des cotes (`selon(k, …)`) vaut ses deux bornes ; ailleurs, ses chiffres.
  const premiers = l => l.flatMap(a => { const m = /^selon\(([\d.]+),/.exec(a[0] || ''); return m ? bornesDe(Number(m[1])) : litteraux(a[0]); });
  return {
    plus: premiers(plus), moins: premiers(moins),
    q: chance.flatMap(a => litteraux(a[1])),
    min: [...plus, ...moins].flatMap(a => litteraux(a[1])).concat(premiers(bulle)),
    parts: [...litteraux(code), ...regles(code), ...regles(ligne)],
  };
}
// Un effet de tirs, dit en % : `k` donne (k − 1) × 100 ; un pas (« +4 % par victoire ») est un littéral sous 0,5.
const ditLeTaux = (lits, v) => lits.some(k => pres(Math.round(100 * (k - 1)), v) || (k < 0.5 && pres(Math.round(100 * k), Math.abs(v))));

const deJeu = Object.keys(CARTES).filter(k => CARTES[k].sorte === 'jeu' || CARTES[k].sorte === 'cond');
const sansEntree = deJeu.filter(k => !CORPS[k]), orphelines = Object.keys(CORPS).filter(k => !deJeu.includes(k));
exiger('chaque carte de jeu ou à condition a son jeu dans JEUX, et JEUX n\'a que des cartes', sansEntree.length === 0 && orphelines.length === 0, [...sansEntree, ...orphelines].join(' ; ') || `${deJeu.length} cartes`);
const doubles = deJeu.filter(k => CORPS[k] && (CORPS[k].match(/\{ nom: /g) || []).length !== 1);
exiger('une carte, un jeu : chaque entrée de JEUX tend un seul jeu', doubles.length === 0, doubles.length ? `${doubles.length} en tendent deux : ${doubles.slice(0, 6).join(', ')}…` : `${deJeu.length} jeux`);

const textes = Object.entries(CARTES).flatMap(([k, d]) => [[k, d.texte], ...(d.fort ? [[`${k} (fort)`, d.fort]] : [])]);
const choix = textes.filter(([, t]) => /,\s*ou\b/.test(t));
exiger('aucun texte ne promet un choix qui n\'existe plus (« , ou »)', choix.length === 0, choix.length ? `${choix.length} : ${choix.slice(0, 5).map(x => x[0]).join(', ')}…` : `${textes.length} textes`);
const souffle = [...textes, ...Object.entries(ADJOINTS).map(([k, d]) => [`adjoint ${k}`, d.texte])].filter(([, t]) => /souffle/i.test(t));
exiger('aucun texte de carte ni d\'adjoint ne dit « souffle » (on dit jambes)', souffle.length === 0, souffle.map(x => x[0]).join(', '));

const faux = [], caches = [], sourdes = [];
let lus = 0;
for (const k of deJeu.filter(c => CORPS[c])) {
  const J = jeuDe(k), dits = [...chiffresDu(CARTES[k].texte), ...chiffresDu(CARTES[k].duree || '').filter(c => c.sorte === 'min')];
  for (const c of dits) {
    lus++;
    const ok = c.sorte === 'tes' ? ditLeTaux(J.plus, c.v)
      : c.sorte === 'leurs' ? ditLeTaux(J.moins, c.v)
      : c.sorte === 'q' ? J.q.some(q => Math.abs(q - c.v) < 0.001)
      : c.sorte === 'x' ? [...J.q, ...J.plus, ...J.moins].some(q => Math.abs(q - c.v) < 0.001)
      : c.sorte === 'min' ? J.min.some(m => Math.abs(m - c.v) < 0.001)
      : J.parts.some(p => pres(100 * p, Math.abs(c.v)) || pres(100 * (1 - p), Math.abs(c.v)));
    if (!ok) faux.push(`${k} « ${c.dit} »`);
  }
  // Deux cotes montrées, un effet qui les lit (JP, 30 déc. 2026) : sinon la carte montre un duel qui ne compte pas.
  const lit = /lecture: (\[\[[^\]]*X\.(jeu|dfs|rob|tir|arrMoi|defMoi)\b[^\]]*\], \[[^\]]*X\.(defEux|attEux|arr|tir|dfs)\b|X\.vsG)/.test(CORPS[k]), effet = [...appels(sansChaines(CORPS[k]), 'plus'), ...appels(sansChaines(CORPS[k]), 'moins')];
  if (lit && effet.length && !effet.some(a => /^(selon|borner)\(/.test(a[0])) && !['coudetete', 'echecderriere'].includes(k)) sourdes.push(k);
  // Ce qui nuit : tes tirs sous 1, les leurs au-dessus ; dit sur la carte, en chiffres, ou c'est un piège.
  const nuit = [...J.plus.filter(x => x >= 0.5 && x < 1).map(x => ['tes', Math.round(100 * (x - 1))]), ...J.moins.filter(x => x > 1 && x < 2).map(x => ['leurs', Math.round(100 * (x - 1))])];
  for (const [cote, v] of nuit) if (!dits.some(c => c.sorte === cote && pres(c.v, v))) caches.push(`${k} : ${cote === 'tes' ? 'tes tirs' : 'leurs tirs'} ${v > 0 ? '+' : ''}${v} %`);
}
exiger('chaque chiffre du texte d\'une carte est un chiffre que son jeu applique', faux.length === 0, faux.length ? `${faux.length} : ${faux.slice(0, 6).join(' ; ')}` : `${lus} chiffres lus`);
exiger('une carte qui montre deux cotes a un effet qui les lit', sourdes.length === 0, sourdes.join(', ') || 'toutes (le coude et par-derrière : leur risque les lit)');
exiger('aucun jeu ne nuit sans le dire : un effet contre toi est écrit en chiffres sur la carte', caches.length === 0, caches.slice(0, 6).join(' ; ') || 'chaque prix dit');


/* ---------- la banque épurée (V36, tranche 3 ; docs/refonte-v36-banque-de-cartes.md § 3.1 à 3.3, partie 9) ---------- */
const cles = Object.keys(CARTES), ETAGES = ['generale', 'club', 'pointue', null], USAGES = ['paquet', 'unefois', 'maudite'], FAMILLES = ['att', 'def', 'rob', 'jeu', 'maudite'];
// Une seule situation : un genre, ou deux qui disent la même (la fin de match de l'arrière, l'avance ; le jeu à forces égales, l'ouverture et la mi-période,
// pour les générales : partie 11) ; le policier, à l'ouverture et au coup.
const SITUATIONS = [['mi'], ['mi', 'ouverture'], ['ouverture'], ['zone'], ['tenir'], ['avantage'], ['desavantage'], ['coup'], ['clou'], ['reponse'], ['prolongation'], ['finserree-', 'derniere'], ['finserree+', 'garder'], ['ouverture', 'coup'], ['domine'], ['coupdur'], ['grostrio'], []];
exiger('la banque compte 68 cartes, dont deux maudites (§ 3.1)', cles.length === 68 && cles.filter(k => CARTES[k].sorte === 'maudite').length === 2, `${cles.length} cartes`);
const champs = cles.filter(k => { const d = CARTES[k]; return !ETAGES.includes(d.etage) || !USAGES.includes(d.usage) || !FAMILLES.includes(d.famille) || !d.vise || !d.duree || !d.quand || !Array.isArray(d.moments); });
exiger('chaque carte a son étage, son usage, sa famille, sa cible, sa durée et son moment en clair', champs.length === 0, champs.join(', ') || 'etage, usage, famille, vise, duree, quand');
const situ = cles.filter(k => !SITUATIONS.some(s => s.length === CARTES[k].moments.length && s.every(g => CARTES[k].moments.includes(g))) || (CARTES[k].moments.includes('mi') && CARTES[k].moments.length === 1 && CARTES[k].etage === 'generale')), mi = cles.filter(k => CARTES[k].moments.includes('mi') && CARTES[k].etage !== 'generale' && k !== 'mise');
exiger('chaque carte a une seule situation de hockey, et la mi-période est aux générales (§ 3.2)', situ.length === 0 && mi.length === 0, [...situ, ...mi.map(k => `${k} à la mi-période`)].join(', ') || `${cles.length} cartes`);
const noms = cles.filter(k => [...CARTES[k].nom].length > 14), lignes = cles.flatMap(k => [[k, CARTES[k].texte], ...(CARTES[k].fort ? [[`${k} (fort)`, CARTES[k].fort]] : [])]).filter(([, t]) => [...t].length > 40);
exiger('un nom de 14 caractères au plus, une ligne d\'effet de 40 au plus (le dos lisible)', noms.length === 0 && lignes.length === 0, [...noms, ...lignes.map(x => x[0])].join(', ') || 'toutes');
const usages = cles.filter(k => { const d = CARTES[k]; return d.sorte === 'maudite' ? d.usage !== 'maudite' : (d.usage === 'unefois') !== ((d.niveau || 1) >= 3 || ['echappee', 'coachchiffres', 'vol', 'reservoir', 'arret'].includes(k)); });
exiger('l\'usage se lit sur la carte : ◆◆◆ et plus, une fois ; plus l\'échappée, Les chiffres et les cartes du club', usages.length === 0, usages.join(', ') || 'tenu');
// La table de conversion (§ 3.8) : chaque clé de gauche est partie, chaque clé de droite est gardée.
const ABS = JSON.parse(fs.readFileSync(path.join(ICI, '..', 'data', 'cartes-absorbees.json'), 'utf8'));
const malPartie = Object.keys(ABS).filter(k => CARTES[k]), malGardee = Object.values(ABS).filter(k => !CARTES[k] || CARTES[k].sorte === 'maudite');
exiger('la table de conversion est honnête : ses clés parties sont absentes, ses cartes gardées présentes', malPartie.length === 0 && malGardee.length === 0 && Object.keys(ABS).length === 125, [...malPartie, ...malGardee].join(', ') || `${Object.keys(ABS).length} cartes parties, chacune vers sa gardée`);
// Chaque adjoint a sa branche dans `construire` (les seize sans code sont partis).
const construire = SOURCE.slice(SOURCE.indexOf('function construire('), SOURCE.indexOf('function leverLIntention'));
const sansCode = Object.keys(ADJOINTS).filter(k => !construire.includes(`ADJOINTS.${k}`) && !new RegExp(`'${k}'`).test(construire.slice(construire.indexOf('for (const k of ['))));
exiger('chaque adjoint a son jeu (sa branche dans construire)', sansCode.length === 0, sansCode.join(', ') || `${Object.keys(ADJOINTS).length} adjoints`);

// Aucune carte morte par construction (§ 9) : un porteur dans 25 % des clubs-saisons au moins ; la chimie veut ses deux badges.
{ const avec = cles.filter(k => CARTES[k].badges), n = Object.fromEntries(avec.map(k => [k, 0]));
  let clubs = 0;
  for (const s of SAISONS) { const p = shard(s).byTeam; for (const t of Object.keys(p)) { if (p[t].length < 20) continue; clubs++;
    const r = autoRoster(p[t].map(copieDeJoueur)), b = new Set((Array.isArray(r) ? r : Object.values(r).flat()).filter(x => x && typeof x === 'object').flatMap(x => badgesDe(x).map(y => y.cle)));
    for (const k of avec) if (k === 'chimie' ? CARTES[k].badges.every(x => b.has(x)) : CARTES[k].badges.some(x => b.has(x))) n[k]++; } }
  const mortes = avec.filter(k => n[k] < 0.25 * clubs), basse = avec.sort((a, b) => n[a] - n[b])[0];
  exiger('aucune carte morte par construction : chaque carte à porteur en trouve un dans 25 % des clubs-saisons', clubs > 0 && mortes.length === 0,
    mortes.join(', ') || `${clubs} clubs-saisons ; la plus rare, ${basse} (${Math.round(100 * n[basse] / Math.max(1, clubs))} %)`); }

// QUI LA PORTE (tranche 4) : un seul calcul, que le match et la face lisent.
{ const RUN = fs.readFileSync(path.join(ICI, '..', 'js', 'run.js'), 'utf8'), tri = SOURCE.split('palierPorte(b, def) - palierPorte(a, def)').length - 1;
  const lus = SOURCE.includes('porteursDe([...S.U.F.flat(), ...S.U.D.flat()]') && SOURCE.includes('tenantsDe([...F, ...D], carte.cle)') && /porteursDe\(J, cle\)/.test(RUN) && /tenantsDe\(J, cle\)/.test(RUN);
  exiger('qui la porte : le match et la face lisent le même calcul, écrit une seule fois', lus && tri === 1, lus ? `le tri du porteur écrit ${tri} fois` : 'un des deux ne passe pas par porteursDe ou tenantsDe'); }
{ const { jouerLaRun } = await import('./lib/run_robot.mjs'), { porteurChezToi, signesDe } = await import('../js/run.js'), { porteursDe } = await import('../js/combat.js');
  const FINI = new Error('fini'); let S = null;
  try { await jouerLaRun('malin', 7, { beta: true, espion: (m, x) => { if (m === 'soir' && x.R.matchs.length >= 2) { S = x; throw FINI; } } }); } catch (e) { if (e !== FINI) throw e; }
  const muettes = [], fausses = [];
  for (const k of cles) { const q = porteurChezToi(S, k); if (CARTES[k].sorte === 'maudite') continue; if (!q || !q.texte || !q.court) { muettes.push(k); continue; }
    if (CARTES[k].badges) { const p = porteursDe(signesDe(S), k)[0] || null; if ((q.joueur || null) !== p) fausses.push(k); } }
  exiger('chaque carte dit qui la porte chez toi, et une carte de badge le porteur que le match prendrait', S && muettes.length === 0 && fausses.length === 0, [...muettes, ...fausses.map(k => `${k} (autre porteur)`)].join(', ') || `${cles.length} cartes lues sur une run du robot`); }
{ const sans = cles.filter(k => CARTES[k].si && CARTES[k].sorte !== 'maudite' && (!CARTES[k].siCourt || [...CARTES[k].siCourt].length > 20));
  exiger('chaque condition a sa forme courte pour le dos, 20 caractères au plus', sans.length === 0, sans.join(', ') || 'toutes'); }

const longs = Object.entries(CARTES).map(([k, d]) => [k, d.texte.length]).sort((a, b) => b[1] - a[1]);
informer('les lignes d\'effet', `${longs.length} cartes ; la plus longue : ${longs[0][0]} (${longs[0][1]} caractères)`);
verdict('Une carte, un jeu, et son texte le dit');
