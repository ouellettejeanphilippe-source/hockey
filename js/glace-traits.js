/**
 * LES TRAITS DU ROGUE, SUR LA GLACE (JP, 28 déc. 2026 : *plus gros impacts des styles de joueurs et traits (plusieurs traits
 * possibles)*, puis *les stats et traits du Rogue, ça devrait être fitted avec le Sur glace*). Aucun trait neuf : les badges que le
 * joueur porte déjà au Rogue (js/sim.js `badgesDe` : 🎯 Sniper Or, 🦍 Power…) et ses réputations (js/traits.js), les mêmes noms, les
 * mêmes icônes, les mêmes paliers. js/cotes-sur-100.js `traitsDeGlace` les choisit, trois au plus ; ici, ce que chacun fait.
 *
 * `params` : ce qu'un trait PLATINE (force 1) change aux paramètres du patineur (js/physique.js `parametresDuPatineur`) : [0, x]
 * multiplie par 1 + x, [1, x] ajoute x. L'Or en fait les trois quarts, l'Argent la moitié, le Bronze le quart, comme au Rogue
 * (`EFFET_ROLE`). Ce qui change aussi la DÉCISION se lit à `s.p.traits.<clé>`, la force : `js/glace-ia.js` (qui fonce, qui voile, qui
 * passe, qui tire de la pointe) et `formeDe` (js/physique.js, le meneur).
 */
export const FORCES = [0, 0.25, 0.5, 0.75, 1];
const x = v => [0, v], plus = v => [1, v];
export const TRAITS_GLACE = {
  F: {
    sniper: { joue: 'tir plus juste, de plus loin', params: { precision: x(-0.35), sniper: plus(0.6) } },
    passeur: { joue: 'passes plus justes, il trouve l\'homme libre', params: { passe: x(-0.45) } },
    deuxsens: { joue: 'harponne et revient mieux', params: { defense: plus(0.22), 'cotes.defense': plus(5) } },
    power: { joue: 'dur à renverser, il va au filet', params: { equilibre: x(0.6), tir: x(0.06) } },
    checker: { joue: 'frappe et harponne plus fort', params: { echec: x(0.5), defense: plus(0.12) } },
    energie: { joue: 'ne se fatigue presque pas, part vite', params: { usure: x(-0.6), accel: x(0.12) } },
    bagarreur: { joue: 'frappe fort, gagne ses batailles', params: { echec: x(0.5), equilibre: x(0.4), robuste: x(0.25) } },
  },
  D: {
    defensif: { joue: 'ferme son côté, harponne loin', params: { defense: plus(0.28), 'cotes.defense': plus(6), 'cotes.dn': plus(4) } },
    offensif: { joue: 'gros tir de la pointe', params: { tir: x(0.12), precision: x(-0.25) } },
    manieur: { joue: 'mains sûres, première passe juste', params: { passe: x(-0.4), maniement: plus(0.25) } },
    physique: { joue: 'frappe et ne bouge pas', params: { echec: x(0.6), equilibre: x(0.6) } },
    deuxsens: { joue: 'bon des deux côtés', params: { defense: plus(0.16), 'cotes.defense': plus(4), passe: x(-0.2) } },
  },
  G: {
    mur: { joue: 'couvre plus de filet', params: { demi: x(0.015) } },
    acrobate: { joue: 'réagit plus vite', params: { reaction: x(-0.06) } },
    constant: { joue: 'donne peu de retours', params: { controle: x(0.15) } },
    fer: { joue: 'solide sur les retours et au bâton', params: { controle: x(0.1), harpon: x(0.15) } },
  },
  // les réputations et les votes que son badge ne dit pas déjà
  reputations: {
    VITESSE: { joue: 'plus de pointe', params: { vMax: x(0.1) } },
    TIR: { joue: 'lancer plus lourd', params: { tir: x(0.08) } },
    CREATEUR: { joue: 'passes plus justes', params: { passe: x(-0.2) } },
    MENEUR: { joue: 'garde ses jambes en 3e et en prolongation', params: {} },
    COLOSSE: { joue: 'dur à renverser', params: { equilibre: x(0.4) } },
    SELKE: { joue: 'harponne et revient mieux', params: { defense: plus(0.12), 'cotes.defense': plus(3) } },
    BIDIR: { joue: 'harponne et revient mieux', params: { defense: plus(0.12), 'cotes.defense': plus(3) } },
    NORRIS: { joue: 'ferme son côté', params: { defense: plus(0.12), 'cotes.defense': plus(3) } },
    VEZINA: { joue: 'réagit plus vite', params: { reaction: x(-0.06) } },
    VOLEUR: { joue: 'réagit plus vite', params: { reaction: x(-0.06) } },
  },
};
/** Ce que fait le trait `cle` au poste `g` (F, D, G) : sa ligne de `TRAITS_GLACE`, ou null. */
export const traitDeGlace = (cle, g) => TRAITS_GLACE[g][cle] || TRAITS_GLACE.reputations[cle] || null;
/* Un changement de paramètres (la forme de `params`, ci-dessus) posé sur une copie de `p`, à cette force ; les échelles gardent leurs bornes. */
export function appliquer(p, params, force) {
  const out = { ...p };
  if (out.cotes) out.cotes = { ...out.cotes };
  poser(out, params, force);
  return borner(out);
}
function poser(out, params, force) {
  for (const [chemin, [ajoute, v]] of Object.entries(params)) {
    const [k, sous] = chemin.split('.'), o = sous ? out[k] : out, c = sous || k;
    o[c] = ajoute ? o[c] + v * force : o[c] * (1 + v * force);
  }
}
function borner(out) {
  for (const k of ['sniper', 'maniement', 'robuste', 'defense']) if (out[k] > 1) out[k] = 1;
  for (const k in out.cotes) out.cotes[k] = Math.min(20, out.cotes[k]);
  return out;
}
/** Les paramètres `p`, les traits posés dessus : [{ cle, g, force }…]. `p.traits` garde leur force, que l'IA lit. */
export function poserLesTraits(p, traits) {
  const out = { ...p, traits: {} };
  if (out.cotes) out.cotes = { ...out.cotes };
  for (const t of traits || []) {
    out.traits[t.cle] = t.force;
    poser(out, (traitDeGlace(t.cle, t.g) || { params: {} }).params, t.force);
  }
  return borner(out);
}
