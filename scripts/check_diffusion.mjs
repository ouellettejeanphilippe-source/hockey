/*
 * SUR GLACE, LA DIFFUSION SE JUGE (JP, 29 déc. 2026 : *un full broadcast package avec avant match, entre période, post match, avec
 * personnalité et variété* ; docs/refonte-v44-sur-glace-diffusion.md) — js/glace-diffusion.js et js/glace-ruban.js, les fonctions mêmes
 * que l'écran appelle, rejouées sur de vrais matchs de l'IA contre l'IA, sans navigateur :
 *
 *   le moteur     un match qu'on diffuse est le même que sans : aucun dé, aucun état touché ;
 *   la vérité     le tableau des tirs a une croix par tir au but du moteur, un rond par but ; chaque chiffre dit est celui du moteur ou de la
 *                 vraie saison ; l'entracte dit ce que la période a changé, dans les huit cas ; le verbe s'accorde au club ;
 *   la variété    jamais la même histoire deux matchs de suite, cinq genres au moins en huit matchs, avant comme à l'entracte ;
 *   le crayon     deux clubs se distinguent, et leur encre se lit sur le ruban, pour tous les clubs de toutes les saisons ;
 *   le texte      un nom ne s'écrit jamais en HTML ; rien d'indéfini ne sort.
 *
 * Ce qui se voit (rien ne déborde, le bouton, le temps) est à `essai_glace_encadres.mjs`.
 *
 *   node scripts/check_diffusion.mjs      (vingt secondes ; dans tout.mjs)
 */
import { readFileSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer, figer, LIGNE_BUT, W } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { compterLaZone, vedetteDe, enFiche } from '../js/glace-encadres.js';
import { noterLeTir, sujet, lePointage, piecesDEntracte, lesDevoirs, avantMatch, histoiresDAvant, entrePeriodes, apresMatch, finale, choisirHistoire, retenir, dansLEnclave } from '../js/glace-diffusion.js';
import { crayons, seLit, separes, plan } from '../js/glace-ruban.js';
import { getTeamBand } from '../js/logos.js';

const DT = 1 / 60, CLUBS = ['A', 'B'], autre = eq => (eq === 'A' ? 'B' : 'A');
const fiches = JSON.parse(readFileSync(new URL('../data/fiches.json', import.meta.url)));
const NOMS = { EDM: 'Oilers d\'Edmonton', MTL: 'Canadiens de Montréal', COL: 'Avalanche du Colorado', BOS: 'Bruins de Boston' };
const club = ([saison, tag]) => { const e = shard(saison); return clubDeGlace(tag, e.byTeam[tag], e.players); };
const piege = '<img src=x>';
const decor = { visage: id => ({ src: 'x.webp', cadre: false, bg: 'red', eq: String(id).startsWith('G:') ? id[2] : id[0] }), ecusson: () => 'x.svg', bg: () => 'red', club: () => 'Club', nom: id => id, an: () => '1984-85' };

/* ---------- huit matchs diffusés de suite, comme un soir de JP ---------- */
const AFFICHES = [[['1984-85', 'EDM'], ['1976-77', 'MTL']], [['1984-85', 'EDM'], ['1976-77', 'MTL']], [['1995-96', 'COL'], ['1976-77', 'MTL']], [['1984-85', 'EDM'], ['2010-11', 'BOS']], [['1984-85', 'EDM'], ['1976-77', 'MTL']], [['1984-85', 'EDM'], ['1976-77', 'MTL']], [['1976-77', 'MTL'], ['2010-11', 'BOS']], [['1984-85', 'EDM'], ['1995-96', 'COL']]];
const mem = { n: 0, vus: [], dernier: null }, vus = { avant: [], entracte: [], fin: [] }, fautes = { tirs: [], verite: [], texte: [], plans: [] };
let pareils = 0;
const TEMOINS = 3;   // les matchs rejoués sans la diffusion
AFFICHES.forEach((affiche, g) => {
  const choix = { A: affiche[0], B: affiche[1] }, cle = eq => choix[eq].join('|'), de = () => nouveauMatch({ graine: `diffusion-${g}`, A: club(choix.A), B: club(choix.B), periode: 60, humain: null, ia: decisionIA });
  const e = de(), nu = g < TEMOINS ? de() : null, M = e.match, suivi = { tirs: [], an: { A: { occ: 0, buts: 0 }, B: { occ: 0, buts: 0 } } }, images = [];
  const nom = id => (id.startsWith('G:') ? e.gardiens.find(x => x.equipe === id[2]) : e.patineurs.find(p => p.id === id)).nom;
  const vrai = id => { const eq = id.startsWith('G:') ? id[2] : id[0], v = (id.startsWith('G:') ? e.gardiens.find(x => x.equipe === eq) : e.patineurs.find(p => p.id === id)).visage; return shard(choix[eq][0]).byTeam[choix[eq][1]].find(p => String(p.id) === String(v)); };
  const base = () => ({
    nom: eq => NOMS[choix[eq][1]], saison: eq => choix[eq][0], franchise: eq => choix[eq][1], cle, locaux: 'A', n: mem.n, vus: mem.vus, dernier: mem.dernier,
    fiche: eq => fiches[choix[eq][0]][choix[eq][1]], dit: eq => enFiche(fiches[choix[eq][0]][choix[eq][1]], choix[eq][0]),
    gardien: eq => ({ id: `G:${eq}`, nom: nom(`G:${eq}`), p: vrai(`G:${eq}`) }),
    meneur: eq => e.patineurs.filter(s => s.equipe === eq).map(s => ({ id: s.id, nom: s.nom, p: vrai(s.id) })).filter(m => m.p?.pt != null).sort((a, b) => b.p.pt - a.p.pt)[0],
    depart: eq => [...e.patineurs.filter(s => s.equipe === eq && s.surGlace).map(s => ({ nom: s.nom, poste: s.poste })), { nom: nom(`G:${eq}`), poste: 'G' }],
  });
  const faits = p => ({
    ...base(), periode: p, pointage: M.pointage, journal: M.journal, tirsDuMatch: M.tirs, tirs: eq => M.tirs[eq] - (suivi.tirs[p - 2]?.[eq] || 0), lances: suivi.lances || [], traces: suivi.traces || {},
    an: suivi.an, zone: suivi.zone, echecs: M.echecs, mej: M.mej, gardien: eq => { const x = e.gardiens.find(y => y.equipe === eq); return { id: `G:${eq}`, nom: x.nom, arrets: x.arrets, contre: x.contre || 0 }; },
    joueur: id => ({ nom: nom(id) }), vedette: eq => { const v = vedetteDe({ etat: e }, eq); return v && { id: v.id, nom: v.nom, eq, ...v.stats }; }, quand: j => `${j.periode}e`, toi: 'A',
    suite: M.fusillade ? 'fusillade' : M.prolongation ? 'prolongation' : 'periode', vainqueur: M.vainqueur, etoiles: (M.etoiles || []).map(x => ({ ...x, eq: x.equipe })), fusillade: !!M.fusillade, prolongation: !!M.prolongation,
  });
  const recompter = q => {   // chaque chiffre d'un plan, recompté sur le moteur
    const ici = `${q.genre} : ${q.coin || ''} ${q.a ?? ''} ${q.b ?? ''} ${q.dit}`, faux = oui => { if (oui) fautes.verite.push(ici); };
    if (q.type === 'tirs') { faux(q.tirs.length !== M.tirs.A + M.tirs.B); const k = /dont (\d+)|seulement (\d+)/.exec(q.dit), n = /: (\d+) tirs?/.exec(q.dit); if (k) { const eq = q.dit.startsWith(sujet(NOMS[choix.A[1]]).dit) ? 'A' : 'B'; faux(+n[1] !== M.tirs[eq] || +(k[1] ?? k[2]) !== q.tirs.filter(t => t.eq === eq && dansLEnclave(t)).length); } }
    if (q.mot === 'En avantage numérique') faux(q.a !== `${suivi.an.A.buts} en ${suivi.an.A.occ}`);
    if (q.mot === 'Mises en échec') faux(CLUBS.some(eq => e.patineurs.filter(p => p.equipe === eq).reduce((n, p) => n + p.stats.echecs, 0) !== q[eq.toLowerCase()]));
    if (q.mot === 'Tirs') faux(q.a !== M.tirs.A || q.b !== M.tirs.B);
    if (q.genre === 'gardien') { const G = e.gardiens.find(x => x.nom === q.nom); faux(!q.dit.startsWith(`${G.arrets} arrêt`) || !q.dit.includes(`sur ${G.arrets + (G.contre || 0)} tir`)); }
    if (q.type === 'but') faux(q.trace.length < 3 || Math.abs(q.trace.at(-1)[0] - LIGNE_BUT) > 1 || Math.abs(q.trace.at(-1)[1]) > 1.5 || q.trace.some(p => Math.abs(p[1]) > W / 2));
    if (q.genre === 'pointage') faux(q.coin !== `${M.pointage.A} – ${M.pointage.B}`);
    if (q.genre === 'fiches') faux(q.rangs[1][0] !== fiches[choix.A[0]][choix.A[1]][4]);
    if (q.genre === 'meneur') faux(!q.dit.startsWith(`${vrai(q.id).pt} point`));
  };
  const passer = (ou, l, min, max) => {
    if (l.length < min || l.length > max) fautes.plans.push(`${ou} ${g} : ${l.length} plans`);
    for (const q of l) { recompter(q); const h = plan(q, decor); if (/undefined|NaN|null|\[object|Infinity/.test(h)) fautes.texte.push(`${q.genre} : ${/.{20}(undefined|NaN|null|\[object|Infinity)/.exec(h)?.[0]}`); vus[ou].push({ g, genre: q.genre, histoire: !!q.poids, dit: q.dit }); }
    mem.vus = retenir(mem.vus, l);
  };
  passer('avant', avantMatch(base()), 3, 3);
  for (let k = 0; !M.fini && k < 60 * 60 * 20; k++) {
    for (const v of avancer(e, {}, DT)) {
      noterLeTir(suivi, e, v, images);
      if (v.type === 'punition') suivi.an[autre(v.equipe)].occ++;
      if (v.type === 'but' && M.journal.at(-1)?.an) suivi.an[v.equipe].buts++;
      if (v.type === 'periode') { suivi.tirs[v.periode - 1] = { ...M.tirs }; if (!M.fini) passer('entracte', entrePeriodes(faits(v.periode)), 2, 3); }
    }
    if (nu) avancer(nu, {}, DT);
    if (!(e.arret || e.mej)) compterLaZone(suivi, e, DT);
    images.push({ t: e.t, rondelle: { x: e.rondelle.x, y: e.rondelle.y } });
    if (images.length > 330) images.shift();
  }
  passer('fin', apresMatch(faits(M.periode)), 2, 4);
  if (nu && JSON.stringify(figer(e)) === JSON.stringify(figer(nu))) pareils++;
  const L = suivi.lances || [], buts = M.journal.filter(j => !j.fusillade).length;
  if (CLUBS.some(eq => L.filter(t => t.eq === eq).length !== M.tirs[eq]) || L.filter(t => t.but).length !== buts) fautes.tirs.push(`match ${g} : ${L.length} croix pour ${M.tirs.A + M.tirs.B} tirs, ${L.filter(t => t.but).length} ronds pour ${buts} buts`);
  const w = M.vainqueur;
  mem.n++; mem.dernier = { clubs: [cle('A'), cle('B')], pointage: `${M.pointage[w]} à ${M.pointage[autre(w)]}`, vainqueur: cle(w) };
});
exiger('le match est le même, diffusé ou non', pareils === TEMOINS, `${pareils} sur ${TEMOINS}`);
exiger('le tableau des tirs : une croix par tir au but du moteur, un rond par but', !fautes.tirs.length, fautes.tirs.slice(0, 2).join(' ; '));
exiger('chaque chiffre d\'un plan est celui du moteur ou de la vraie saison', !fautes.verite.length, fautes.verite.slice(0, 3).join(' ; '));
exiger('avant le match, trois plans ; à l\'entracte, deux ou trois ; après, de deux à quatre', !fautes.plans.length, fautes.plans.slice(0, 3).join(' ; '));
exiger('rien d\'indéfini ne sort', !fautes.texte.length, fautes.texte.slice(0, 3).join(' ; '));
for (const [ou, mot, mini] of [['avant', 'avant le match', 5], ['entracte', 'à l\'entracte', 5]]) {
  const h = vus[ou].filter(x => x.histoire), genres = new Set(h.map(x => x.genre));
  informer(mot, h.map(x => x.genre).join(', '));
  exiger(`${mot} : ${mini} genres d'histoire au moins en huit matchs, jamais la même deux fois de suite`, genres.size >= mini && h.every((x, i) => !i || x.genre !== h[i - 1].genre), `${genres.size}`);
}
{
  const l = [{ genre: 'a', poids: 5 }, { genre: 'b', poids: 3 }, { genre: 'c', poids: 2 }];
  exiger('une histoire vue hier laisse sa place ; oubliée, elle revient', choisirHistoire(l, []).genre === 'a' && choisirHistoire(l, ['a']).genre === 'b' && choisirHistoire(l, ['a', 'b']).genre === 'c' && choisirHistoire(l, ['a', ...Array(24).fill('x')]).genre === 'a');
}

/* ---------- l'avant-match, cas par cas ---------- */
{
  const f = plus => ({ nom: eq => (eq === 'A' ? NOMS.EDM : NOMS.MTL), saison: eq => (eq === 'A' ? '1984-85' : '1976-77'), franchise: eq => (eq === 'A' ? 'EDM' : 'MTL'), cle: eq => eq, locaux: 'A', n: 0, vus: [], dernier: null,
    fiche: eq => fiches[eq === 'A' ? '1984-85' : '1976-77'][eq === 'A' ? 'EDM' : 'MTL'], dit: () => '', gardien: eq => ({ id: `G:${eq}`, nom: `G${eq}`, p: { w: 30, ga: eq === 'A' ? 3.5 : 2.1 } }), meneur: eq => ({ id: `${eq}:1`, nom: `M${eq}`, p: { pt: 100, gp: 80 } }), depart: eq => [{ nom: `C${eq}`, poste: 'C' }], ...plus });
  const genres = x => histoiresDAvant(x).map(q => q.genre), une = (x, g) => histoiresDAvant(x).find(q => q.genre === g);
  exiger('la revanche ne se raconte que si ce sont les deux clubs de la dernière fois', !genres(f()).includes('revanche') && !genres(f({ dernier: { clubs: ['A', 'C'], pointage: '3 à 2', vainqueur: 'A' } })).includes('revanche') && (q => q.coin === '3 à 2' && /Les Canadiens n'ont pas oublié/.test(q.dit))(une(f({ dernier: { clubs: ['A', 'B'], pointage: '3 à 2', vainqueur: 'A' } }), 'revanche')));
  exiger('deux fois le même club, à deux époques, a son histoire à lui', une(f({ franchise: () => 'MTL' }), 'meme')?.dit === 'La même équipe, 8 ans plus tard.' && !genres(f()).includes('meme'));
  exiger('les années d\'écart : huit au moins ; les bâtons de bois, avant 1985 seulement', une(f(), 'annees').titre === '8 ans d\'écart' && !genres(f({ saison: eq => (eq === 'A' ? '1984-85' : '1980-81') })).includes('annees')
    && [0, 1, 2, 3].every(n => !/bois/.test(une(f({ n, saison: eq => (eq === 'A' ? '2010-11' : '1995-96') }), 'annees').dit)) && [0, 1, 2].some(n => /En 1977, les bâtons étaient en bois/.test(une(f({ n }), 'annees').dit)));
  const nus = f({ fiche: () => null, gardien: eq => ({ id: `G:${eq}`, nom: `G${eq}`, p: null }), meneur: () => null });
  exiger('sans fiche ni saison connue, l\'avant-match tient quand même', avantMatch(nus).length >= 2 && !/undefined|null|NaN/.test(avantMatch(nus).map(q => plan(q, decor)).join('')));
}

/* ---------- l'entracte, cas par cas (JP, 24 déc. 2026) ---------- */
const zero = { A: { occ: 0, buts: 0 }, B: { occ: 0, buts: 0 } }, NOM = { A: NOMS.EDM, B: NOMS.COL };
const F = plus => ({ periode: 2, pointage: { A: 0, B: 0 }, journal: [], tirs: () => 6, tirsDuMatch: { A: 6, B: 6 }, lances: [], traces: {}, an: zero, zone: null, echecs: { A: 0, B: 0 }, mej: { A: 0, B: 0 }, nom: eq => NOM[eq], saison: () => '1984-85', gardien: eq => ({ id: `G:${eq}`, nom: `G${eq}`, arrets: 3, contre: 3 }), joueur: id => ({ nom: id }), vedette: () => null, quand: () => '2e · 4:12', toi: 'A', suite: 'periode', vus: [], n: 0, etoiles: [], ...plus });
{
  const buts = (...l) => l.map(([equipe, periode]) => ({ equipe, periode, qui: 'x', aides: [] })), dit = plus => lePointage(F(plus)).dit;
  exiger('un club se nomme et s\'accorde', sujet(NOM.A).dit === 'Les Oilers' && sujet(NOM.B).dit === 'L\'Avalanche' && sujet('Wild du Minnesota').dit === 'Le Wild' && sujet(NOM.B).accorde('mène', 'mènent') === 'mène' && sujet(NOM.A, '1984-85').dit === 'Les Oilers de 1984-85');
  const cas = [
    [{}, /Toujours aucun but/], [{ pointage: { A: 1, B: 1 }, journal: buts(['A', 1], ['B', 1]) }, /Aucun but dans la période/],
    [{ pointage: { A: 1, B: 1 }, journal: buts(['A', 2], ['B', 2]) }, /1 but de chaque côté/],
    [{ pointage: { A: 2, B: 1 }, journal: buts(['B', 1], ['A', 2], ['A', 2]) }, /Les Oilers renversent le match : 2 buts sans réplique/],
    [{ pointage: { A: 0, B: 1 }, journal: buts(['B', 2]) }, /L'Avalanche prend les devants : 1 but sans réplique/],
    [{ pointage: { A: 3, B: 1 }, journal: buts(['A', 1], ['A', 2], ['A', 2], ['B', 2]) }, /creusent l'écart : 2 buts contre 1/],
    [{ pointage: { A: 1, B: 3 }, journal: buts(['B', 1], ['B', 1], ['B', 1], ['A', 2]) }, /reviennent dans le match/],
    [{ pointage: { A: 1, B: 1 }, journal: buts(['B', 1], ['A', 2]) }, /créent l'égalité/],
  ].filter(([f, r]) => !r.test(dit(f)));
  exiger('l\'entracte dit ce que la période a changé au pointage, dans les huit cas', !cas.length, cas.map(([f]) => dit(f)).join(' | '));
  const T = (n, eq, x) => Array.from({ length: n }, () => ({ eq, p: 1, x, y: 0, but: false })), loin = LIGNE_BUT - 15, pres = LIGNE_BUT - 4, tirs = l => piecesDEntracte(F({ lances: l })).find(q => q.genre === 'tirs')?.dit;
  exiger('… d\'où ça tire : tous de l\'enclave, presque aucun, ou qui domine et le gardien qui tient', /tous dans l'enclave/.test(tirs(T(9, 'A', pres))) && /9 tirs, seulement 1 _dans l'enclave_/.test(tirs([...T(1, 'A', pres), ...T(8, 'A', loin)])) && /Les Oilers dominent\. GB _tient bon_/.test(tirs([...T(5, 'A', pres), ...T(6, 'A', loin), ...T(2, 'B', loin)])) && tirs(T(3, 'A', pres)) === undefined);
  const a = f => piecesDEntracte(F(f)).map(q => q.genre);
  exiger('… et ce qui pèse le plus : l\'avantage numérique, la zone, les mises en échec, la vedette, le gardien ; rien quand il n\'y a rien', a({ an: { ...zero, A: { occ: 2, buts: 1 } } }).join() === 'an' && a({ zone: { A: 80, B: 20 } }).join() === 'zone' && a({ echecs: { A: 14, B: 3 } }).join() === 'echecs'
    && a({ pointage: { A: 3, B: 0 }, vedette: eq => (eq === 'A' ? { id: 'A:1', nom: 'V', eq: 'A', buts: 2, aides: 1, tirs: 5 } : null) }).join() === 'vedette' && a({ gardien: eq => ({ id: `G:${eq}`, nom: eq, arrets: eq === 'A' ? 14 : 2, contre: 0 }) }).join() === 'gardien' && !a({}).length);
  const D = lesDevoirs(F({ tirsDuMatch: { A: 5, B: 14 }, an: { ...zero, B: { occ: 3, buts: 0 } }, mej: { A: 3, B: 9 }, echecs: { A: 1, B: 9 }, pointage: { A: 0, B: 2 } }));
  exiger('au tableau de ton coach : trois devoirs au plus, tirés des comptes, et ce qu\'il manque', D.titre === 'Au tableau des Oilers' && D.lignes.length === 3 && D.lignes.some(l => l.gros === 'Rester hors du banc' && l.petit === '3 punitions') && D.lignes.some(l => l.gros === 'Tirer plus' && l.petit === '5 contre 14') && /Il en manque 2/.test(D.dit), JSON.stringify(D.lignes));
  exiger('… et il y en a toujours un', lesDevoirs(F({})).lignes.length === 1 && lesDevoirs(F({ toi: null, pointage: { A: 2, B: 0 } })).titre === 'Au tableau de l\'Avalanche');
}

/* ---------- la fin, cas par cas ---------- */
{
  const J = s => [...s].map(eq => ({ equipe: eq, periode: 1, qui: `${eq}:9`, aides: [], fusillade: false })), fin = (s, plus) => { const j = J(s), P = { A: j.filter(x => x.equipe === 'A').length, B: j.filter(x => x.equipe === 'B').length }; return finale(F({ journal: j, pointage: P, vainqueur: P.A > P.B ? 'A' : 'B', ...plus })); };
  const cas = { blanchissage: fin('AA'), remontee: fin('BBAAA'), volee: fin('ABAAAA'), serree: fin('ABA'), final: fin('ABAA'), prolongation: fin('ABA', { prolongation: true }), barrage: fin('AB', { fusillade: true, vainqueur: 'A' }) };
  exiger('la fin se raconte selon le match : blanchissage, remontée, volée, un but, prolongation, tirs de barrage', Object.entries(cas).every(([g, q]) => q.genre === g), Object.entries(cas).filter(([g, q]) => q.genre !== g).map(([g, q]) => `${g} → ${q.genre}`).join(' ; '));
  exiger('… la remontée dit de combien ; le but gagnant est le bon', /de l'arrière par 2/.test(cas.remontee.dit) && cas.remontee.gagnant === 4 && cas.volee.gagnant === 2 && cas.blanchissage.gagnant === 0);
}

/* ---------- le crayon et le texte ---------- */
{
  const tous = Object.entries(fiches).flatMap(([an, l]) => Object.keys(l).map(t => [`${an} ${t}`, getTeamBand(t, an)]));
  const uniques = [...new Map(tous.map(([n, c]) => [[c.bg, c.stripe, c.ink].join(), [n, c]])).values()], illisibles = new Set(), pareils2 = [];
  for (const [n, a] of uniques) for (const [m, b] of uniques) { const C = crayons(a, b); if (!seLit(C.A) || !seLit(C.B)) illisibles.add(n); if (!C.B || !separes(C.A, C.B)) pareils2.push(`${n} et ${m}`); }
  informer('les crayons', `${tous.length} clubs, ${uniques.length} habits, ${uniques.length ** 2} affiches`);
  exiger('l\'encre de chaque club se lit sur le ruban et le tableau (4,5 pour 1), et deux clubs se distinguent, à toutes les affiches', tous.length > 1000 && !illisibles.size && !pareils2.length, [...illisibles].slice(0, 2).concat(pareils2.slice(0, 2)).join(' ; '));
  const d = { ...decor, club: () => piege, nom: () => piege, an: () => piege }, s = [
    { type: 'colle', eq: 'A', id: 'a', titre: piege, nom: piege, dit: piege, sous: piege }, { type: 'photos', titre: piege, coin: piege, gens: [{ eq: 'A', nom: piege, gros: piege, sous: piege }], dit: piege }, { type: 'table', titre: piege, rangs: [[piege, piege, piege]], dit: piege },
    { type: 'stat', titre: piege, mot: piege, a: piege, b: piege, dit: piege }, { type: 'liste', titre: piege, coin: piege, lignes: [{ eq: 'A', gros: piege, petit: piege }], dit: piege }, { type: 'but', titre: piege, eq: 'A', trace: [[1, 1], [2, 2], [3, 3]], gros: piege, dit: piege },
    { type: 'depart', titre: piege, noms: { A: [{ nom: piege, poste: 'C' }], B: [{ nom: piege, poste: 'G' }] }, dit: piege }, { type: 'tirs', titre: piege, coin: piege, tirs: [], dit: piege }];
  exiger('un nom ne s\'écrit jamais en HTML, dans aucun des plans', !s.some(q => plan(q, d).includes(piege)), s.filter(q => plan(q, d).includes(piege)).map(q => q.type).join());
}
verdict('La diffusion (Sur glace)');
