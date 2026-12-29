/*
 * SUR GLACE, LE CONDUCTEUR DE LA DIFFUSION (JP, 29 déc. 2026 : *Je veux un full broadcast package avec avant match, entre période, post
 * match, avec personnalité et variété* ; docs/refonte-v44-sur-glace-diffusion.md). Ce que la télé raconte avant le match, entre les
 * périodes et après : des PLANS, que js/glace-ruban.js dessine au ruban et au crayon.
 *
 * Pur, sans dé : tout vient des vraies saisons et de ce que le moteur a compté. LA VARIÉTÉ : chaque histoire a un genre ; celles vues
 * dernièrement (`vus`, gardé d'un match à l'autre) passent en dernier, et `n`, le nombre de matchs diffusés, tourne les phrases.
 *
 * Un plan : { genre, type, titre, coin, …, dit } ; un mot entre _soulignés_ se souligne au crayon.
 */
import { LIGNE_BUT } from './physique.js';
import { auPluriel, avecArticle, deNom } from './util.js';

const CLUBS = ['A', 'B'], autre = eq => (eq === 'A' ? 'B' : 'A');
const nb = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const virgule = (x, k) => Number(x).toFixed(k).replace('.', ',');
/* Le % d'arrêts d'un club, en chiffres de la LNH (« 91,2 % »), sans les tirs de barrage : ses deux gardiens, quand l'un a relevé l'autre. */
export function pctArrets({ gardiens, equipes, match }, eq) {
  const arrets = gardiens.find(g => g.equipe === eq).arrets + (equipes[eq].auxiliaire?.arrets || 0), contre = match.journal.filter(j => j.equipe !== eq && !j.fusillade).length;
  return arrets + contre ? `${virgule(100 * arrets / (arrets + contre), 1)} %` : '—';
}
/* Un club dans une phrase : « Les Penguins », « chez l'Avalanche », « du Wild » ; `accorde(singulier, pluriel)`. `an` : dit quand les deux clubs ont le même nom. */
export function sujet(nom, an = '') {
  const court = nom.split(/ (?:de|du|des) | d'/)[0], plus = an ? ` de ${an}` : '', le = avecArticle('le', court) + plus;
  return { court, bas: le, dit: le[0].toUpperCase() + le.slice(1), de: avecArticle('de', court) + plus, accorde: (s, p) => (auPluriel(court) ? p : s) };
}
const sujets = f => { const meme = sujet(f.nom('A')).court === sujet(f.nom('B')).court; return Object.fromEntries(CLUBS.map(eq => [eq, sujet(f.nom(eq), meme ? f.saison(eq) : '')])); };
/* La phrase de ce soir parmi celles qui sont vraies : elle tourne d'un match à l'autre, sans jamais redire celle d'hier s'il y en a deux. */
const dire = (f, l) => { const v = l.filter(Boolean); return v[f.n % v.length]; };

/* ---------- la variété ---------- */
/* Ce que coûte d'avoir été vu : beaucoup hier, plus rien `MEMOIRE` histoires plus tard. */
const MEMOIRE = 24;
const USURE = 9;
const usure = (genre, vus) => { const k = vus.lastIndexOf(genre); return k < 0 ? 0 : USURE * Math.max(0, 1 - (vus.length - 1 - k) / MEMOIRE); };
export const choisirHistoire = (l, vus) => l.reduce((m, q) => { const v = q.poids - usure(q.genre, vus); return !m || v > m.v ? { q, v } : m; }, null)?.q || null;
/* Seules les histoires s'usent : l'ouverture, le pointage ou les étoiles reviennent chaque fois. */
export const retenir = (vus, plans) => [...vus, ...plans.filter(q => q.poids).map(q => q.genre)].slice(-MEMOIRE);

/* ---------- d'où ça tire ---------- */
/* Un tir au but gardé par l'écran : { eq, p : sa période, x, y : en mètres, x vers le filet visé, but }. */
const ENCLAVE = { loin: 9, large: 6.5 };
export const dansLEnclave = t => LIGNE_BUT - t.x < ENCLAVE.loin && Math.abs(t.y) < ENCLAVE.large;

/*
 * Le compte, par l'écran, à chaque événement `v` : un tir au but (`tirs` du moteur : un lancer à côté n'en est pas un) là où il est parti, tourné vers
 * le filet visé ; un but garde aussi le chemin de la rondelle, un point tous les `PAS_DU_CHEMIN` s dans `images` ({ t, rondelle }, les dernières secondes).
 */
const PAS_DU_CHEMIN = 0.18;
export function noterLeTir(suivi, etat, v, images) {
  if (!/^(tir|arret|gel|but)$/.test(v.type)) return;
  const M = etat.match, R = etat.rondelle, vers = eq => p => [p.x, p.y].map(n => Math.round(10 * n * etat.equipes[eq].attaque) / 10), partis = suivi.partis ||= {}, vus = suivi.vus ||= { ...M.tirs };
  suivi.lances ||= []; suivi.traces ||= {};
  if (v.type === 'tir') { const eq = etat.patineurs.find(p => p.id === v.qui).equipe, [x, y] = vers(eq)(R); partis[eq] = { x, y, t: etat.t }; return; }
  for (const eq of CLUBS) {
    if (M.tirs[eq] <= vus[eq]) continue;
    vus[eq] = M.tirs[eq];
    const ici = vers(eq), but = v.type === 'but' && v.equipe === eq, d = partis[eq], [x, y] = ici((images.find(f => f.t > etat.t - 0.5) || etat).rondelle), p = d && etat.t - d.t < 3 ? d : { x, y, t: etat.t };
    suivi.lances.push({ eq, p: M.periode, x: p.x, y: p.y, but });
    partis[eq] = null;
    if (!but) continue;
    const chemin = [];
    let t0 = -Infinity;
    for (const f of images) if (f.t < p.t && f.t - t0 >= PAS_DU_CHEMIN) { t0 = f.t; chemin.push(ici(f.rondelle)); }
    suivi.traces[M.journal.length - 1] = [...chemin.filter(q => q[0] > 0), [p.x, p.y], [LIGNE_BUT + 0.5, ici(R)[1]]];
  }
}

/* ---------- l'avant-match ---------- */
/*
 * `f` : { nom(eq), saison(eq) : « 1984-85 », fiche(eq) : [v, d, n, p, points, buts pour, buts contre, rang] ou null, dit(eq) : « 49-20-11 »,
 * gardien(eq), meneur(eq) : { id, nom, p : sa vraie saison } ou null, franchise(eq), depart(eq) : [{ nom, poste }], locaux, vus, n,
 * dernier : { clubs : [deux clés], pointage, vainqueur : clé } ou null, cle(eq) }.
 */
const AN = s => Number(String(s).slice(0, 4)), VIEUX_BATON = 1985;
export function histoiresDAvant(f) {
  const S = sujets(f), l = [], ajoute = (genre, poids, q) => l.push({ genre, poids, ...q });
  const F = { A: f.fiche('A'), B: f.fiche('B') }, G = { A: f.gardien('A'), B: f.gardien('B') }, M = { A: f.meneur('A'), B: f.meneur('B') };
  const ecart = Math.abs(AN(f.saison('A')) - AN(f.saison('B'))), vieux = AN(f.saison('A')) <= AN(f.saison('B')) ? 'A' : 'B', jeune = autre(vieux);
  const sousG = p => (p ? [p.w != null && nb(p.w, 'victoire'), p.ga != null && virgule(p.ga, 2)].filter(Boolean).join(' · ') : '');
  // LE DUEL DES GARDIENS
  if (G.A && G.B) {
    const a = G.A.p, b = G.B.p, [bon, mou] = a?.ga <= b?.ga ? ['A', 'B'] : ['B', 'A'], loin = a?.ga != null && b?.ga != null && Math.abs(a.ga - b.ga) >= 0.5;
    ajoute('gardiens', 3 + (loin ? 0.5 : 0), { type: 'photos', titre: 'Entre les poteaux', gens: CLUBS.map(eq => ({ id: G[eq].id, eq, nom: G[eq].nom, sous: sousG(G[eq].p) })),
      dit: dire(f, ['Un des deux dort mal ce soir.', loin && `${G[bon].nom} en donnait ${virgule(G[bon].p.ga, 2)} par match. ${G[mou].nom}, ${virgule(G[mou].p.ga, 2)}.`, G.A.nom !== G.B.nom && `${G.A.nom} à un bout, ${G.B.nom} à l'autre.`]) });
  }
  // LES ANNÉES QUI SÉPARENT LES DEUX CLUBS, ou le même club à deux époques
  const meme = f.franchise('A') === f.franchise('B');
  if (ecart >= 8 || (meme && ecart)) {
    const D = Object.fromEntries(CLUBS.map(eq => [eq, M[eq] || G[eq]]));
    if (D.A && D.B) ajoute(meme ? 'meme' : 'annees', meme ? 6 : 2 + Math.min(2, ecart / 20), { type: 'photos', titre: meme ? 'Contre eux-mêmes' : nb(ecart, 'an') + ' d\'écart', gens: [vieux, jeune].map(eq => ({ id: D[eq].id, eq, nom: D[eq].nom, sous: f.saison(eq) })),
      dit: dire(f, meme ? [`La même équipe, ${nb(ecart, 'an')} plus tard.`, 'Un seul des deux gagne pour la famille.']
        : [`Personne a averti ${D[vieux].nom}.`, AN(f.saison(vieux)) < VIEUX_BATON && `En ${AN(f.saison(vieux)) + 1}, les bâtons étaient en bois.`, `${ecart} ans entre les deux. Ce soir, la même glace.`]) });
  }
  // LE MENEUR À SURVEILLER
  const pts = eq => M[eq]?.p?.pt || 0, gros = pts('A') >= pts('B') ? 'A' : 'B';
  if (pts(gros)) {
    const m = M[gros], p = m.p, O = S[autre(gros)];
    ajoute('meneur', 2 + Math.min(3, pts(gros) / 50), { type: 'colle', eq: gros, id: m.id, titre: 'À surveiller', nom: m.nom, dit: p.gp ? `${nb(p.pt, 'point')} en ${nb(p.gp, 'match')}` : nb(p.pt, 'point'),
      sous: dire(f, [`Quelqu'un chez ${O.bas} va l'avoir dans les pattes toute la soirée.`, 'S\'il touche à la rondelle, levez-vous.', G[autre(gros)] && `${G[autre(gros)].nom} sait à quoi il ressemble.`]) });
  }
  if (F.A && F.B) {
    // LES DEUX FICHES
    const [haut, bas] = F.A[4] >= F.B[4] ? ['A', 'B'] : ['B', 'A'], d = F[haut][4] - F[bas][4];
    ajoute('fiches', 2 + Math.min(2, d / 25), { type: 'table', titre: 'Sur papier', rangs: [[f.dit('A'), 'Fiche', f.dit('B')], [F.A[4], 'Points', F.B[4]], [F.A[5], 'Buts pour', F.B[5]], [F.A[6], 'Buts contre', F.B[6]]],
      dit: d ? dire(f, [`${nb(d, 'point')} de plus pour ${S[haut].bas}. _Sur papier_.`, `${S[bas].dit} ${S[bas].accorde('part', 'partent')} de plus loin.`]) : 'Pareils au classement. Pas pour longtemps.' });
    // L'ATTAQUE CONTRE LA DÉFENSE
    for (const eq of CLUBS) {
      const o = autre(eq), m = x => x[0] + x[1] + x[2] + x[3] || 1, pour = F[eq][5] / m(F[eq]), contre = F[o][6] / m(F[o]);
      if (pour >= 3.7 && contre <= 2.9) ajoute('attaque', 4 + (pour - contre) / 2, { type: 'stat', titre: 'Le feu et la glace', mot: eq === 'A' ? 'Buts marqués, buts accordés' : 'Buts accordés, buts marqués', a: eq === 'A' ? F.A[5] : F.A[6], b: eq === 'A' ? F.B[6] : F.B[5],
        dit: dire(f, ['Un des deux chiffres va craquer.', `${S[eq].dit} ${S[eq].accorde('remplit', 'remplissent')} les filets. ${S[o].dit} ${S[o].accorde('ferme', 'ferment')} la porte.`]) });
    }
  }
  // LA REVANCHE : les mêmes deux clubs que la dernière fois
  const D = f.dernier;
  if (D && CLUBS.every(eq => D.clubs.includes(f.cle(eq))) && f.cle('A') !== f.cle('B')) {
    const g = CLUBS.find(eq => f.cle(eq) === D.vainqueur), p = autre(g);
    ajoute('revanche', 5.5, { type: 'photos', titre: 'La dernière fois', coin: D.pointage, gens: CLUBS.map(eq => ({ eq, nom: S[eq].court })), dit: dire(f, [`${S[p].dit} ${S[p].accorde('n\'a', 'n\'ont')} pas oublié.`, `${D.pointage} pour ${S[g].bas}. On remet ça.`]) });
  }
  return l;
}
export function avantMatch(f) {
  const S = sujets(f), chez = S[f.locaux], visite = S[autre(f.locaux)], F = { A: f.fiche('A'), B: f.fiche('B') }, q = choisirHistoire(histoiresDAvant(f), f.vus);
  const titre = dire(f, [`Ce soir, chez ${chez.bas}`, `${visite.dit} chez ${chez.bas}`, `${chez.dit} ${chez.accorde('reçoit', 'reçoivent')}`]);
  const ouverture = { genre: 'ouverture', type: 'photos', titre, gens: CLUBS.map(eq => ({ eq, nom: S[eq].court, sous: [f.saison(eq), F[eq] && f.dit(eq)].filter(Boolean).join(' · ') })),
    dit: F.A && F.B && F.A[7] === 1 && F.B[7] === 1 ? 'Deux premiers au classement général. Un des deux va perdre.' : '' };
  const d = { A: f.depart('A'), B: f.depart('B') }, centre = eq => d[eq].find(s => s.poste === 'C')?.nom;
  const depart = { genre: 'depart', type: 'depart', titre: 'Pour commencer', noms: d, dit: centre('A') && centre('B') ? `La mise au jeu : ${centre('A')} contre ${centre('B')}.` : '' };
  return [ouverture, q, depart].filter(Boolean);
}

/* ---------- entre les périodes ---------- */
/*
 * `f` : { periode, pointage, journal, tirs(eq) : ceux de la période, tirsDuMatch, lances : tous les tirs au but, traces : le chemin des buts
 * (par rang au journal), an, zone, echecs, mej, nom(eq), saison(eq), gardien(eq) : { id, nom, arrets, contre }, joueur(id) : { nom, eq },
 * vedette(eq) : { id, nom, eq, buts, aides, tirs, echecs } ou null, quand(but), toi : ton club ou null, suite : 'periode', 'prolongation',
 * 'fusillade', vus, n }.
 */
const APRES = { 1: 'Après une période', 2: 'Après deux périodes', 3: 'Après trois périodes' };
const ECART = { tirs: 3, part: 1.4, echecs: 6, zone: 62, secondes: 20, enclave: 5, gardien: 8 };
const enChiffres = v => [v.buts && nb(v.buts, 'but'), v.aides && nb(v.aides, 'passe'), !(v.buts + v.aides) && nb(v.tirs, 'tir')].filter(Boolean).join(' · ');
export function lePointage(f) {
  const S = sujets(f), P = f.pointage, buts = f.journal.map((j, i) => ({ ...j, i })).filter(j => j.periode === f.periode && !j.fusillade), n = { A: buts.filter(j => j.equipe === 'A').length, B: buts.filter(j => j.equipe === 'B').length };
  let dit;
  if (!buts.length) dit = P.A + P.B ? 'Aucun but dans la période. _Rien n\'a bougé_.' : dire(f, ['Toujours aucun but. Les deux gardiens ferment la porte.', 'Zéro partout. Le premier but va peser lourd.']);
  else if (n.A === n.B) dit = `${nb(n.A, 'but')} de chaque côté. Personne se détache.`;
  else {
    const q = n.A > n.B ? 'A' : 'B', o = autre(q), avant = (P[q] - n[q]) - (P[o] - n[o]), apres = P[q] - P[o], s = S[q];
    const fait = apres < 0 ? s.accorde('revient dans le match', 'reviennent dans le match') : apres === 0 ? s.accorde('crée l\'égalité', 'créent l\'égalité')
      : avant < 0 ? s.accorde('renverse le match', 'renversent le match') : avant === 0 ? s.accorde('prend les devants', 'prennent les devants') : s.accorde('creuse l\'écart', 'creusent l\'écart');
    dit = `${s.dit} ${fait} : ${n[o] ? `${nb(n[q], 'but')} contre ${n[o]}` : `${nb(n[q], 'but')} sans réplique`}.`;
  }
  const LIGNES = 4, l = buts.slice(-LIGNES).map(j => ({ eq: j.equipe, gros: j.qui ? f.joueur(j.qui).nom : S[j.equipe].court, petit: f.quand(j) }));
  return { genre: 'pointage', type: 'liste', titre: f.periode > 3 ? 'Après la prolongation' : APRES[f.periode], coin: `${P.A} – ${P.B}`, lignes: l.length ? l : CLUBS.map(eq => ({ eq, gros: S[eq].court, petit: `${nb(f.tirs(eq), 'tir')} dans la période` })), dit };
}
/* Un but au crayon : le chemin de la rondelle, d'où le tir est parti. */
function auCrayon(f, i, genre, titre) {
  const j = f.journal[i], t = f.traces[i];
  if (!j?.qui || !t || t.length < 3) return null;
  return { genre, type: 'but', titre, eq: j.equipe, trace: t, gros: f.joueur(j.qui).nom, dit: `${f.quand(j)}. ${j.aides.length ? `Passe${j.aides.length > 1 ? 's' : ''} ${j.aides.map(a => deNom(f.joueur(a).nom)).join(' et ')}.` : 'Tout seul.'}` };
}
export function piecesDEntracte(f) {
  const S = sujets(f), P = f.pointage, l = [], ajoute = (genre, poids, q) => q && l.push({ poids, ...q, genre });
  const T = f.lances, de = eq => T.filter(t => t.eq === eq), pres = eq => de(eq).filter(dansLEnclave).length, n = { A: de('A').length, B: de('B').length };
  const stat = (titre, mot, a, b, dit) => ({ type: 'stat', titre, mot, a, b, dit });
  // D'OÙ ÇA TIRE
  if (n.A + n.B >= 6) {
    const d = n.A >= n.B ? 'A' : 'B', e = autre(d), k = pres(d), g = f.gardien(e), domine = n[d] - n[e] >= ECART.tirs && n[d] >= ECART.part * n[e];
    ajoute('tirs', 4 + (domine ? 1 : 0), { type: 'tirs', titre: 'D\'où ça tire', coin: `${n.A} – ${n.B}`, tirs: T,
      dit: k === n[d] ? `${S[d].dit} : ${nb(n[d], 'tir')}, _tous dans l'enclave_.` : k >= 0.6 * n[d] ? `${S[d].dit} : ${nb(n[d], 'tir')}, dont ${k} _dans l'enclave_.` : k <= 0.3 * n[d] ? `${S[d].dit} : ${nb(n[d], 'tir')}, seulement ${k} _dans l'enclave_.` : domine ? (P[d] > P[e] ? `${S[d].dit} ${S[d].accorde('domine', 'dominent')}, et le pointage suit.` : `${S[d].dit} ${S[d].accorde('domine', 'dominent')}. ${g.nom} _tient bon_.`) : `De l'enclave : ${pres('A')} pour ${S.A.bas}, ${pres('B')} pour ${S.B.bas}.` });
  }
  // LE DERNIER BUT DE LA PÉRIODE, AU CRAYON
  const i = f.journal.findLastIndex(j => j.periode === f.periode && !j.fusillade && !j.punition);
  if (i >= 0) ajoute('but', 4.2, auCrayon(f, i, 'but', 'Comment c\'est rentré'));
  // LE GARDIEN QUI VOLE LE MATCH
  for (const eq of CLUBS) {
    const g = f.gardien(eq), s = g.arrets + g.contre, part = g.arrets / (s || 1);
    if (g.arrets >= ECART.gardien && part >= 0.88) ajoute('gardien', 2 + g.arrets / 6 + (g.contre ? 0 : 1), { type: 'colle', eq, id: g.id, titre: g.contre ? 'Merci au gardien' : 'Rien ne passe', nom: g.nom, dit: `${nb(g.arrets, 'arrêt')} sur ${nb(s, 'tir')}`, sous: P[eq] < P[autre(eq)] ? 'Sans lui, ce serait déjà fini.' : dire(f, ['Sans lui, on parle d\'un autre pointage.', 'Ses poteaux lui doivent une bière.', 'Essayez autre chose.']) });
  }
  // LE DUEL : le meilleur de chaque club
  const V = { A: f.vedette('A'), B: f.vedette('B') }, pt = v => (v ? v.buts + v.aides : 0);
  if (pt(V.A) && pt(V.B)) ajoute('duel', 3 + Math.min(pt(V.A), pt(V.B)), { type: 'photos', titre: 'Coup pour coup', gens: CLUBS.map(eq => ({ id: V[eq].id, eq, nom: V[eq].nom, sous: enChiffres(V[eq]) })), dit: pt(V.A) === pt(V.B) ? 'Personne veut lâcher le premier.' : `Avantage ${V[pt(V.A) > pt(V.B) ? 'A' : 'B'].nom}, pour l'instant.` });
  const H = pt(V.A) >= pt(V.B) ? V.A : V.B;
  if (pt(H)) ajoute('vedette', 2.5 + 0.8 * pt(H), { type: 'colle', eq: H.eq, id: H.id, titre: 'L\'homme de la soirée', nom: H.nom, dit: enChiffres(H), sous: P[H.eq] && pt(H) >= P[H.eq] ? 'Mêlé à tous les buts des siens.' : `Dans ${pt(H)} des ${P[H.eq]} buts des siens.` });
  // L'AVANTAGE NUMÉRIQUE, LE TEMPS EN ZONE, LES MISES EN ÉCHEC
  const z = f.zone || { A: 0, B: 0 }, zt = z.A + z.B;
  for (const eq of CLUBS) {
    const s = S[eq], a = f.an[eq], o = autre(eq), part = zt >= ECART.secondes ? Math.round(100 * z[eq] / zt) : 0, h = f.echecs[eq] - f.echecs[o], cote = x => `${f.an[x].buts} en ${f.an[x].occ}`;
    if (a.buts) ajoute('an', 3 + a.buts, stat('Un homme de plus', 'En avantage numérique', cote('A'), cote('B'), `${s.dit} ${s.accorde('fait', 'font')} payer les punitions.`));
    else if (a.occ >= 2) ajoute('an', 2 + a.occ / 2, stat('Un homme de plus', 'En avantage numérique', cote('A'), cote('B'), `${nb(a.occ, 'chance')} pour ${s.bas}. _Rien au tableau_.`));
    if (part >= ECART.zone) ajoute('zone', 2 + (part - 50) / 8, stat('Campés', 'Temps en zone adverse', `${eq === 'A' ? part : 100 - part} %`, `${eq === 'A' ? 100 - part : part} %`, `${s.dit} ${s.accorde('s\'installe', 's\'installent')} chez ${S[o].bas}.`));
    if (h >= ECART.echecs) ajoute('echecs', 2 + h / 5, stat('Ça brasse', 'Mises en échec', f.echecs.A, f.echecs.B, `${s.dit} ${s.accorde('finit ses', 'finissent leurs')} mises en échec.`));
  }
  return l;
}
/* LES DEVOIRS : ce que ton coach écrit au tableau pour la suite, tiré des comptes du match ; sans club à toi, ceux du club qui tire de l'arrière. */
export function lesDevoirs(f) {
  const S = sujets(f), P = f.pointage, eq = f.toi || (P.A > P.B ? 'B' : 'A'), o = autre(eq), s = S[eq], miens = f.lances.filter(t => t.eq === eq), pres = miens.filter(dansLEnclave).length, l = [];
  const T = f.tirsDuMatch, z = f.zone || { A: 0, B: 0 }, zt = z.A + z.B, m = f.mej[eq] + f.mej[o], part = Math.round(100 * z[eq] / (zt || 1));
  const note = (poids, gros, petit) => l.push({ poids, eq, gros, petit });
  if (T[o] - T[eq] >= ECART.tirs) note((T[o] - T[eq]) / 3, 'Tirer plus', `${T[eq]} contre ${T[o]}`);
  if (miens.length >= ECART.enclave && pres / miens.length < 0.4) note(3, 'Aller devant le filet', `${nb(pres, 'tir')} sur ${miens.length} dans l'enclave`);
  if (f.an[o].occ >= 2) note(1 + f.an[o].occ, 'Rester hors du banc', nb(f.an[o].occ, 'punition'));
  if (m >= 8 && f.mej[eq] / m < 0.45) note(2.5, 'Gagner les mises au jeu', `${f.mej[eq]} sur ${m}`);
  if (f.echecs[o] - f.echecs[eq] >= 5) note(2, 'Finir ses mises en échec', `${f.echecs[eq]} contre ${f.echecs[o]}`);
  if (zt >= ECART.secondes && part <= 40) note(2.8, 'Garder la rondelle chez eux', `${part} % du temps`);
  if (!f.an[eq].buts && f.an[eq].occ >= 2) note(2.6, 'Compter à cinq contre quatre', `0 en ${f.an[eq].occ}`);
  l.sort((a, b) => b.poids - a.poids);
  const d = P[eq] - P[o], reste = f.periode === 1 ? 'Deux périodes pour le faire.' : 'Vingt minutes pour le faire.';
  const dit = f.suite === 'fusillade' ? 'Un tireur, un gardien, _pas de deuxième chance_.' : f.suite === 'prolongation' ? 'Le prochain but finit le match.'
    : d < 0 ? `Il en manque ${d === -1 ? 'un' : -d}. ${reste}` : d === 0 ? 'Égal. Le prochain but vaut cher.' : d === 1 ? 'Un but d\'avance, _c\'est rien_.' : `${d} buts d'avance. Personne regarde le tableau.`;
  return { genre: 'devoirs', type: 'liste', titre: `Au tableau ${s.de}`, cases: true, lignes: l.length ? l.slice(0, 3) : [{ eq, gros: P[eq] > P[o] ? 'Refaire la même chose' : 'Tirer, tirer, tirer', petit: `${nb(T[eq], 'tir')} contre ${T[o]}` }], dit };
}
/* Rien de neuf à raconter ? Deux plans suffisent : jamais la même histoire deux fois de suite. */
export const entrePeriodes = f => [lePointage(f), choisirHistoire(piecesDEntracte(f).filter(q => q.genre !== f.vus.at(-1)), f.vus), lesDevoirs(f)].filter(Boolean);

/* ---------- l'après-match ---------- */
/* Les mêmes faits qu'à l'entracte, plus { vainqueur, etoiles : [{ id, eq, nom, gardien, stats }], fusillade, prolongation }. */
export function finale(f) {
  const S = sujets(f), P = f.pointage, g = f.vainqueur, p = autre(g), d = P[g] - P[p], G = f.gardien(g), W = S[g], Q = S[p], de = f.journal.filter(j => !j.fusillade), gagnant = de.filter(j => j.equipe === g)[P[p]];
  let retard = 0; { let e = 0; for (const j of de) { e += j.equipe === g ? 1 : -1; retard = Math.max(retard, -e); } }
  const qui = gagnant?.qui && f.joueur(gagnant.qui).nom;
  const [genre, dit] = f.fusillade ? ['barrage', 'Trois périodes, une prolongation. Réglé en tirs de barrage.'] : f.prolongation ? ['prolongation', qui ? `${qui} finit ça en prolongation.` : 'Réglé en prolongation.']
    : !P[p] ? ['blanchissage', `${nb(G.arrets, 'arrêt')}, aucun but. ${G.nom} a _barré la porte_.`] : retard >= 2 ? ['remontee', `${W.dit} ${W.accorde('tirait', 'tiraient')} de l'arrière par ${retard}. _Effacé_.`]
      : d >= 4 ? ['volee', dire(f, [`${P[g]} buts. ${Q.dit} ${Q.accorde('veut', 'veulent')} rentrer à la maison.`, 'C\'était réglé bien avant la sirène.'])] : d === 1 ? ['serree', dire(f, ['Un but. C\'est tout ce qui les sépare.', qui && `Ça tient au but ${deNom(qui)}.`])]
        : ['final', dire(f, [`${W.dit} ${W.accorde('repart', 'repartent')} avec la victoire.`, `${d} buts de mieux pour ${W.bas}.`])];
  return { genre, type: 'photos', titre: 'Final', gens: CLUBS.map(eq => ({ eq, nom: S[eq].court, gros: P[eq], perd: eq === p })), dit, gagnant: gagnant ? f.journal.indexOf(gagnant) : -1 };
}
export function apresMatch(f) {
  const S = sujets(f), fin = finale(f), g = f.vainqueur, p = autre(g), P = f.pointage, Gp = f.gardien(p), E = f.etoiles, T = f.tirsDuMatch;
  const but = f.fusillade ? null : auCrayon(f, fin.gagnant, 'gagnant', 'Le but gagnant');
  const premiere = E[0], part = premiere && !premiere.gardien ? premiere.stats.buts + premiere.stats.aides : 0;
  const etoiles = E.length ? { genre: 'etoiles', type: 'photos', titre: 'Les trois étoiles', gens: E.map((e, i) => ({ id: e.id, eq: e.eq, nom: e.nom, sous: `${'★'.repeat(i + 1)} ${e.gardien ? nb(e.stats.arrets, 'arrêt') : enChiffres(e.stats)}` })),
    dit: Gp.arrets >= 12 && E.some(e => e.id === Gp.id) ? `${Gp.nom} en a arrêté ${Gp.arrets}. Ça a pas suffi.` : part && part === P[premiere.eq] ? `${premiere.nom} est mêlé à tous les buts des siens.` : premiere?.gardien ? `Ce soir, le filet appartenait à ${premiere.nom}.` : '' } : null;
  // LE CHIFFRE DU MATCH : le plus parlant, pas celui d'hier
  const l = piecesDEntracte(f).filter(q => ['tirs', 'an', 'zone', 'echecs'].includes(q.genre));
  if (T[p] - T[g] >= ECART.tirs) l.push({ genre: 'vole', poids: 6, type: 'stat', titre: 'Le chiffre du match', mot: 'Tirs', a: T.A, b: T.B, dit: `${S[p].dit} ${S[p].accorde('a', 'ont')} tiré plus. ${S[g].dit} ${S[g].accorde('a', 'ont')} compté plus.` });
  const chiffre = choisirHistoire(l, f.vus);
  return [fin, but, etoiles, chiffre && { ...chiffre, titre: 'Le chiffre du match' }].filter(Boolean);
}
