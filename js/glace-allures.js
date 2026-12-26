/*
 * À QUOI RESSEMBLE UN JOUEUR SUR LA GLACE (JP, 25 déc. 2026 : *que les sprites aient plus l'air de vraies personnes* ; « tous, avec leur
 * numéro »). Rien que du dessin (js/glace-lisse.js) : le moteur n'en lit rien.
 *   data/numeros.json : { saison: { CLUB: { id: numéro } } }, l'alignement de la LNH (scripts/numeros.mjs) ; inconnu, le dos reste nu ;
 *   data/allures.json : { id: 'PCLB' }, un chiffre chacun, lu sur les pixels du portrait et sur rien d'autre (scripts/allures.mjs) : la peau, les
 *     cheveux, longs ou pas, la barbe ; pas d'entrée, l'allure neutre.
 * L'époque fait le reste. LE CASQUE est obligatoire pour les nouveaux venus depuis 1979-80 : avant, il se répand, d'un joueur sur cinq en 1970-71 à
 * sept sur dix en 1978-79 ; qui le porte, la ligue ne l'a pas noté : son `id` le décide, toujours pareil, et qui l'a mis le garde. Depuis 1979-80,
 * tout le monde. LA VISIÈRE est obligatoire pour les nouveaux venus depuis 2013-14 : là, tout le monde ; avant, personne.
 */
const CASQUE = { de: 1970, a: 1979, part: [20, 75] }, VISIERE = 2013;
export const casqueEn = (id, an) => !an || an >= CASQUE.a || Number(id) * 7919 % 100 < CASQUE.part[0] + (CASQUE.part[1] - CASQUE.part[0]) * (an - CASQUE.de) / (CASQUE.a - CASQUE.de);
let tables = null;
const lire = f => fetch(f).then(r => (r.ok ? r.json() : {})).catch(() => ({}));   // sans réseau la première fois : des dos nus, des allures neutres
/* `(joueur) => { numero, allure }` pour un club d'une saison. */
export async function alluresDuClub(saison, code) {
  const [numeros, allures] = await (tables ||= Promise.all([lire('data/numeros.json'), lire('data/allures.json')])), an = parseInt(saison, 10) || 0, ici = numeros[saison]?.[code] || {};
  return p => {
    const [peau, cheveux, longs, barbe] = [...(allures[p.id] || '')].map(Number);
    return { numero: ici[p.id] ?? null, allure: { ...(allures[p.id] && { peau, cheveux, longs: !!longs, barbe }), casque: casqueEn(p.id, an), visiere: an >= VISIERE } };
  };
}
