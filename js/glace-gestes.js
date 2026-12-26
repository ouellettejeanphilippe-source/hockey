/*
 * LES GESTES DE PLUS (JP, 24 déc. 2026 : *ajouter un max d'animations pour joueurs et gardiens*) : ce que le moteur faisait déjà
 * sans que le dessin le montre. Une table et deux questions, pures (rien du DOM, rien n'écrit dans l'état), partagées par les
 * deux dessins : Lisse a une image cuite par temps (scripts/sprites/lisse/), Pixels tire les siennes d'une planche qu'il a, pliée
 * au pixel (js/glace-pantin.js). Une pose se nomme `geste` + son temps, à partir de 1.
 *
 *   un temps en Pixels : [avant, cote, tasse, dx, corps] ; `avant` et `cote` : la penche vers son cap et vers sa droite, rad ;
 *   `tasse` : la part du corps tassée ; `corps` : [pli des genoux, tête de côté, tête basse, épaules], en pixels de la planche.
 */
const t = (planche, ...temps) => ({ planche, temps });
export const PLUS = {
  /* les patineurs */
  feinteD: t('repos', [0.05, 0.12, 0.03, 1, [1, 1, 0, 1]], [0.08, 0.24, 0.07, 3, [2, 1, 1, 3]], [0.03, 0.08, 0.02, 1, [1, 0, 0, 1]]),
  feinteG: t('repos', [0.05, -0.12, 0.03, -1, [1, -1, 0, -1]], [0.08, -0.24, 0.07, -3, [2, -1, 1, -3]], [0.03, -0.08, 0.02, -1, [1, 0, 0, -1]]),
  fige: t('repos', [-0.1, -0.06, 0.04, 0, [2, 1, 0, -1]], [-0.2, -0.12, 0.06, 0, [3, 1, 0, -2]], [-0.12, -0.05, 0.03, 0, [2, 0, 0, -1]]),
  mej: t('passe', [0.1, 0, 0.08, 0, [3, 0, 2, 0]], [0.1, 0, 0.1, 0, [4, 0, 2, 0]]),
  mejTape: t('passe', [0.16, 0.1, 0.06, 1, [3, 0, 2, 2]], [0.2, 0.18, 0.03, 3, [2, 1, 1, 3]], [0.08, 0.06, 0, 1, [1, 0, 0, 1]]),
  tirRevers: t('protege', [0.02, -0.06, 0.08, 0, [2, 0, 1, -2]], [0.14, 0.06, 0.02, 0, [1, 0, 0, 0]], [0.18, 0.14, -0.03, 1, [0, 1, 0, 2]], [0.1, 0.12, -0.04, 1, [0, 1, 0, 3]], [0.04, 0.03, 0, 0, [0, 0, 0, 1]]),
  passeRevers: t('protege', [0.03, -0.05, 0.06, 0, [2, 0, 1, -2]], [0.12, 0.05, 0.01, 0, [1, 0, 0, 1]], [0.14, 0.1, 0, 1, [0, 0, 0, 2]], [0.04, 0.02, 0, 0, [0, 0, 0, 1]]),
  appel: t('passe', [-0.04, 0, -0.02, 0, [0, 0, 0, 0]], [-0.08, 0, -0.05, 0, [0, 0, 0, -1]], [0, 0, 0, 0, [1, 0, 0, 0]], [0.05, 0, 0.04, 0, [2, 0, 0, 1]]),
  souffle: t('protege', [0.12, 0, 0.1, 0, [3, 0, 3, 0]], [0.1, 0, 0.08, 0, [2, 0, 2, 0]], [0.08, 0, 0.06, 0, [1, 0, 1, 0]], [0.09, 0, 0.08, 0, [2, 0, 3, 0]]),
  ajuste: t('repos', [0, 0.02, 0, 0, [0, 0, 1, 0]], [0, 0.04, 0, 0, [0, 1, 1, 1]], [0, 0, 0, 0, [0, 0, 2, 0]], [0, -0.04, 0, 0, [0, -1, 1, -1]]),
  etire: t('repos', [-0.04, 0, -0.03, 0, [0, 0, 0, 0]], [-0.03, 0.1, -0.02, 0, [0, 0, 0, 2]], [-0.02, 0.16, 0, 0, [0, 1, 0, 3]], [-0.03, -0.1, -0.02, 0, [0, 0, 0, -2]]),
  decu: t('repos', [0.03, 0, 0.03, 0, [1, 0, 3, 0]], [0.03, 0.01, 0.03, 0, [1, 0, 4, 0]], [0.04, 0.02, 0.04, 0, [2, 1, 4, 0]], [0.03, 0.01, 0.03, 0, [1, 1, 3, 0]]),
  encaisse: t('repos', [-0.16, 0, 0, -1, [0, 0, 0, -2]], [-0.24, 0.04, 0.03, -2, [1, 0, 0, -3]], [-0.12, 0.02, 0.05, -1, [2, 0, 0, -1]]),
  bouscule: t('passe', [0.2, 0, -0.03, 2, [0, 0, 0, 2]], [0.3, 0.04, 0.02, 3, [1, 0, 0, 3]], [0.18, 0.02, 0.05, 1, [2, 0, 0, 1]]),
  boxe: t('protege', [0, 0, 0.02, 0, [0, 0, 1, 0]], [0, 0.04, 0.02, 1, [1, 0, 1, 1]], [0, 0, 0.03, 0, [1, 0, 1, 0]], [0, -0.04, 0.02, -1, [0, 0, 1, -1]]),
  coupG: t('echec', [-0.1, -0.05, 0.04, -1, [2, 0, 1, -2]], [0.2, 0.1, 0, 3, [0, 0, 1, 3]], [0.08, 0.04, 0.02, 1, [1, 0, 1, 1]]),
  coupD: t('echec', [-0.1, 0.05, 0.04, -1, [2, 0, 1, 2]], [0.22, -0.1, 0, 3, [0, 0, 1, -3]], [0.08, -0.04, 0.02, 1, [1, 0, 1, -1]]),
  feteCourse: t('fete', [0.06, 0, 0, 0, null], [0.08, 0.05, -0.02, 0, null], [0.05, 0, 0.02, 0, null], [0.08, -0.05, -0.02, 0, null]),
  /* les gardiens (`plongeD` : vers sa droite, son bouclier ; `plongeG` : sa mitaine) */
  plongeD: t('bloqueur', [0, 0.2, 0.02, 2, null], [0, 0.42, 0.12, 5, null], [0, 0.46, 0.18, 6, null], [0, 0.22, 0.08, 2, null]),
  plongeG: t('mitaine', [0, -0.2, 0.02, -2, null], [0, -0.42, 0.12, -5, null], [0, -0.46, 0.18, -6, null], [0, -0.22, 0.08, -2, null]),
  glissadeD: t('papillon', [0, 0.08, 0.02, 1, [0, 1, 0, 1]], [0, 0.14, 0.04, 2, [1, 1, 0, 2]]),
  glissadeG: t('papillon', [0, -0.08, 0.02, -1, [0, -1, 0, -1]], [0, -0.14, 0.04, -2, [1, -1, 0, -2]]),
  remonte: t('papillon', [0, 0.05, -0.02, 0, [0, 0, 0, 1]], [0, 0.08, -0.05, 0, [0, 1, 0, 1]], [0, 0.03, -0.08, 0, [0, 0, 0, 0]]),
  couvre: t('papillon', [0.05, 0, 0.1, 0, [2, 0, 1, 0]], [0.08, 0, 0.2, 0, [4, 0, 3, 0]], [0.08, 0, 0.22, 0, [5, 0, 3, 0]], [0.08, 0, 0.2, 0, [4, 0, 4, 0]]),
  joue: t('garde', [-0.04, -0.1, 0.02, -1, [1, -1, 1, -2]], [0.1, 0.06, 0.02, 1, [1, 0, 1, 1]], [0.14, 0.14, 0, 2, [0, 1, 0, 3]]),
  pique: t('garde', [0.12, 0, 0.06, 1, [2, 0, 1, 0]], [0.26, 0, 0.12, 3, [4, 0, 2, 0]], [0.08, 0, 0.04, 1, [1, 0, 1, 0]]),
  poteauD: t('garde', [0, 0.1, 0.1, 2, [3, 1, 0, 2]], [0, 0.12, 0.12, 2, [4, 1, 0, 2]]),
  poteauG: t('garde', [0, -0.1, 0.1, -2, [3, -1, 0, -2]], [0, -0.12, 0.12, -2, [4, -1, 0, -2]]),
  regardeD: t('garde', [0.04, 0.14, 0.05, 2, [2, 1, 0, 2]], [0.05, 0.18, 0.06, 3, [3, 1, 0, 3]]),
  regardeG: t('garde', [0.04, -0.14, 0.05, -2, [2, -1, 0, -2]], [0.05, -0.18, 0.06, -3, [3, -1, 0, -3]]),
  attend: t('garde', [-0.03, 0, -0.05, 0, [0, 0, 0, 0]], [-0.03, 0.02, -0.04, 0, [0, 1, 0, 0]], [-0.03, 0, -0.05, 0, [1, 0, 0, 0]], [-0.03, -0.02, -0.04, 0, [0, -1, 0, 0]]),
  tape: t('garde', [0, -0.03, 0, 0, [0, -1, 0, -1]], [0.02, -0.06, 0.03, 0, [2, -1, 1, -2]], [0, 0.03, 0, 0, [0, 1, 0, 1]], [0.02, 0.06, 0.03, 0, [2, 1, 1, 2]]),
  decuG: t('garde', [0.04, 0, 0, 0, [0, 0, 4, 0]], [0.04, 0.01, 0.01, 0, [1, 0, 5, 0]], [0.05, 0.02, 0.02, 0, [2, 1, 5, 0]], [0.04, 0.01, 0.01, 0, [1, 1, 4, 0]]),
  gagne: t('mitaine', [0, 0.04, -0.06, 0, null], [0, 0.08, -0.12, 0, null], [0, 0.1, -0.15, 0, null], [0, 0.06, -0.1, 0, null]),
};
const LISSE = { plonge: 'gPlonge', glissade: 'gGlisse', remonte: 'gReleve', couvre: 'gCouvre', joue: 'gJoue', pique: 'gHarpon', poteau: 'gPoteau', regarde: 'gRegarde', attend: 'gAttend', tape: 'gTape', decuG: 'gDecu', gagne: 'gFete' };
export const DU_GARDIEN = /^(plonge[DG]|glissade[DG]|remonte|couvre|joue|pique|poteau[DG]|regarde[DG]|attend|tape|decuG|gagne)$/;
const partager = pose => { const [, geste, k] = /^(.*?)(\d*)$/.exec(pose); return [geste, Number(k) || 1]; };
/* L'image lisse d'une pose de la table (sinon null) ; `retourne` : un gaucher est un miroir, sa droite est l'image de gauche. */
export function imageDePlus(pose, gardien, retourne = false) {
  let [geste, k] = partager(pose);
  if (!PLUS[geste] || DU_GARDIEN.test(geste) !== gardien) return null;
  k = Math.min(k, PLUS[geste].temps.length) - 1;
  const cote = /[DG]$/.test(geste) && geste !== 'decuG' ? geste.slice(-1) : '', nom = cote ? geste.slice(0, -1) : geste;
  return (gardien ? LISSE[nom] : nom) + (cote && retourne ? (cote === 'D' ? 'G' : 'D') : cote) + k;
}
/* Le même temps en Pixels : { planche, rot, tasse, dx, corps } ; `a` : son cap à l'écran, rad. */
export function planchePliee(pose, a) {
  const [geste, k] = partager(pose), G = PLUS[geste];
  if (!G) return null;
  const [avant, cote, tasse, dx, corps] = G.temps[Math.min(k, G.temps.length) - 1];
  // de profil, la penche vers l'avant se voit ; de face ou de dos, elle se ferait vers nous : il se tasse ou s'étire
  return { planche: G.planche, rot: avant * Math.cos(a) - cote * Math.sin(a), tasse: tasse - 0.25 * avant * Math.abs(Math.sin(a)), dx: dx * (geste === 'encaisse' || geste === 'bouscule' || /^coup/.test(geste) ? Math.cos(a) : -Math.sin(a)), corps };
}

/* ---------- quand ---------- */
const suite = (T, ms) => { let k = 0; while (k < T.length && ms >= T[k]) ms -= T[k++]; return k + 1; };   // le temps en cours, de 1 à la longueur + 1 (fini)
const ici = (T, t0, now) => { if (!t0 || now < t0) return 0; const k = suite(T, now - t0); return k > T.length ? 0 : k; };
const hasard = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };   // chacun son heure
const VA = [1, 2, 3, 4], tourne = (now, ms, h = 0) => VA[Math.floor(now / ms + h * 0.37) % 4];
const T = { feinte: [70, 140, 90], fige: [90, 170, 90], revers: [45, 45, 70, 80, 80], passeRevers: [45, 60, 80, 55], mej: [60, 90, 110], coup: [50, 80, 70], choc: [70, 90, 60], joue: [80, 80, 200], pique: [60, 130, 90] };
/* Un geste que la situation commande, avant tous les autres (debout seulement). */
export function gesteDePlus(s, etat, now) {
  const a = s.anim || {}, B = etat.match && etat.match.bagarre, F = etat.arret && etat.arret.fete;
  if (B && (B.A === s.id || B.B === s.id)) { const k = ici(T.coup, a.coup, now); return k ? `coup${a.poing ? 'D' : 'G'}${k}` : `boxe${tourne(now, 130, hasard(s.id))}`; }
  if (F && F.qui !== s.id) {
    if (s.equipe !== F.eq) return Math.hypot(s.vx, s.vy) < 3 ? `decu${tourne(now, 420, hasard(s.id))}` : null;
    const b = F.qui && etat.patineurs.find(q => q.id === F.qui);
    return b && Math.hypot(b.x - s.x, b.y - s.y) < 2.4 ? 'fete' : `feteCourse${tourne(now, 150, hasard(s.id))}`;
  }
  const choc = ici(T.choc, a.encaisse, now);
  if (choc && !(a.tir >= a.encaisse) && !(a.contact > a.encaisse)) return (a.dos ? 'bouscule' : 'encaisse') + choc;   // il rend le coup aussitôt : c'est le sien, le dernier, qu'on voit
  const jete = ici(T.mej, a.mej, now);
  if (jete) return `mejTape${jete}`;
  if (etat.mej && etat.mej.centres && etat.mej.centres[s.equipe] === s.id) return `mej${1 + Math.floor(now / 380 + hasard(s.id)) % 2}`;
  if (s.fige > 0 && !(now >= a.contact && now - a.contact < 250)) return `fige${s.fige > 0.26 ? 1 : s.fige > 0.09 ? 2 : 3}`;   // mordu à l'instant où il frappe : le coup se voit d'abord
  const tir = a.revers && ici(T.revers, a.tir, now), passe = a.passeRevers && ici(T.passeRevers, a.passe, now);
  if (tir) return `tirRevers${tir}`;
  if (passe) return `passeRevers${passe}`;
  if (s.feinte > 0 && !(s.charge > 0) && etat.rondelle.porteur === s.id) return `feinte${s.feinteCote > 0 ? 'D' : 'G'}${suite(T.feinte, (0.3 - s.feinte) * 1000)}`;
  return null;
}
/* Ce qu'il fait quand il n'a rien à faire : souffler, demander la rondelle, replacer son casque, s'étirer. */
export function gesteAuRepos(s, etat, now) {
  const h = hasard(s.id), v = Math.hypot(s.vx, s.vy), R = etat.rondelle, p = R.porteur && R.porteur !== s.id && etat.patineurs.find(q => q.id === R.porteur);
  if (R.porteur === s.id || etat.mej || v > 1) return null;
  if (s.souffle < 30 || (etat.arret && s.jambes < 45)) return `souffle${tourne(now, 260, h)}`;
  const dans = (P, de, duree) => { const x = (now + h * 613) % P - de; return x >= 0 && x < duree ? x : -1; };
  if (etat.arret) {
    const casque = dans(9000, 0, 1300), dos = dans(9000, 4200, 1900);
    return casque >= 0 ? `ajuste${VA[Math.floor(casque / 165) % 4]}` : dos >= 0 ? `etire${dos < 200 || dos > 1700 ? 1 : dos < 1100 ? (dos < 500 ? 2 : 3) : 4}` : null;
  }
  const chez = etat.equipes[s.equipe].attaque, tape = p && p.equipe === s.equipe && s.x * chez > 8 ? dans(3200, 0, 760) : -1;
  return tape >= 0 ? `appel${VA[Math.floor(tape / 95) % 4]}` : null;
}
/* Le gardien : `ligne` : où est la ligne de but, m du centre ; `cote` : sa vitesse vers sa droite, m/s. */
export function gesteDuGardien(Gd, etat, now, ligne, cote) {
  const F = etat.arret && etat.arret.fete, R = etat.rondelle, vers = (Gd.plongeCote || 1) * Gd.sens > 0 ? 'G' : 'D', loin = Math.hypot(R.x - Gd.x, R.y - Gd.y);
  if (Gd.plonge > 0 || Gd.auSol > 0) return `plonge${vers}${Gd.plonge > 0.24 ? 1 : Gd.plonge > 0 ? 2 : Gd.auSol > 0.22 ? 3 : 4}`;
  if (F) return (F.eq === Gd.equipe ? 'gagne' : 'decuG') + tourne(now, F.eq === Gd.equipe ? 170 : 450, hasard(Gd.equipe));
  if (Gd.couvreT && etat.arret && now >= Gd.couvreT) { const k = suite([90, 130], now - Gd.couvreT); return `couvre${k < 3 ? k : 3 + Math.floor(now / 420) % 2}`; }
  const joue = ici(T.joue, Gd.joueT, now), pique = ici(T.pique, Gd.piqueT, now);
  if (joue) return `joue${joue}`;
  if (pique) return `pique${pique}`;
  if (Gd.papillon > 0) {
    if (Gd.papillon < 0.2) return `remonte${Gd.papillon > 0.13 ? 1 : Gd.papillon > 0.06 ? 2 : 3}`;
    return Gd.papillon < 0.5 && Math.abs(cote) > 1 ? `glissade${cote > 0 ? 'D' : 'G'}${1 + Math.floor(now / 110) % 2}` : null;
  }
  if (Gd.anim && now - Gd.anim < 450) return null;   // l'arrêt : la mitaine, le bouclier
  if (etat.arret) return `attend${tourne(now, 520, hasard(Gd.equipe))}`;
  if (etat.mej) return loin > 18 ? `tape${tourne(now, 210)}` : null;
  if (Math.abs(R.x) > ligne - 0.4 && R.x * Gd.sens > 0 && Math.abs(R.y - Gd.y) > 0.3) return `poteau${(R.y - Gd.y) * Gd.sens > 0 ? 'G' : 'D'}${1 + Math.floor(now / 480) % 2}`;
  if (Math.abs(cote) > 0.5) return null;
  if (Gd.masque && loin > 4) return `regarde${Math.floor(now / 900) % 2 ? 'D' : 'G'}${(now % 900) < 160 ? 1 : 2}`;
  return loin > 34 ? `attend${tourne(now, 520, hasard(Gd.equipe))}` : null;
}
