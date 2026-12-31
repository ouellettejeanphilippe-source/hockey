/*
 * SUR GLACE, LES RIVALITÉS DE TA SAISON (JP, 31 déc. 2026, sur carte : « Des rivalités dans la saison » ; un club qui t'a battu ou brassé
 * revient plus chaud). Rien ne se garde à part : la chaleur se recompte de tes matchs (`S.tiens`), donc une saison commencée avant en a
 * aussi, et elle suit d'un appareil à l'autre. Ce qu'elle change : le calendrier ramène le rival, l'écran de la saison et l'avant-match
 * disent pourquoi, la foule hue, et le jeu brasse plus, des deux côtés pareil (`CHALEUR`, js/physique.js) — check_glace_rivaux.
 */

/*
 * `vieille` : ce que vaut une rivalité d'avant toi ; `perdu`, `vole` (en prolongation), `volee` (par `ecart` buts), `gants`, `brasse` (leurs
 * mises en échec, `trop` fois ce que les autres te donnent) : ce que chaque match ajoute ; `regle` : ce qu'il en reste quand tu les bats ;
 * `chaud` : à partir d'ici, c'est un compte à régler ; `max` : le plus chaud. `retours` : tes matchs où le calendrier ramène un rival, qui
 * est à au moins `repos` matchs du dernier et du prochain, et ne vient pas plus de `fois` fois.
 */
export const RIVAUX = { vieille: 1, perdu: 1, vole: 0.5, volee: 0.5, ecart: 3, gants: 1, brasse: 0.5, trop: 1.3, regle: 0.4, chaud: 1, max: 3, retours: [7, 12, 17], repos: 3, fois: 3 };
/* Les vieilles chicanes de la LNH : deux clubs, de quelle année à quelle année. */
const VIEILLES = [['MTL', 'BOS', 1924, 2100], ['MTL', 'TOR', 1917, 2100], ['MTL', 'QUE', 1979, 1994], ['CGY', 'EDM', 1980, 2100], ['NYI', 'NYR', 1972, 2100], ['NJD', 'NYR', 1982, 2100], ['PHI', 'PIT', 1967, 2100],
  ['CHI', 'DET', 1926, 2012], ['CHI', 'STL', 1967, 2100], ['COL', 'DET', 1995, 2003], ['LAK', 'ANA', 1993, 2100], ['TBL', 'FLA', 1993, 2100], ['OTT', 'TOR', 1992, 2100], ['PIT', 'WSH', 1986, 2100]];
export const vieilleChicane = (a, b, annee) => { const an = parseInt(annee, 10); return VIEILLES.some(([x, y, de, a2]) => ((x === a && y === b) || (x === b && y === a)) && an >= de && an <= a2); };

const contreEux = (S, code) => S.tiens.filter(t => t.contre === code);
/* Leurs mises en échec dépassent ce que tes autres adversaires te donnent. */
function brasse(S, t) {
  const L = S.tiens.filter(x => x !== t && x.coups != null);
  return t.coups != null && L.length > 1 && t.coups > RIVAUX.trop * L.reduce((a, x) => a + x.coups, 0) / L.length;
}
/* Ce qu'il y a entre toi et ce club, de 0 à `max` : chaque défaite chauffe, une victoire règle une bonne part du compte. */
export function chaleurDe(S, code) {
  let h = vieilleChicane(S.toi, code, S.annee) ? RIVAUX.vieille : 0;
  for (const t of contreEux(S, code)) {
    if (t.bp > t.bc) h *= RIVAUX.regle; else h += RIVAUX.perdu + (t.dp ? RIVAUX.vole : t.bc - t.bp >= RIVAUX.ecart ? RIVAUX.volee : 0);
    h += (t.gants ? RIVAUX.gants : 0) + (brasse(S, t) ? RIVAUX.brasse : 0);
  }
  return Math.min(RIVAUX.max, h);
}
/*
 * LE CALENDRIER RAMÈNE LE PLUS CHAUD : dans une ligue de 18 à 32 clubs, on ne se verrait qu'une fois. À ton 7e, 12e et 17e match, le rival
 * prend la place du club prévu, qui prend la sienne : personne ne joue un match de plus ni de moins.
 */
export function ramenerLeRival(S) {
  if (S.series || !RIVAUX.retours.includes(S.tiens.length + 1)) return;
  const soir = S.soirs[S.soir], mien = soir.find(m => m.includes(S.toi)), prevu = mien.find(c => c !== S.toi), voisins = [...S.tiens.slice(-RIVAUX.repos).map(t => t.contre), ...S.soirs.slice(S.soir + 1).map(L => L.find(m => m.includes(S.toi))).filter(Boolean).slice(0, RIVAUX.repos).flat()];
  const libre = c => c !== S.toi && !voisins.includes(c) && contreEux(S, c).length && contreEux(S, c).length < RIVAUX.fois && soir.some(m => m.includes(c));
  const rival = S.clubs.map(c => ({ code: c.code, h: libre(c.code) ? chaleurDe(S, c.code) : 0 })).reduce((a, b) => (b.h > a.h ? b : a));
  if (rival.h < RIVAUX.chaud || rival.code === prevu || chaleurDe(S, prevu) >= rival.h) return;
  const sien = soir.find(m => m.includes(rival.code));
  mien[mien.indexOf(prevu)] = rival.code; sien[sien.indexOf(rival.code)] = prevu;
}
/*
 * Le compte à régler avec ce club, ou null : { titre, dit, coin : le pointage de la dernière fois, force : de 0 à 1 }. La phrase dit ce qui
 * s'est vraiment passé.
 */
export function compteARegler(S, code) {
  const h = chaleurDe(S, code), t = contreEux(S, code).at(-1);
  if (h < RIVAUX.chaud) return null;
  const force = h / RIVAUX.max;
  if (!t) return { titre: 'Une vieille chicane', dit: 'Ces deux clubs-là ne se sont jamais aimés.', coin: '', force };
  const gagne = t.bp > t.bc, p = gagne ? `${t.bp} à ${t.bc}` : `${t.bc} à ${t.bp}`;
  const dit = gagne ? `Tu les as battus ${p}${t.gants ? ', et les gants sont tombés' : ''}. Ils s'en souviennent.`
    : t.gants ? `Ils t'ont battu ${p}, et les gants sont tombés.`
      : t.dp ? `Ils te l'ont volé ${p} après la troisième.`
        : t.bc - t.bp >= RIVAUX.ecart ? `Ils t'ont passé dessus, ${p}.`
          : brasse(S, t) ? `Ils t'ont battu ${p} et frappé ${t.coups} fois.` : `Ils t'ont battu ${p}. Ça se règle ce soir.`;
  return { titre: 'Un compte à régler', dit, coin: p, force };
}
