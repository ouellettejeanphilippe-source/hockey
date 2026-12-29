/*
 * L'ANALYSE DE L'ENTRACTE (JP, 24 déc. 2026 : *faire aussi animation entre les périodes avec courte analyse du match*) : trois
 * phrases, tirées de ce que le moteur a compté. Pur, aucun dé : les mêmes faits disent la même chose (`check_encadres`).
 *
 *   1. le pointage : ce que la période a changé ;
 *   2. les tirs de la période : qui domine, et si ça paie ;
 *   3. ce qui pèse le plus : l'avantage numérique, le temps en zone, les mises en échec, ou la vedette.
 */
import { auPluriel, avecArticle } from './util.js';

const CLUBS = ['A', 'B'], autre = eq => (eq === 'A' ? 'B' : 'A');
/* À partir de quand un écart se dit. */
const ECART = { tirs: 3, part: 1.4, echecs: 6, zone: 62, secondes: 20 };
const nb = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
/* Le % d'arrêts d'un club, en chiffres de la LNH (« 91,2 % »), sans les tirs de barrage : ses deux gardiens, quand l'un a relevé l'autre. */
export function pctArrets({ gardiens, equipes, match }, eq) {
  const arrets = gardiens.find(g => g.equipe === eq).arrets + (equipes[eq].auxiliaire?.arrets || 0), contre = match.journal.filter(j => j.equipe !== eq && !j.fusillade).length;
  return arrets + contre ? `${(100 * arrets / (arrets + contre)).toFixed(1).replace('.', ',')} %` : '—';
}
/* Un club dans une phrase : « Les Penguins », « chez l'Avalanche », « du Wild » ; `accorde(singulier, pluriel)`. `an` : dit quand les deux clubs ont le même nom. */
export function sujet(nom, an = '') {
  const court = nom.split(/ (?:de|du|des) | d'/)[0], plus = an ? ` de ${an}` : '', le = avecArticle('le', court) + plus;
  return { court, bas: le, dit: le[0].toUpperCase() + le.slice(1), de: avecArticle('de', court) + plus, accorde: (s, p) => (auPluriel(court) ? p : s) };
}
/*
 * `f` : { periode, pointage, journal, tirs(eq) : ceux de la période, an, zone, echecs, club(eq) : son nom, gardien(eq) : { nom, arrets },
 * vedette : { nom, eq, buts, aides, tirs } ou null }. Rend [{ genre, eq, gros, dit }] : `gros`, le chiffre qui se lit de loin.
 */
export function analyser(f) {
  const S = Object.fromEntries(CLUBS.map(eq => [eq, sujet(f.club(eq))])), P = f.pointage, l = [];
  const buts = eq => f.journal.filter(j => j.equipe === eq && j.periode === f.periode && !j.fusillade).length, n = { A: buts('A'), B: buts('B') };
  const dire = (genre, eq, gros, dit) => l.push({ genre, eq, gros, dit });
  // 1. le pointage
  if (!n.A && !n.B) dire('pointage', null, `${P.A} – ${P.B}`, P.A + P.B ? 'Aucun but dans la période : le pointage n\'a pas bougé.' : 'Toujours aucun but : les deux gardiens ferment la porte.');
  else if (n.A === n.B) dire('pointage', null, `${P.A} – ${P.B}`, `${nb(n.A, 'but')} de chaque côté : personne ne se détache.`);
  else {
    const q = n.A > n.B ? 'A' : 'B', o = autre(q), avant = (P[q] - n[q]) - (P[o] - n[o]), apres = P[q] - P[o], s = S[q];
    const fait = apres < 0 ? s.accorde('revient dans le match', 'reviennent dans le match') : apres === 0 ? s.accorde('crée l\'égalité', 'créent l\'égalité')
      : avant < 0 ? s.accorde('renverse le match', 'renversent le match') : avant === 0 ? s.accorde('prend les devants', 'prennent les devants') : s.accorde('creuse l\'écart', 'creusent l\'écart');
    dire('pointage', q, `${P.A} – ${P.B}`, `${s.dit} ${fait} : ${n[o] ? `${nb(n[q], 'but')} contre ${n[o]}` : `${nb(n[q], 'but')} sans réplique`} dans la période.`);
  }
  // 2. les tirs
  const t = { A: f.tirs('A'), B: f.tirs('B') }, d = t.A >= t.B ? 'A' : 'B', e = autre(d), g = f.gardien(e);
  if (t[d] - t[e] >= ECART.tirs && t[d] >= ECART.part * t[e]) dire('tirs', d, `${t.A} – ${t.B}`, P[d] > P[e] ? `${S[d].dit} ${S[d].accorde('domine', 'dominent')} les tirs, et le pointage suit.` : `${S[d].dit} ${S[d].accorde('domine', 'dominent')} les tirs, mais ${g.nom} tient bon : ${nb(g.arrets, 'arrêt')}.`);
  else dire('tirs', null, `${t.A} – ${t.B}`, 'Les tirs sont partagés : le match est ouvert.');
  // 3. ce qui pèse le plus
  const V = f.vedette, z = f.zone || { A: 0, B: 0 }, zt = z.A + z.B, c = [];
  for (const eq of CLUBS) {
    const s = S[eq], a = f.an[eq], part = zt >= ECART.secondes ? Math.round(100 * z[eq] / zt) : 0, h = f.echecs[eq] - f.echecs[autre(eq)];
    if (a.buts) c.push([6 + a.buts, 'an', eq, `${a.buts} en ${a.occ}`, `${s.dit} ${s.accorde('profite', 'profitent')} de l'avantage numérique : ${nb(a.buts, 'but')} en ${nb(a.occ, 'occasion')}.`]);
    else if (a.occ >= 2) c.push([3 + a.occ / 2, 'an', eq, `0 en ${a.occ}`, `L'avantage numérique reste muet pour ${s.dit.replace(/^L/, 'l')}.`]);
    if (part >= ECART.zone) c.push([(part - 50) / 4, 'zone', eq, `${part} %`, `${s.dit} ${s.accorde('garde', 'gardent')} la rondelle dans la zone adverse.`]);
    if (h >= ECART.echecs) c.push([h / 3, 'echecs', eq, `${f.echecs.A} – ${f.echecs.B}`, `${s.dit} ${s.accorde('joue', 'jouent')} plus dur : les mises en échec le disent.`]);
  }
  if (V) {
    const pts = V.buts + V.aides;
    if (pts) c.push([3 + 2 * pts, 'vedette', V.eq, nb(pts, 'point'), `${V.nom} mène l'attaque : ${[V.buts && nb(V.buts, 'but'), V.aides && nb(V.aides, 'passe')].filter(Boolean).join(', ')}.`]);
    else c.push([1, 'vedette', V.eq, nb(V.tirs, 'tir'), `${V.nom} cogne à la porte, sans but encore.`]);
  }
  const plus = c.sort((x, y) => y[0] - x[0])[0];
  if (plus) dire(...plus.slice(1));
  return l;
}
