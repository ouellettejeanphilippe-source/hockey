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
 *   le brouillard    seule « Le coach des chiffres » lève le brouillard (`S.clair`) : avant le 18 déc. 2026, c'était
 *                    « Trente-cinq sans défaite », qui ne le disait pas.
 *
 *   node scripts/check_jeux.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARTES, ADJOINTS, REGLE } from '../js/combat.js';
import { exiger, informer, verdict } from './verdict.mjs';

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
  for (const m of t.matchAll(/×\s?(\d+(?:,\d+)?)/g)) out.push({ sorte: 'q', v: nombre(m[1]), dit: m[0] });
  for (const m of t.matchAll(/(\d+(?:,\d+)?)\s?min\b/g)) out.push({ sorte: 'min', v: nombre(m[1]), dit: m[0] });
  for (const m of t.matchAll(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix) minutes?\b/gi)) out.push({ sorte: 'min', v: MOTS[m[1].toLowerCase()], dit: m[0] });
  return out;
}
/* ---------- ce que le jeu d'une carte applique ---------- */
function jeuDe(cle) {
  const code = sansChaines(CORPS[cle]), ligne = SOURCE.split('\n').find(l => l.startsWith(`  ${cle}: {`)) || '';
  const plus = appels(code, 'plus'), moins = appels(code, 'moins'), chance = appels(code, 'chance'), bulle = appels(code, 'bulle');
  const premiers = l => l.flatMap(a => litteraux(a[0]));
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

const faux = [], caches = [];
let lus = 0;
for (const k of deJeu.filter(c => CORPS[c])) {
  const J = jeuDe(k), dits = chiffresDu(CARTES[k].texte);
  for (const c of dits) {
    lus++;
    const ok = c.sorte === 'tes' ? ditLeTaux(J.plus, c.v)
      : c.sorte === 'leurs' ? ditLeTaux(J.moins, c.v)
      : c.sorte === 'q' ? J.q.some(q => Math.abs(q - c.v) < 0.001)
      : c.sorte === 'min' ? J.min.some(m => Math.abs(m - c.v) < 0.001)
      : J.parts.some(p => pres(100 * p, Math.abs(c.v)) || pres(100 * (1 - p), Math.abs(c.v)));
    if (!ok) faux.push(`${k} « ${c.dit} »`);
  }
  // Ce qui nuit : tes tirs sous 1, les leurs au-dessus ; dit sur la carte, en chiffres, ou c'est un piège.
  const nuit = [...J.plus.filter(x => x >= 0.5 && x < 1).map(x => ['tes', Math.round(100 * (x - 1))]), ...J.moins.filter(x => x > 1 && x < 2).map(x => ['leurs', Math.round(100 * (x - 1))])];
  for (const [cote, v] of nuit) if (!dits.some(c => c.sorte === cote && pres(c.v, v))) caches.push(`${k} : ${cote === 'tes' ? 'tes tirs' : 'leurs tirs'} ${v > 0 ? '+' : ''}${v} %`);
}
exiger('chaque chiffre du texte d\'une carte est un chiffre que son jeu applique', faux.length === 0, faux.length ? `${faux.length} : ${faux.slice(0, 6).join(' ; ')}` : `${lus} chiffres lus`);
exiger('aucun jeu ne nuit sans le dire : un effet contre toi est écrit en chiffres sur la carte', caches.length === 0, caches.slice(0, 6).join(' ; ') || 'chaque prix dit');

const clairs = deJeu.filter(k => CORPS[k] && /S\.clair/.test(CORPS[k]));
exiger('seule « Le coach des chiffres » lève le brouillard (S.clair)', clairs.length === 1 && clairs[0] === 'coachchiffres', clairs.join(', ') || 'aucune');

const longs = Object.entries(CARTES).map(([k, d]) => [k, d.texte.length]).sort((a, b) => b[1] - a[1]);
informer('les textes', `${longs.length} cartes ; le plus long : ${longs[0][0]} (${longs[0][1]} caractères) ; ${longs.filter(x => x[1] > 120).length} au-delà de 120`);
verdict('Une carte, un jeu, et son texte le dit');
