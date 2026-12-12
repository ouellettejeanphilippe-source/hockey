/*
 * LE PAYS ET LA CARRIÈRE D'UN JOUEUR (V35, mécanique neuve 10 : les données qu'on ne lisait pas) : data/origines.json,
 * écrit par scripts/origines.mjs depuis l'API publique de la LNH — { id: [pays de naissance, matchs en carrière] }.
 * Chargé une fois avant un match à cartes (`chargerOrigines`) ; lu sans attendre (`origineDe`) : un joueur que la table
 * ne connaît pas, ou une table pas encore chargée, rend null, et la carte qui le lit le dit inconnu.
 */
let TABLE = null, enCours = null;
export function chargerOrigines(donnees = null) {
  if (donnees) { TABLE = donnees; return Promise.resolve(TABLE); }
  if (TABLE) return Promise.resolve(TABLE);
  return (enCours ||= fetch('data/origines.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(t => (TABLE = t)));
}
/* { pays, carriere } d'un joueur, ou null. */
export function origineDe(p) {
  const x = TABLE && p && p.id != null ? TABLE[p.id] : null;
  return x ? { pays: x[0], carriere: x[1] } : null;
}
/* Né hors d'Amérique du Nord. */
export const europeen = p => { const o = origineDe(p); return !!o && !['CAN', 'USA'].includes(o.pays); };
