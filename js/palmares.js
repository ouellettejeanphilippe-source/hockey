/*
 * SEULE LA PREMIÈRE SAISON COMPTE (JP, sur carte, 21 déc. 2026 : « Seule la première saison compte »). Une même équipe
 * varie d'environ ±10 points d'une saison à l'autre, et « Rejouer la saison » est gratuit et sans limite : on relançait
 * jusqu'à la bonne, et elle restait la « meilleure ». On peut toujours rejouer pour voir ; le palmarès (l'historique, la
 * « meilleure », le compte des Coupes) ne garde que la PREMIÈRE saison d'une équipe — le même alignement de départ contre
 * les mêmes 31 clubs.
 *
 * `equipe` : la clé de « la même équipe », écrite dans l'entrée du palmarès (qui suit la synchro, js/synchro.js) ; une
 * saison dont la clé est déjà au palmarès sous une autre entrée est une saison rejouée, même si la partie l'a oubliée.
 * `regle` : l'entrée est née sous cette règle ; celles d'avant restent, « d'avant la règle », hors « meilleure » et hors
 * compte des Coupes (on ne sait plus lesquelles étaient rejouées). Module pur : check_palmares le juge sans navigateur.
 */

/* FNV-1a 32 bits, en base 36 : court, stable d'un appareil à l'autre. */
function empreinte(texte) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) { h ^= texte.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

/* La clé de l'équipe : l'alignement de départ (case → joueur-saison, la décision 0 de la ligue) et les clubs adverses,
   dans un ordre qui ne dépend ni du tirage ni de l'appareil. */
export function cleDEquipe(cases, clubs) {
  const a = Object.entries(cases || {}).filter(([, k]) => k).map(([i, k]) => `${i}=${k}`).sort().join(',');
  const c = (clubs || []).slice().sort().join(',');
  return a || c ? `e${empreinte(`${a}|${c}`)}` : null;
}

/* L'entrée de CETTE saison (la même équipe, la même graine) : une reprise qui aurait perdu son `lbId` (un rafraîchissement
   avant la sauvegarde) la retrouve, au lieu de se croire rejouée. */
export function entreeDeLaSaison(liste, equipe, graine) {
  if (!equipe || graine == null) return null;
  return (liste || []).find(e => e && e.equipe === equipe && e.graine === graine) || null;
}

/* La première saison de cette équipe au palmarès (une autre entrée que la saison qu'on regarde), ou null. */
export function premiereSaison(liste, equipe, idCourant = null) {
  if (!equipe) return null;
  return (liste || []).filter(e => e && e.equipe === equipe && e.id !== idCourant).pop() || null;   // la liste va du plus récent au plus vieux
}

/* La saison qu'on regarde est-elle rejouée ? La partie le sait (`rejouee`), et le palmarès le rappelle. */
export function estRejouee({ rejouee = false, liste = [], equipe = null, idCourant = null } = {}) {
  return !!rejouee || !!premiereSaison(liste, equipe, idCourant);
}

/* Ce que l'historique en dit : la meilleure par format (sous la règle seulement), les Coupes, les entrées d'avant. */
export function lirePalmares(liste) {
  const sous = (liste || []).filter(e => e && e.regle);
  const meilleur = {};
  for (const e of sous) { const k = e.mode || 'CLASSIQUE'; meilleur[k] = Math.max(meilleur[k] || 0, e.points || 0); }
  return {
    meilleur,
    estMeilleure: e => !!(e && e.regle && e.points === meilleur[e.mode || 'CLASSIQUE']),
    coupes: sous.filter(e => e.series && e.series.coupe).length,
    davant: (liste || []).filter(e => e && !e.regle).length,
    coupesDavant: (liste || []).filter(e => e && !e.regle && e.series && e.series.coupe).length,
  };
}
