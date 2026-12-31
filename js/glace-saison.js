/*
 * SUR GLACE, LA SAISON COURTE (JP, 29 déc. 2026 : *pouvoir jouer une année ou qqchose de même* ; sur carte : « Une saison courte »). Vingt
 * matchs contre les vrais clubs de l'année, tous joués sur la glace, puis les séries (*comme irl, mais je peux choisir avant*). Les autres matchs de la ligue se tirent au dé
 * (`tirerUnMatch`), selon l'écart des cotes. Rien ici ne touche à l'écran ni au moteur : js/sur-glace.js joue le match et rend son pointage
 * (`jouerLeSoir`) — check_glace_saison.
 */
import { generateur, entierDeGraine } from './util.js';
import { ramenerLeRival } from './glace-rivaux.js';

/* `ecart` : ce que vaut un point de cote sur 100 dans les buts attendus ; `barrage` : le même, dans une prolongation à pile ou face. */
export const SAISON = { matchs: 20, dehors: 10, buts: 3, ecart: 0.0286, barrage: 0.005 };
/*
 * LES SÉRIES, au choix avant la saison. « Les vraies » suivent l'année : huit clubs en trois tours de 4 de 7 jusqu'en 1974 ; douze clubs
 * jusqu'en 1979, les quatre premiers exemptés d'un premier tour de 2 de 3 ; seize ensuite, le premier tour en 3 de 5 jusqu'en 1986, puis 4 de
 * 7 partout. Une simplification : le premier joue le dernier au classement de la ligue, sans divisions.
 */
export const SERIES = { vraies: ['Les vraies', 'comme cette année-là'], courtes: ['Courtes', 'les mêmes clubs, 2 de 3'], eclair: ['Éclair', '4 clubs, 2 de 3'] };
export function formatDesSeries(annee, choix = 'vraies') {
  const an = parseInt(annee, 10);
  if (choix === 'eclair') return { clubs: 4, exempts: 0, gagner: [2, 2] };
  const F = an < 1974 ? { clubs: 8, exempts: 0, gagner: [4, 4, 4] } : an < 1979 ? { clubs: 12, exempts: 4, gagner: [2, 4, 4, 4] } : { clubs: 16, exempts: 0, gagner: [an < 1986 ? 3 : 4, 4, 4, 4] };
  return choix === 'courtes' ? { ...F, gagner: F.gagner.map(() => 2) } : F;
}

/*
 * Le calendrier : tout le monde se voit avant de se revoir (la méthode du cercle), et le domicile se partage. Un nombre impair de clubs en
 * laisse un au repos chaque soir ; les matchs qui lui manquent se jouent à la fin. Chacun finit à `matchs` matchs. Rend des soirs de
 * [domicile, visiteur].
 */
export function calendrier(codes, matchs) {
  const table = codes.length % 2 ? [...codes, null] : codes, n = table.length, tour = n - 1;
  const chez = Object.fromEntries(codes.map(c => [c, 0])), joues = { ...chez }, vus = {}, paire = (a, b) => (a < b ? a + b : b + a);
  const poser = (a, b, i) => { const [d, v] = chez[a] < chez[b] || (chez[a] === chez[b] && i % 2 === 0) ? [a, b] : [b, a]; chez[d]++; joues[a]++; joues[b]++; vus[paire(a, b)] = (vus[paire(a, b)] || 0) + 1; return [d, v]; };
  const soirs = Array.from({ length: matchs }, (_, s) => {
    const r = s % tour, place = i => (i === 0 ? table[0] : table[1 + (i - 1 + r) % tour]);
    return Array.from({ length: n / 2 }, (__, i) => [place(i), place(n - 1 - i), i + r]).filter(([a, b]) => a && b).map(([a, b, i]) => poser(a, b, i));
  });
  for (let L; (L = codes.filter(c => joues[c] < matchs).sort((a, b) => joues[a] - joues[b])).length > 1;) {
    const soir = [];
    while (L.length > 1) {   // contre celui qu'il a le moins vu
      const a = L.shift(), b = L.reduce((x, y) => ((vus[paire(a, y)] || 0) < (vus[paire(a, x)] || 0) ? y : x));
      L.splice(L.indexOf(b), 1); soir.push(poser(a, b, soir.length));
    }
    soirs.push(soir);
  }
  return soirs;
}

/* La ligue de l'année au complet, dans un ordre tiré au dé : le calendrier change d'une saison à l'autre. */
export function nouvelleSaison({ graine, annee, toi, clubs, series = 'vraies' }) {
  const de = generateur(entierDeGraine(`${graine}|ligue`)), ligue = clubs.map(({ code, ov }) => ({ code, ov }));
  for (let i = ligue.length - 1; i > 0; i--) { const j = Math.floor(de() * (i + 1)); [ligue[i], ligue[j]] = [ligue[j], ligue[i]]; }
  const S = {
    v: 1, graine, annee, toi, clubs: ligue, format: formatDesSeries(annee, series),
    soirs: calendrier(ligue.map(c => c.code), SAISON.matchs), soir: 0,
    fiches: Object.fromEntries(ligue.map(c => [c.code, { v: 0, d: 0, dp: 0, bp: 0, bc: 0 }])),
    tiens: [], series: null, fin: null,
  };
  passerLesRepos(S);
  return S;
}

const poisson = (l, de) => { let k = 0, p = de(); for (const s = Math.exp(-l); p > s; k++) p *= de(); return k; };
/* Un match entre deux clubs de l'ordinateur : { d, v : leurs buts, dp : fini après la troisième }. */
export function tirerUnMatch(ovD, ovV, de) {
  const x = (ovD - ovV) * SAISON.ecart / 2;
  let d = poisson(SAISON.buts * Math.exp(x), de), v = poisson(SAISON.buts * Math.exp(-x), de);
  const dp = d === v;
  if (dp) { if (de() < 0.5 + (ovD - ovV) * SAISON.barrage) d++; else v++; }
  return { d, v, dp };
}
function noter(S, code, pour, contre, dp) {
  const f = S.fiches[code];
  f.bp += pour; f.bc += contre;
  if (pour > contre) f.v++; else if (dp) f.dp++; else f.d++;
}
const pointsDe = f => 2 * f.v + f.dp;
export const matchsDe = f => f.v + f.d + f.dp;
/* Les points, puis les victoires, puis les buts pour moins les buts contre ; encore pareils, l'ordre de la ligue. */
export function classement(S) {
  return S.clubs.map(({ code, ov }, i) => ({ code, ov, i, ...S.fiches[code], pts: pointsDe(S.fiches[code]) }))
    .sort((a, b) => b.pts - a.pts || b.v - a.v || (b.bp - b.bc) - (a.bp - a.bc) || a.i - b.i)
    .map((l, i) => ({ ...l, rang: i + 1 }));
}
const cote = (S, code) => S.clubs.find(c => c.code === code).ov;

const deDuSoir = (S, mot) => generateur(entierDeGraine(`${S.graine}|${mot}`));
function tirerLeSoir(S) {
  const de = deDuSoir(S, `soir${S.soir}`);
  for (const [d, v] of S.soirs[S.soir]) {
    if (d === S.toi || v === S.toi) continue;
    const r = tirerUnMatch(cote(S, d), cote(S, v), de);
    noter(S, d, r.d, r.v, r.dp); noter(S, v, r.v, r.d, r.dp);
  }
  S.soir++;
}
/* Les soirs où tu ne joues pas se tirent d'un coup, jusqu'à ton prochain match ; après le dernier, les séries. */
function passerLesRepos(S) {
  while (S.soir < S.soirs.length && !S.soirs[S.soir].some(m => m.includes(S.toi))) tirerLeSoir(S);
  if (S.soir < S.soirs.length) return;
  const rangs = classement(S).slice(0, Math.min(S.format.clubs, S.clubs.length)).map(l => l.code);
  S.series = { ronde: 1, rangs, duels: duelsDe(rangs.slice(S.format.exempts)), passes: [] };
  avancerLesSeries(S);
}

const dansLeDuel = (S, x) => x.haut === S.toi || x.bas === S.toi;
/*
 * Ton prochain match : { contre, chez, lieu, match } pendant la saison, { …, ronde, partie, duel } en séries, null quand c'est fini pour toi.
 * Ton dixième match se joue dehors.
 */
export function prochain(S) {
  if (S.fin) return null;
  if (!S.series) {
    const [d, v] = S.soirs[S.soir].find(m => m.includes(S.toi)), match = S.tiens.length + 1;
    return { contre: d === S.toi ? v : d, chez: d === S.toi, lieu: match === SAISON.dehors ? 'dehors' : 'arena', match };
  }
  const duel = S.series.duels.find(x => dansLeDuel(S, x)), partie = duel.vh + duel.vb + 1, haut = duel.haut === S.toi;
  // le mieux classé reçoit les deux premiers et les matchs impairs de la fin ; en 2 de 3, le premier et le troisième
  const hautRecoit = gagner(S) === 2 ? partie !== 2 : [1, 2, 5, 7].includes(partie);
  return { contre: haut ? duel.bas : duel.haut, chez: haut === hautRecoit, lieu: 'arena', ronde: S.series.ronde, partie, duel };
}

const duelsDe = L => Array.from({ length: L.length / 2 }, (_, i) => ({ haut: L[i], bas: L[L.length - 1 - i], vh: 0, vb: 0 }));
export const gagner = S => S.format.gagner[S.series.ronde - 1];
const fini = (S, x) => Math.max(x.vh, x.vb) === gagner(S);
const gagnant = x => (x.vh > x.vb ? x.haut : x.bas);
/* La ronde suivante, ou la Coupe. Exempté, éliminé ou hors des séries, ce qui se joue sans toi se tire d'un coup. */
function avancerLesSeries(S) {
  const X = S.series;
  for (;;) {
    const mien = X.duels.find(x => dansLeDuel(S, x));
    if (mien && !fini(S, mien)) return;
    const de = deDuSoir(S, `ronde${X.ronde}`);
    for (const x of X.duels) while (!fini(S, x)) { const r = tirerUnMatch(cote(S, x.haut), cote(S, x.bas), de); if (r.d > r.v) x.vh++; else x.vb++; }
    if (mien && gagnant(mien) !== S.toi) X.sortie = X.ronde;
    const restent = [...(X.ronde === 1 ? X.rangs.slice(0, S.format.exempts) : []), ...X.duels.map(gagnant)].sort((a, b) => X.rangs.indexOf(a) - X.rangs.indexOf(b));
    X.passes.push(X.duels);
    if (restent.length === 1) {
      // `reste` : combien de rondes après celle qui t'a sorti (0, la finale), null hors des séries
      S.fin = { coupe: restent[0], place: classement(S).find(l => l.code === S.toi).rang, reste: X.sortie ? S.format.gagner.length - X.sortie : null, dedans: X.rangs.includes(S.toi) };
      return;
    }
    X.ronde++; X.duels = duelsDe(restent);
  }
}
/* Ton match est joué : ton pointage, puis les autres du soir et les soirs où tu te reposes. `dp` : fini après la troisième ; `coups` : leurs mises en échec ;
   `gants` : une bagarre (js/glace-rivaux.js). Rend ton rang, { avant, apres }. */
export function jouerLeSoir(S, { pour, contre, dp = false, coups = null, gants = false }) {
  const p = prochain(S), rang = () => classement(S).find(l => l.code === S.toi).rang, avant = rang();
  S.tiens.push({ contre: p.contre, chez: p.chez, lieu: p.lieu, bp: pour, bc: contre, dp, ...(coups == null ? {} : { coups }), ...(gants ? { gants } : {}), ...(p.ronde ? { ronde: p.ronde } : {}) });
  if (p.ronde) {
    if ((pour > contre) === (p.duel.haut === S.toi)) p.duel.vh++; else p.duel.vb++;
    avancerLesSeries(S);
    return { avant, apres: avant };
  }
  noter(S, S.toi, pour, contre, dp); noter(S, p.contre, contre, pour, dp);
  tirerLeSoir(S);
  passerLesRepos(S);
  ramenerLeRival(S);
  return { avant, apres: rang() };
}
/* Une saison gardée d'une autre forme, ou abîmée, ne se relit pas. */
export function relireLaSaison(texte) {
  try { const S = JSON.parse(texte || 'null'); return S && S.v === 1 && S.fiches?.[S.toi] && Array.isArray(S.soirs) && S.format ? S : null; } catch { return null; }
}
