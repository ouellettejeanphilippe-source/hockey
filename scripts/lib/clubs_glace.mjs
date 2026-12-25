/*
 * UN VRAI CLUB DE SUR GLACE, POUR LES SCRIPTS (20 déc. 2026) : bâti comme l'écran le bâtit (js/sur-glace.js `club`) —
 * l'alignement de `alignementDeGlace`, ce que le moteur lit de chacun (`lireLeJoueur`), les unités par défaut
 * (`unitesParDefaut`). `complet` : quatre trios, trois paires, l'auxiliaire et les unités ; sinon trois trios, deux paires
 * et le partant (l'alignement d'avant le 20 déc. 2026). La mesure (mesure_effectifs) et le juge (check_effectifs) le lisent.
 */
import { parametresDuPatineur, parametresDuGardien } from '../../js/physique.js';
import { copieDeJoueur } from '../../js/sim.js';
import { estD } from '../../js/util.js';
import { alignementDeGlace, unitesParDefaut, lireLeJoueur } from '../../js/cotes-sur-100.js';

/* Un vestiaire qui habille un vrai match : 12 avants, 6 défenseurs, 2 gardiens. */
export const habilleUnMatch = pool => pool.filter(p => p.p === 'F').length >= 12 && pool.filter(estD).length >= 6 && pool.filter(p => p.p === 'G').length >= 2;
export function clubDeGlace(tag, pool, tous, complet = true) {
  const al = alignementDeGlace(pool.map(copieDeJoueur));
  const trios = complet ? al.trios : al.trios.slice(0, 3), paires = complet ? al.paires : al.paires.slice(0, 2);
  const patineurs = [];
  trios.forEach((t, l) => t.forEach((p, i) => patineurs.push({ id: p.id, visage: p.id, nom: p.n, poste: ['AG', 'C', 'AD'][i], ligne: l, p: parametresDuPatineur(lireLeJoueur(p, tous)) })));
  paires.forEach((t, l) => t.forEach((p, i) => patineurs.push({ id: p.id, visage: p.id, nom: p.n, poste: 'D', cote: ['DG', 'DD'][i], ligne: l, p: parametresDuPatineur(lireLeJoueur(p, tous)) })));
  const g = q => ({ nom: q.n, visage: q.id, p: parametresDuGardien({ arrets: lireLeJoueur(q, tous).arrets }) });
  const u = complet ? unitesParDefaut(al, tous) : null;
  return { nom: tag, tag, patineurs, gardien: g(al.gardien), auxiliaire: complet && al.auxiliaire ? g(al.auxiliaire) : null,
    unites: u ? { an: u.an.map(x => x.map(p => p.id)), dn: u.dn.map(x => x.map(p => p.id)) } : null };
}
